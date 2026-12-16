"""Payroll schemas matching the live PostgreSQL payroll table."""

from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

# Aligned with live DB CHECK constraint payroll_payment_status_check.
PaymentStatus = Literal["pending", "paid", "cancelled"]


class PayrollCreate(BaseModel):
    employee_id: UUID
    pay_period_start: date
    pay_period_end: date
    basic_salary: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    allowances: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    deductions: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    payment_date: date | None = None
    payment_status: PaymentStatus = "pending"

    @model_validator(mode="after")
    def valid_period(self):
        if self.pay_period_end < self.pay_period_start:
            raise ValueError("pay_period_end must be on or after pay_period_start")
        if self.deductions > self.basic_salary + self.allowances:
            raise ValueError("Deductions cannot exceed gross salary")
        return self


class PayrollUpdate(BaseModel):
    basic_salary: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    allowances: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    deductions: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    payment_date: date | None = None
    payment_status: PaymentStatus | None = None


class PayrollResponse(BaseModel):
    id: UUID
    employee_id: UUID
    pay_period_start: date
    pay_period_end: date
    basic_salary: Decimal
    allowances: Decimal | None = None
    deductions: Decimal | None = None
    net_salary: Decimal
    payment_date: date | None = None
    payment_status: str | None = None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
