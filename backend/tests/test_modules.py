"""Hermetic API tests for all newly wired backend modules.

Uses FastAPI TestClient with dependency overrides so no live Supabase DB or
production filesystem state is touched.
"""

from datetime import date, datetime, time, timezone
from decimal import Decimal
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.core.security import clear_revoked_tokens, create_access_token, hash_password
from app.database import get_db
from app.dependencies.auth import get_current_employee
from app.main import app
from app.routers import documents as documents_router
from app.routers.reports import _safe_csv_cell

TEST_SECRET = "test-only-secret-key-at-least-32-characters-long"


def _make_actor(role="employee", department_id=None, org_id=None, password="OldPassword123!"):
    return SimpleNamespace(
        id=uuid4(),
        organization_id=org_id or uuid4(),
        department_id=department_id,
        shift_id=None,
        manager_id=None,
        employee_code="EMP-100",
        full_name=f"Test {role.title()}",
        email=f"{role}@example.com",
        phone="9876543210",
        role=role,
        designation="Analyst",
        salary=Decimal("50000.00"),
        joining_date=date(2025, 1, 1),
        employment_status="active",
        password_hash=hash_password(password),
        created_at=datetime.now(timezone.utc),
    )


def _fake_db(first_result=None, all_result=None, scalar_result=0, delete_count=1):
    db = MagicMock()
    q = MagicMock()
    q.join.return_value = q
    q.outerjoin.return_value = q
    q.filter.return_value = q
    q.group_by.return_value = q
    q.order_by.return_value = q
    q.offset.return_value = q
    q.limit.return_value = q
    q.with_entities.return_value = q
    q.first.return_value = first_result
    q.all.return_value = all_result if all_result is not None else []
    q.count.return_value = scalar_result
    q.scalar.return_value = scalar_result
    q.delete.return_value = delete_count
    q.one.return_value = (0, Decimal("0"), Decimal("0"))
    db.query.return_value = q

    def _refresh(obj):
        if getattr(obj, "id", None) is None:
            obj.id = uuid4()
        if getattr(obj, "created_at", None) is None:
            obj.created_at = datetime.now(timezone.utc)

    db.refresh.side_effect = _refresh
    return db


@pytest.fixture(autouse=True)
def reset_overrides(monkeypatch):
    monkeypatch.setattr(settings, "jwt_secret_key", TEST_SECRET)
    monkeypatch.setattr(settings, "jwt_algorithm", "HS256")
    clear_revoked_tokens()
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()
    clear_revoked_tokens()


def _client_for(actor, db):
    app.dependency_overrides[get_current_employee] = lambda: actor
    app.dependency_overrides[get_db] = lambda: db
    return TestClient(app)


# --- 1. Unauthenticated access must return 401 across all new routes ---


@pytest.mark.parametrize(
    "method,path",
    [
        ("GET", "/api/attendance/"),
        ("GET", "/api/attendance/summary"),
        ("POST", "/api/attendance/check-in"),
        ("GET", "/api/leaves/"),
        ("GET", "/api/tasks/"),
        ("GET", "/api/announcements/"),
        ("GET", "/api/projects/"),
        ("GET", "/api/queries/"),
        ("GET", "/api/documents/"),
        ("GET", "/api/organization/"),
        ("GET", "/api/organization/shifts"),
        ("GET", "/api/reports/summary"),
        ("GET", "/api/reports/export/csv"),
        ("GET", "/api/assistant/conversations"),
        ("GET", "/api/expenses/"),
    ],
)
def test_new_routes_require_authentication(method, path):
    client = TestClient(app)
    res = client.request(method, path)
    assert res.status_code == 401, f"{method} {path} returned {res.status_code}"


# --- 2. Attendance check-in / check-out / duplicate guard ---


def test_attendance_check_in_and_duplicate_conflict():
    emp = _make_actor("employee")
    db = _fake_db(first_result=None)
    client = _client_for(emp, db)

    res = client.post("/api/attendance/check-in")
    assert res.status_code == 201
    body = res.json()
    assert body["employee_id"] == str(emp.id)
    assert body["status"] == "present"

    db_dup = _fake_db(first_result=SimpleNamespace(id=uuid4()))
    app.dependency_overrides[get_db] = lambda: db_dup
    assert client.post("/api/attendance/check-in").status_code == 409


def test_attendance_summary_defaults_month_and_year():
    emp = _make_actor("employee")
    db = _fake_db(all_result=[("present", 5), ("late", 1)])
    client = _client_for(emp, db)
    res = client.get("/api/attendance/summary")
    assert res.status_code == 200
    body = res.json()
    assert body["present"] == 5
    assert body["late"] == 1
    assert body["total_records"] == 6


