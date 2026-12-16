"""Hermetic security, validation, RBAC, and reliability regression tests."""

from datetime import date
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy.exc import DataError, IntegrityError, OperationalError

from app.config import settings
from app.core.rate_limit import auth_rate_limiter
from app.core.security import clear_revoked_tokens, create_access_token, hash_password
from app.database import get_db
from app.dependencies.auth import get_current_employee
from app.main import app
from app.models.employee import Employee
from app.routers import dashboard, departments, payroll
from app.schemas.auth import LoginRequest, RegisterRequest
from app.schemas.department import DepartmentCreate
from app.schemas.employee import EmployeeCreate, EmployeeUpdate
from app.schemas.expense import ExpenseCreate
from app.schemas.payroll import PayrollCreate
from app.services import employee_service
from app.utils.helpers import escape_like, month_date_range, year_date_range

TEST_SECRET = "test-only-secret-key-at-least-32-characters-long"


@pytest.fixture(autouse=True)
def reset_state(monkeypatch):
    monkeypatch.setattr(settings, "jwt_secret_key", TEST_SECRET)
    monkeypatch.setattr(settings, "jwt_algorithm", "HS256")
    monkeypatch.setattr(settings, "rate_limit_auth_max", 3)
    monkeypatch.setattr(settings, "rate_limit_window_seconds", 60)
    auth_rate_limiter.reset()
    clear_revoked_tokens()
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()
    auth_rate_limiter.reset()
    clear_revoked_tokens()


# --- Schema & Validation Regression Tests (DB-001, BUG-014, SEC-008, SEC-013) ---


def test_payroll_status_aligned_with_db_check():
    eid = uuid4()
    valid = PayrollCreate(
        employee_id=eid,
        pay_period_start=date(2026, 12, 1),
        pay_period_end=date(2026, 12, 31),
        basic_salary=Decimal("1000.00"),
        payment_status="cancelled",
    )
    assert valid.payment_status == "cancelled"

    with pytest.raises(ValidationError):
        PayrollCreate(
            employee_id=eid,
            pay_period_start=date(2026, 12, 1),
            pay_period_end=date(2026, 12, 31),
            basic_salary=Decimal("1000.00"),
            payment_status="processing",
        )


def test_employee_status_and_null_normalization():
    with pytest.raises(ValidationError):
        EmployeeCreate(full_name="Test User", email="t@example.com", employment_status="terminated")

    with pytest.raises(ValidationError):
        EmployeeCreate.model_validate({"full_name": "Test User", "email": "t@example.com", "status": "On Leave"})

    emp = EmployeeCreate.model_validate(
        {"full_name": "Test User", "email": "t@example.com", "role": None, "status": None}
    )
    assert emp.role == "employee"
    assert emp.employment_status == "active"


def test_department_length_and_money_precision():
    with pytest.raises(ValidationError):
        DepartmentCreate(name="A" * 101)
    assert len(DepartmentCreate(name="A" * 100).name) == 100

    with pytest.raises(ValidationError):
        EmployeeCreate(full_name="Test User", email="t@example.com", salary=Decimal("99999999999.99"))

    with pytest.raises(ValidationError):
        PayrollCreate(
            employee_id=uuid4(),
            pay_period_start=date(2026, 12, 1),
            pay_period_end=date(2026, 12, 31),
            basic_salary=Decimal("99999999999.99"),
        )


def test_password_max_length_enforced():
    with pytest.raises(ValidationError):
        LoginRequest(email="a@example.com", password="a" * 129)
    with pytest.raises(ValidationError):
        RegisterRequest(email="a@example.com", full_name="Test User", password="a" * 129)


@pytest.mark.parametrize(
    "bad_path",
    ["../../etc/passwd", "/abs/path.pdf", "javascript:alert(1)", "data:text/html,x", "bad\\path.pdf"],
)
def test_expense_receipt_path_rejects_unsafe_values(bad_path):
    with pytest.raises(ValidationError):
        ExpenseCreate(title="Travel", amount=Decimal("10.00"), expense_date=date(2026, 12, 1), receipt_path=bad_path)


def test_expense_receipt_path_accepts_relative_key():
    exp = ExpenseCreate(
        title="Travel",
        amount=Decimal("10.00"),
        expense_date=date(2026, 12, 1),
        receipt_path="org-1/2026/receipt-abc.pdf",
    )
    assert exp.receipt_path == "org-1/2026/receipt-abc.pdf"


