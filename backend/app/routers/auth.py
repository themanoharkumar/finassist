"""Database-backed employee registration and JWT authentication."""

import logging
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.rate_limit import enforce_auth_rate_limit
from app.core.security import (
    DUMMY_PASSWORD_HASH,
    create_access_token,
    hash_password,
    revoke_token,
    verify_password,
)
from app.database import get_db
from app.dependencies.auth import bearer_scheme, get_current_employee, require_roles
from app.models.employee import Employee
from app.models.organization import Organization
from app.schemas.auth import (
    LoggedInEmployee,
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    RegisterResponse,
)

logger = logging.getLogger("finassist.auth")
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
def register(request_data: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    """Self-register a least-privilege employee account in a single-org setup.

    Pre-provisioned staff account activation via email + employee_code alone is
    intentionally disabled (SEC-001) until single-use invite tokens are configured.
    """
    enforce_auth_rate_limit(request, "register")
    email = str(request_data.email).strip().lower()

    existing = db.query(Employee.id).filter(
        func.lower(Employee.email) == email,
    ).first()
    if existing is not None:
        logger.info("register_rejected_existing_email")
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to register this email address. Sign in or contact your administrator.",
        )

    if not request_data.full_name or len(request_data.full_name.strip()) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Enter your full name to create a new account.",
        )

    organizations = db.query(Organization.id).limit(2).all()
    if not organizations:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Account registration is unavailable because no organization is configured.",
        )
    if len(organizations) != 1:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Self-registration is disabled for this multi-organization database. Ask an administrator for an invitation.",
        )

    # Never accept organization or role from the browser. Self-service creates
    # a least-privilege employee in the sole configured organization.
    generated_code = f"SELF-{uuid4().hex[:12].upper()}"
    employee = Employee(
        organization_id=organizations[0][0],
        employee_code=generated_code,
        full_name=request_data.full_name.strip(),
        email=email,
        password_hash=hash_password(request_data.password),
        role="employee",
        employment_status="active",
    )
    db.add(employee)

    try:
        db.commit()
        db.refresh(employee)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to register this email address. Sign in or contact your administrator.",
        ) from None
    except Exception:
        db.rollback()
        raise

    logger.info("employee_self_registered employee_id=%s", employee.id)
    return RegisterResponse(
        message="Account registered. You can now sign in.",
        email_confirmation_required=False,
    )


@router.post("/login", response_model=LoginResponse)
def login(request_data: LoginRequest, request: Request, db: Session = Depends(get_db)):
    enforce_auth_rate_limit(request, "login")
    identifier = request_data.email.strip().lower()
    matches = (
        db.query(Employee)
        .filter(
            or_(
                func.lower(Employee.email) == identifier,
                func.lower(Employee.employee_code) == identifier,
            )
        )
        .limit(2)
        .all()
    )

    if len(matches) == 0:
        # Equalize Argon2 verification cost to reduce user-enumeration timing delta.
        verify_password(request_data.password, DUMMY_PASSWORD_HASH)
        logger.warning("login_failed_unknown_identifier")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if len(matches) > 1:
        verify_password(request_data.password, DUMMY_PASSWORD_HASH)
        logger.warning("login_ambiguous_multi_org_identifier")
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Multiple accounts match this identifier. Please contact your administrator.",
        )

    employee = matches[0]
    if not verify_password(request_data.password, employee.password_hash):
        logger.warning("login_failed_bad_password employee_id=%s", employee.id)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if (employee.employment_status or "").strip().lower() != "active":
        logger.warning("login_failed_inactive employee_id=%s", employee.id)
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your account is inactive.")

    token, expires_in = create_access_token(employee.id)
    logger.info("login_succeeded employee_id=%s role=%s", employee.id, employee.role)
    return LoginResponse(
        access_token=token,
        expires_in=expires_in,
        employee=LoggedInEmployee.model_validate(employee),
    )


from pydantic import BaseModel, Field


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=20)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128, repr=False)
    new_password: str = Field(min_length=8, max_length=128, repr=False)


@router.get("/me", response_model=LoggedInEmployee)
def get_my_profile(current_employee: Employee = Depends(get_current_employee)):
    return current_employee


@router.patch("/me", response_model=LoggedInEmployee)
def update_my_profile(
    data: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_employee: Employee = Depends(get_current_employee),
):
    if data.full_name is not None:
        current_employee.full_name = data.full_name.strip()
    if data.phone is not None:
        current_employee.phone = data.phone.strip() or None
    db.commit()
    db.refresh(current_employee)
    return current_employee


@router.post("/change-password")
def change_password(
    data: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_employee: Employee = Depends(get_current_employee),
    credentials=Depends(bearer_scheme),
):
    if not verify_password(data.current_password, current_employee.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Current password is incorrect.")
    if data.new_password == data.current_password:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="New password must differ from current password.")
    current_employee.password_hash = hash_password(data.new_password)
    db.commit()
    if credentials is not None:
        revoke_token(credentials.credentials)
    logger.info("password_changed employee_id=%s", current_employee.id)
    return {"message": "Password updated. Please sign in again."}


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    current_employee: Employee = Depends(get_current_employee),
    credentials=Depends(bearer_scheme),
):
    """Revoke the current access token JTI immediately (single-process store)."""
    if credentials is not None:
        revoke_token(credentials.credentials)
    logger.info("logout_revoked employee_id=%s", current_employee.id)
    return None


@router.get("/admin-check")
def admin_check(current_employee: Employee = Depends(require_roles("administrator"))):
    return {
        "message": "Administrator access verified.",
        "employee": current_employee.full_name,
        "role": current_employee.role,
    }
