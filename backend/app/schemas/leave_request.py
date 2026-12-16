"""Leave request schemas aligned with the live UUID-backed leave_requests table."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

LeaveType = Literal["casual", "sick", "earned", "emergency"]
LeaveStatus = Literal["pending", "approved", "rejected"]


class LeaveRequestCreate(BaseModel):
    leave_type: LeaveType
    start_date: date
    end_date: date
    reason: str = Field(min_length=3, max_length=1000)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date < self.start_date:
            raise ValueError("End date cannot be before start date.")
        return self


class LeaveRequestResponse(BaseModel):
    id: UUID
    employee_id: UUID
    employee_name: str | None = None
    leave_type: str
    start_date: date
    end_date: date
    reason: str | None = None
    status: str | None = None
    reviewed_by: UUID | None = None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
