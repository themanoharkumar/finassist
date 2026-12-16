"""Request and safe response models for authentication."""

from uuid import UUID

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field


class LoginRequest(BaseModel):
    email: str = Field(
        min_length=1,
        max_length=254,
        validation_alias=AliasChoices("email", "identifier"),
    )
    password: str = Field(min_length=1, max_length=128, repr=False)


class RegisterRequest(BaseModel):
    email: EmailStr = Field(validation_alias=AliasChoices("email", "identifier"))
    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
        validation_alias=AliasChoices("full_name", "name"),
    )
    employee_code: str | None = Field(
        default=None,
        min_length=1,
        max_length=50,
        validation_alias=AliasChoices("employee_code", "employeeId"),
    )
    password: str = Field(min_length=8, max_length=128, repr=False)


class RegisterResponse(BaseModel):
    message: str
    email_confirmation_required: bool = True


class LoggedInEmployee(BaseModel):
    id: UUID
    organization_id: UUID
    department_id: UUID | None = None
    shift_id: UUID | None = None
    employee_code: str
    full_name: str
    email: EmailStr
    phone: str | None = None
    designation: str | None = None
    role: str
    employment_status: str | None = None

    model_config = ConfigDict(from_attributes=True)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    employee: LoggedInEmployee
