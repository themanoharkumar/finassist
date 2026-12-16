"""Verify that the pre-provisioned administrator can use database-backed login.

This intentionally does not create or modify an account. Administrator identity,
role, organization and password must be provisioned through the existing database
workflow; the password itself is never printed or reset here.
"""

import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import func

from app.database import SessionLocal
from app.models.employee import Employee

load_dotenv(Path(__file__).resolve().parent / ".env")


def verify_admin_record() -> None:
    email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    if not email:
        raise ValueError("Set ADMIN_EMAIL in backend/.env to check the administrator record.")

    with SessionLocal() as db:
        admin = db.query(Employee).filter(func.lower(Employee.email) == email).one_or_none()
        if admin is None:
            raise ValueError("No employee record matches ADMIN_EMAIL.")
        if admin.role != "administrator":
            raise ValueError("The matching employee is not an administrator.")
        if (admin.employment_status or "").lower() != "active":
            raise ValueError("The administrator account is inactive.")
        if not admin.password_hash:
            raise ValueError("The administrator has no password hash; provision credentials securely.")
        print("Existing active administrator record is ready for login.")


if __name__ == "__main__":
    verify_admin_record()