# --- Query Helpers (PERF-004, SEC-018) ---


def test_date_range_and_escape_like_helpers():
    assert month_date_range(2026, 12) == (date(2026, 12, 1), date(2027, 1, 1))
    assert month_date_range(2026, 2) == (date(2026, 2, 1), date(2026, 3, 1))
    assert year_date_range(2026) == (date(2026, 1, 1), date(2027, 1, 1))
    assert escape_like(r"100%_test\x") == r"100\%\_test\\x"


# --- SEC-002: Manager with NULL department_id must see NO employees, NO payroll, ZERO counts ---


def test_manager_null_department_isolation():
    manager = Employee(
        id=uuid4(),
        organization_id=uuid4(),
        department_id=None,
        role="manager",
        employment_status="active",
        full_name="No Dept Mgr",
        email="mgr@example.com",
        employee_code="MGR-1",
    )
    db = MagicMock()
    db.query.return_value.filter.return_value.scalar.return_value = 0

    assert employee_service.get_all_employees(db, manager) == []
    with pytest.raises(HTTPException) as exc_emp:
        employee_service.get_employee_by_id(db, uuid4(), manager)
    assert exc_emp.value.status_code == 404

    assert payroll._query(db, manager) is None
    with pytest.raises(HTTPException) as exc_pay:
        payroll._get(db, uuid4(), manager)
    assert exc_pay.value.status_code == 404

    summary = dashboard.manager_dashboard(db=db, actor=manager)
    assert summary.employee_count == 0
    assert summary.monthly_payroll == Decimal("0")


# --- SEC-006: Admin cannot demote/deactivate self or assign self as manager ---


def test_admin_cannot_self_demote_or_self_deactivate():
    admin = Employee(
        id=uuid4(),
        organization_id=uuid4(),
        role="administrator",
        employment_status="active",
        full_name="Admin User",
        email="admin@example.com",
        employee_code="ADM-1",
    )
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = admin

    with pytest.raises(HTTPException) as exc_role:
        employee_service.update_employee(db, admin.id, EmployeeUpdate(role="employee"), admin)
    assert exc_role.value.status_code == 409

    with pytest.raises(HTTPException) as exc_status:
        employee_service.update_employee(db, admin.id, EmployeeUpdate(employment_status="inactive"), admin)
    assert exc_status.value.status_code == 409

    with pytest.raises(HTTPException) as exc_mgr:
        employee_service._manager_in_org(db, admin.id, admin.organization_id, employee_id=admin.id)
    assert exc_mgr.value.status_code == 422


# --- SEC-001, SEC-004, SEC-005, SEC-009, SEC-011, REL-002 via FastAPI TestClient ---


def _override_db(mock_db):
    def _dep():
        yield mock_db

    return _dep


def test_register_blocks_existing_email_even_with_employee_code():
    mock_db = MagicMock()
    mock_db.query.return_value.filter.return_value.first.return_value = (uuid4(),)
    app.dependency_overrides[get_db] = _override_db(mock_db)

    client = TestClient(app)
    resp = client.post(
        "/api/auth/register",
        json={
            "email": "existing@example.com",
            "employee_code": "EMP-001",
            "full_name": "Attacker",
            "password": "StrongPassword123!",
        },
    )
    assert resp.status_code == 409
    assert "staff record" not in resp.json()["detail"].lower()


def test_login_rate_limiting_and_ambiguous_multi_org():
    mock_db = MagicMock()
    mock_db.query.return_value.filter.return_value.limit.return_value.all.return_value = []
    app.dependency_overrides[get_db] = _override_db(mock_db)

    client = TestClient(app)
    statuses = [
        client.post("/api/auth/login", json={"email": "x@example.com", "password": "bad"}).status_code
        for _ in range(4)
    ]
    assert statuses == [401, 401, 401, 429]

    # Reset limiter and verify multi-org ambiguity returns 409 instead of picking .first().
    auth_rate_limiter.reset()
    mock_db.query.return_value.filter.return_value.limit.return_value.all.return_value = [
        SimpleNamespace(id=uuid4()),
        SimpleNamespace(id=uuid4()),
    ]
    resp = client.post("/api/auth/login", json={"email": "shared@example.com", "password": "secret"})
    assert resp.status_code == 409


