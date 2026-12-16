"""Shift schemas aligned with the live UUID-backed shifts table."""

from datetime import datetime, time
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ShiftCreate(BaseModel):
    shift_name: str = Field(min_length=2, max_length=100)
    start_time: time
    end_time: time


class ShiftResponse(BaseModel):
    id: UUID
    organization_id: UUID
    shift_name: str
    start_time: time
    end_time: time
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