def test_attendance_mark_requires_manager_or_admin():
    emp = _make_actor("employee")
    client = _client_for(emp, _fake_db())
    res = client.post(
        "/api/attendance/",
        json={"attendance_date": date.today().isoformat(), "status": "present"},
    )
    assert res.status_code == 403


# --- 3. Leaves apply / self-review blocked / invalid date range ---


def test_leave_apply_and_date_validation():
    emp = _make_actor("employee")
    client = _client_for(emp, _fake_db())
    bad = client.post(
        "/api/leaves/",
        json={
            "leave_type": "casual",
            "start_date": "2026-12-20",
            "end_date": "2026-12-18",
            "reason": "Family trip",
        },
    )
    assert bad.status_code == 422

    ok = client.post(
        "/api/leaves/",
        json={
            "leave_type": "casual",
            "start_date": "2026-12-20",
            "end_date": "2026-12-21",
            "reason": "Family trip",
        },
    )
    assert ok.status_code == 201
    assert ok.json()["status"] == "pending"


def test_manager_cannot_approve_own_leave():
    mgr = _make_actor("manager")
    own_leave = SimpleNamespace(
        id=uuid4(),
        employee_id=mgr.id,
        leave_type="casual",
        start_date=date(2026, 12, 20),
        end_date=date(2026, 12, 21),
        reason="Break",
        status="pending",
        reviewed_by=None,
        created_at=datetime.now(timezone.utc),
    )
    client = _client_for(mgr, _fake_db(first_result=(own_leave, mgr.full_name)))
    res = client.patch(f"/api/leaves/{own_leave.id}/approve")
    assert res.status_code == 403


# --- 4. Tasks & Announcements & Projects & Queries RBAC ---


def test_employee_task_creation_always_assigns_self():
    emp = _make_actor("employee")
    other_id = uuid4()
    client = _client_for(emp, _fake_db())
    res = client.post("/api/tasks/", json={"title": "Reconcile invoices", "assigned_to": str(other_id)})
    assert res.status_code == 201
    assert res.json()["assigned_to"] == str(emp.id)


def test_employee_cannot_publish_announcement_or_access_projects():
    emp = _make_actor("employee")
    client = _client_for(emp, _fake_db())
    assert (
        client.post("/api/announcements/", json={"title": "Notice", "description": "Hello all"}).status_code == 403
    )
    assert client.get("/api/projects/").status_code == 403
    assert client.get("/api/reports/summary").status_code == 403


def test_query_submit_and_admin_reply():
    emp = _make_actor("employee")
    q_id = uuid4()
    client = _client_for(emp, _fake_db())
    sub = client.post(
        "/api/queries/",
        json={"subject": "TDS question", "category": "payroll", "message": "Please explain TDS deduction."},
    )
    assert sub.status_code == 201
    assert sub.json()["status"] == "open"
    assert client.patch(f"/api/queries/{q_id}/reply", json={"reply": "Self reply"}).status_code == 403

    admin = _make_actor("administrator", org_id=emp.organization_id)
    item = SimpleNamespace(
        id=q_id,
        organization_id=emp.organization_id,
        employee_id=emp.id,
        answered_by=None,
        subject="TDS question",
        category="payroll",
        message="Please explain TDS deduction.",
        priority="normal",
        status="open",
        reply=None,
        created_at=datetime.now(timezone.utc),
        answered_at=None,
    )
    client_admin = _client_for(admin, _fake_db(first_result=(item, emp.full_name)))
    rep = client_admin.patch(f"/api/queries/{q_id}/reply", json={"reply": "TDS follows slab rate."})
    assert rep.status_code == 200
    assert rep.json()["status"] == "resolved"


# --- 5. Documents upload validation (extension, magic bytes, oversize, safe path) ---


def test_document_upload_validation_and_round_trip(tmp_path, monkeypatch):
    monkeypatch.setattr(documents_router, "UPLOAD_ROOT", tmp_path.resolve())
    emp = _make_actor("employee")
    client = _client_for(emp, _fake_db())

    # Reject non-PDF extension
    r1 = client.post(
        "/api/documents/upload",
        files={"file": ("notes.txt", b"%PDF-1.4 fake", "text/plain")},
    )
    assert r1.status_code == 422

    # Reject spoofed extension without PDF magic bytes
    r2 = client.post(
        "/api/documents/upload",
        files={"file": ("evil.pdf", b"MZ\x90\x00not a pdf", "application/pdf")},
    )
    assert r2.status_code == 422

    # Reject oversize (>10 MB)
    big = b"%PDF-1.4" + (b"0" * (10 * 1024 * 1024 + 5))
    r3 = client.post(
        "/api/documents/upload",
        files={"file": ("big.pdf", big, "application/pdf")},
    )
    assert r3.status_code == 413

    # Accept valid PDF & keep filename sanitized, employee scope locked
    r4 = client.post(
        "/api/documents/upload",
        data={"scope": "company", "category": "payslip"},
        files={"file": ("../../traversal.pdf", b"%PDF-1.4\n%%EOF\n", "application/pdf")},
    )
    assert r4.status_code == 201
    body = r4.json()
    assert body["scope"] == "employee"
    assert body["name"] == "traversal.pdf"
    stored_files = list(Path(tmp_path).rglob("*.pdf"))
    assert len(stored_files) == 1