def test_security_headers_and_health_live_endpoint():
    client = TestClient(app)
    live = client.get("/health/live")
    assert live.status_code == 200
    assert live.json() == {"status": "alive"}
    assert live.headers["x-content-type-options"] == "nosniff"
    assert live.headers["x-frame-options"] == "DENY"
    assert "x-request-id" in live.headers

    unauth = client.get("/api/employees/")
    assert unauth.status_code == 401
    assert unauth.headers["cache-control"] == "no-store, private"


def test_logout_revokes_token():
    emp = Employee(
        id=uuid4(),
        organization_id=uuid4(),
        role="employee",
        employment_status="active",
        full_name="Worker",
        email="worker@example.com",
        password_hash=hash_password("ValidPassword123!"),
        employee_code="EMP-10",
    )
    mock_db = MagicMock()
    mock_db.query.return_value.filter.return_value.first.return_value = emp
    app.dependency_overrides[get_db] = _override_db(mock_db)

    token, _ = create_access_token(emp.id)
    client = TestClient(app)
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/auth/me", headers=headers).status_code == 200
    assert client.post("/api/auth/logout", headers=headers).status_code == 204
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_exception_handlers_map_db_errors_cleanly():
    mock_db = MagicMock()
    emp = Employee(
        id=uuid4(),
        organization_id=uuid4(),
        role="administrator",
        employment_status="active",
        full_name="Admin",
        email="a@example.com",
        employee_code="A1",
    )
    app.dependency_overrides[get_current_employee] = lambda: emp
    app.dependency_overrides[get_db] = _override_db(mock_db)

    mock_db.query.side_effect = IntegrityError("stmt", {}, Exception("dup"))
    client = TestClient(app)
    assert client.get("/api/departments/").status_code == 409

    mock_db.query.side_effect = DataError("stmt", {}, Exception("overflow"))
    assert client.get("/api/departments/").status_code == 422

    mock_db.query.side_effect = OperationalError("stmt", {}, Exception("down"))
    assert client.get("/api/departments/").status_code == 503


def test_list_departments_uses_single_grouped_query():
    admin = Employee(
        id=uuid4(),
        organization_id=uuid4(),
        role="administrator",
        employment_status="active",
        full_name="Admin",
        email="a@example.com",
        employee_code="A1",
    )
    dept = SimpleNamespace(
        id=uuid4(), name="Finance", description="Core", organization_id=admin.organization_id, created_at=None
    )
    db = MagicMock()
    (
        db.query.return_value.outerjoin.return_value.filter.return_value.group_by.return_value.order_by.return_value.offset.return_value.limit.return_value.all.return_value
    ) = [(dept, 5)]

    result = departments.list_departments(db=db, actor=admin)
    assert len(result) == 1
    assert result[0]["employee_count"] == 5
    # Only one db.query(...) call instead of 1 + N!
    assert db.query.call_count == 1


def test_settings_accepts_csv_cors_and_postgres_scheme(monkeypatch):
    from app.config import Settings

    monkeypatch.setenv("CORS_ORIGINS", "https://finassist-five.vercel.app, https://preview.example")
    monkeypatch.setenv("DATABASE_URL", '  "DATABASE_URL=postgres://user:pass@localhost:5432/db"  ')
    monkeypatch.setenv("JWT_SECRET_KEY", "x" * 32)
    cfg = Settings(_env_file=None)
    assert cfg.cors_origins == ["https://finassist-five.vercel.app", "https://preview.example"]

    # When only outer quotes are present, or DATABASE_URL= prefix is present
    monkeypatch.setenv("DATABASE_URL", '"postgres://user:pass@localhost:5432/db"')
    assert Settings(_env_file=None).database_url == "postgresql://user:pass@localhost:5432/db"

    monkeypatch.setenv("DATABASE_URL", "DATABASE_URL=postgresql://user:pass@localhost:5432/db")
    assert Settings(_env_file=None).database_url == "postgresql://user:pass@localhost:5432/db"


def test_build_engine_never_crashes_import_and_redacts_secrets():
    from app.database import _build_engine, get_db_init_error

    eng = _build_engine("postgresql+bad_driver://secretuser:supersecret@db.example:5432/app")
    assert eng is None
    err = get_db_init_error() or ""
    assert "NoSuchModuleError" in err
    assert "supersecret" not in err
    # Restore module-level engine to clean state if needed
    _build_engine(None)
