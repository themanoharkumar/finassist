from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.config import settings
from app.core.security import (
    TOKEN_AUDIENCE,
    TOKEN_ISSUER,
    clear_revoked_tokens,
    create_access_token,
    decode_access_token,
    hash_password,
    revoke_token,
    verify_password,
)
from app.schemas.auth import LoginRequest
from app.schemas.employee import EmployeeCreate

TEST_SECRET = "test-only-secret-key-at-least-32-characters-long"


@pytest.fixture(autouse=True)
def hermetic_jwt_settings(monkeypatch):
    monkeypatch.setattr(settings, "jwt_secret_key", TEST_SECRET)
    monkeypatch.setattr(settings, "jwt_algorithm", "HS256")
    clear_revoked_tokens()
    yield
    clear_revoked_tokens()


def test_password_hash_round_trip():
    encoded = hash_password("temporary-test-password")
    assert encoded != "temporary-test-password"
    assert verify_password("temporary-test-password", encoded)
    assert not verify_password("wrong-password", encoded)


def test_jwt_round_trip_expiration_and_revocation():
    token, expires_in = create_access_token("4dca5446-0d5f-40dc-bac5-0bd73a8ed2c4")
    assert expires_in > 0
    assert str(decode_access_token(token)) == "4dca5446-0d5f-40dc-bac5-0bd73a8ed2c4"

    # SEC-005: Revoked token must fail decoding immediately.
    revoke_token(token)
    with pytest.raises(jwt.InvalidTokenError):
        decode_access_token(token)

    now = datetime.now(timezone.utc)
    expired = jwt.encode(
        {
            "sub": "4dca5446-0d5f-40dc-bac5-0bd73a8ed2c4",
            "type": "access",
            "iss": TOKEN_ISSUER,
            "aud": TOKEN_AUDIENCE,
            "iat": now - timedelta(minutes=5),
            "exp": now - timedelta(minutes=1),
        },
        TEST_SECRET,
        algorithm="HS256",
    )
    with pytest.raises(jwt.ExpiredSignatureError):
        decode_access_token(expired)


def test_login_accepts_existing_frontend_identifier_payload():
    request = LoginRequest.model_validate(
        {"identifier": "worker@example.com", "password": "temporary-test-password"}
    )
    assert request.email == "worker@example.com"


def test_employee_create_normalizes_existing_form_fields():
    employee = EmployeeCreate.model_validate({
        "id": "EMP-TEST-1",
        "name": "Test Employee",
        "email": "test.employee@example.com",
        "department": "Finance",
        "role": "Team Lead",
        "status": "Active",
    })
    assert employee.employee_code == "EMP-TEST-1"
    assert employee.full_name == "Test Employee"
    assert employee.department_name == "Finance"
    assert employee.role == "manager"
    assert employee.employment_status == "active"
