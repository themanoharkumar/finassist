"""Expense schemas matching the live expenses table."""

from datetime import date, datetime
from decimal import Decimal
from pathlib import PurePosixPath
from uuid import UUID

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator


def _validate_receipt_path(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    lower = cleaned.lower()
    if any(ch in cleaned for ch in ("\x00", "\\", "\r", "\n")):
        raise ValueError("Invalid characters in receipt_path.")
    if lower.startswith(("javascript:", "data:", "vbscript:", "file:")):
        raise ValueError("Unsupported URI scheme in receipt_path.")
    if cleaned.startswith("/") or PurePosixPath(cleaned).is_absolute():
        raise ValueError("receipt_path must be a relative storage key.")
    if ".." in PurePosixPath(cleaned).parts:
        raise ValueError("Path traversal is not allowed in receipt_path.")
    if len(cleaned) > 500:
        raise ValueError("receipt_path exceeds maximum length.")
    return cleaned


class ExpenseCreate(BaseModel):
    title: str = Field(
        min_length=2,
        max_length=150,
        validation_alias=AliasChoices("title", "name"),
    )
    category: str | None = Field(default=None, max_length=100)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    expense_date: date = Field(validation_alias=AliasChoices("expense_date", "date"))
    description: str | None = None
    receipt_path: str | None = Field(default=None, max_length=500)

    @field_validator("receipt_path")
    @classmethod
    def check_receipt_path(cls, value: str | None) -> str | None:
        return _validate_receipt_path(value)


class ExpenseUpdate(BaseModel):
    title: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
        validation_alias=AliasChoices("title", "name"),
    )
    category: str | None = Field(default=None, max_length=100)
    amount: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    expense_date: date | None = Field(
        default=None,
        validation_alias=AliasChoices("expense_date", "date"),
    )
    description: str | None = None


class ExpenseResponse(BaseModel):
    id: UUID
    organization_id: UUID
    recorded_by: UUID | None = None
    title: str
    category: str | None = None
    amount: Decimal
    expense_date: date
    description: str | None = None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class ExpenseSummaryResponse(BaseModel):
    month: int
    year: int
    total: Decimal
