"""Department API schemas matching the live PostgreSQL departments table."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class DepartmentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = None


class DepartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = None


class DepartmentResponse(BaseModel):
    id: UUID
    name: str
    description: str | None = None
    organization_id: UUID
    created_at: datetime | None = None
    employee_count: int = 0

    model_config = ConfigDict(from_attributes=True)
