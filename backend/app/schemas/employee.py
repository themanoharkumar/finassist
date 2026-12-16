"""Employee API schemas matching the live PostgreSQL employees table."""

from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field, model_validator

Role = Literal["administrator", "manager", "employee"]
# Aligned with live DB CHECK constraint employees_employment_status_check.
EmploymentStatus = Literal["active", "inactive", "resigned"]


class EmployeeCreate(BaseModel):
    employee_code: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
        validation_alias=AliasChoices("employee_code", "id"),
    )
    full_name: str = Field(
        min_length=2,
        max_length=150,
        validation_alias=AliasChoices("full_name", "name"),
    )
    email: EmailStr
    phone: str | None = Field(default=None, max_length=20)
    designation: str | None = Field(default=None, max_length=100)
    department_id: UUID | None = None
    department_name: str | None = Field(
        default=None,
        validation_alias=AliasChoices("department_name", "department"),
    )
    shift_id: UUID | None = None
    shift_name: str | None = Field(
        default=None,
        validation_alias=AliasChoices("shift_name", "shift"),
    )
    manager_id: UUID | None = None
    manager_name: str | None = Field(
        default=None,
        validation_alias=AliasChoices("manager_name", "manager"),
    )
    role: Role = "employee"
    joining_date: date | None = Field(
        default=None,
        validation_alias=AliasChoices("joining_date", "joined"),
    )
    employment_status: EmploymentStatus = Field(
        default="active",
        validation_alias=AliasChoices("employment_status", "status"),
    )
    salary: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=12,
        decimal_places=2,
        validation_alias=AliasChoices("salary", "gross", "basic"),
    )

    @model_validator(mode="before")
    @classmethod
    def normalize_frontend_values(cls, value):
        if isinstance(value, dict):
            value = dict(value)
            if "role" in value:
                if value["role"] is None:
                    value.pop("role")
                else:
                    role = str(value["role"]).strip().lower()
                    value["role"] = {"team lead": "manager", "senior manager": "manager"}.get(role, role)
            for key in ("status", "employment_status"):
                if key in value:
                    if value[key] is None:
                        value.pop(key)
                    else:
                        value[key] = str(value[key]).strip().lower()
        return value


class EmployeeUpdate(BaseModel):
    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
        validation_alias=AliasChoices("full_name", "name"),
    )
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20)
    designation: str | None = Field(default=None, max_length=100)
    department_id: UUID | None = None
    shift_id: UUID | None = None
    manager_id: UUID | None = None
    role: Role | None = None
    employment_status: EmploymentStatus | None = None
    salary: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)


class EmployeeResponse(BaseModel):
    id: UUID
    organization_id: UUID
    employee_code: str
    full_name: str
    email: EmailStr
    phone: str | None = None
    designation: str | None = None
    department_id: UUID | None = None
    shift_id: UUID | None = None
    manager_id: UUID | None = None
    role: str
    joining_date: date | None = None
    employment_status: str | None = None
    salary: Decimal | None = None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
