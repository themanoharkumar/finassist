"""Attendance schemas aligned with the live UUID-backed attendance table."""

from datetime import date, datetime, time
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, model_validator

AttendanceStatus = Literal["present", "absent", "late", "half_day", "leave"]


class AttendanceCreate(BaseModel):
    employee_id: UUID | None = None
    attendance_date: date
    check_in: time | None = None
    check_out: time | None = None
    status: AttendanceStatus = "present"

    @model_validator(mode="after")
    def validate_times(self):
        if self.check_in is not None and self.check_out is not None and self.check_out <= self.check_in:
            raise ValueError("Check-out must be later than check-in.")
        return self


class AttendanceUpdate(BaseModel):
    check_in: time | None = None
    check_out: time | None = None
    status: AttendanceStatus | None = None


class AttendanceResponse(BaseModel):
    id: UUID
    employee_id: UUID
    employee_name: str | None = None
    attendance_date: date
    check_in: time | None = None
    check_out: time | None = None
    status: str | None = None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