# --- 6. Reports CSV formula neutralization ---


@pytest.mark.parametrize(
    "raw,expected",
    [
        ("=SUM(A1:A2)", "'=SUM(A1:A2)"),
        ("+cmd|' /C calc'!A0", "'+cmd|' /C calc'!A0"),
        ("-10+20", "'-10+20"),
        ("@HYPERLINK('http://x')", "'@HYPERLINK('http://x')"),
        ("Office supplies", "Office supplies"),
    ],
)
def test_csv_formula_neutralization(raw, expected):
    assert _safe_csv_cell(raw) == expected


def test_reports_export_csv_endpoint_sanitizes_cells():
    admin = _make_actor("administrator")
    row = SimpleNamespace(
        expense_date=date(2026, 12, 1),
        title="=2+2",
        category="Ops",
        amount=Decimal("100.00"),
        description="+danger",
    )
    client = _client_for(admin, _fake_db(all_result=[row]))
    res = client.get("/api/reports/export/csv?year=2026")
    assert res.status_code == 200
    assert "text/csv" in res.headers["content-type"]
    text = res.text
    assert "'=2+2" in text
    assert "'+danger" in text


# --- 7. Organization & Shifts RBAC ---


def test_organization_update_and_shifts_admin_only():
    emp = _make_actor("employee")
    client = _client_for(emp, _fake_db())
    assert client.put("/api/organization/", json={"name": "Hack Corp"}).status_code == 403
    assert (
        client.post(
            "/api/organization/shifts",
            json={"shift_name": "Night", "start_time": "22:00:00", "end_time": "06:00:00"},
        ).status_code
        == 403
    )

    admin = _make_actor("administrator", org_id=emp.organization_id)
    shift_client = _client_for(admin, _fake_db())
    res = shift_client.post(
        "/api/organization/shifts",
        json={"shift_name": "General", "start_time": "09:30:00", "end_time": "18:30:00"},
    )
    assert res.status_code == 201
    assert res.json()["shift_name"] == "General"


# --- 8. AI Assistant DB-grounded RBAC scoping ---


def test_assistant_chat_persists_and_respects_employee_scope():
    emp = _make_actor("employee")
    db = _fake_db(all_result=[])
    client = _client_for(emp, db)
    res = client.post("/api/assistant/chat", json={"message": "Give me my full summary"})
    assert res.status_code == 200
    body = res.json()
    assert body["role"] == "assistant"
    tables = {s["table"] for s in body["sources"]}
    assert "payroll" in tables
    assert "expenses" in tables
    assert "employees" not in tables  # employees cannot see org headcount
    assert "projects" not in tables   # employees cannot see org projects
    assert db.add.call_count == 2     # user msg + assistant msg persisted


# --- 9. Auth profile update & password change ---


def test_profile_update_and_change_password_revokes_token():
    emp = _make_actor("employee", password="OldPassword123!")
    db = _fake_db()
    client = _client_for(emp, db)

    prof = client.patch("/api/auth/me", json={"full_name": "Updated Name", "phone": "9999999999"})
    assert prof.status_code == 200
    assert prof.json()["full_name"] == "Updated Name"

    wrong = client.post(
        "/api/auth/change-password",
        json={"current_password": "WrongPassword!", "new_password": "NewPassword456!"},
    )
    assert wrong.status_code == 401

    token = create_access_token({"sub": str(emp.id), "role": emp.role, "org_id": str(emp.organization_id)})
    ok = client.post(
        "/api/auth/change-password",
        headers={"Authorization": f"Bearer {token}"},
        json={"current_password": "OldPassword123!", "new_password": "NewPassword456!"},
    )
    assert ok.status_code == 200
    assert "Please sign in again" in ok.json()["message"]


# --- 10. Employee expense self-service ---


def test_employee_can_submit_own_expense_but_cannot_delete():
    emp = _make_actor("employee")
    client = _client_for(emp, _fake_db())
    res = client.post(
        "/api/expenses/",
        json={"title": "Cab fare", "category": "Travel", "amount": "450.00", "expense_date": "2026-12-01"},
    )
    assert res.status_code == 201
    assert res.json()["recorded_by"] == str(emp.id)
    assert client.delete(f"/api/expenses/{uuid4()}").status_code == 403
