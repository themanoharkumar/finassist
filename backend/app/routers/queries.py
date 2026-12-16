"""Employee finance and HR query support routes."""

from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.employee import Employee
from app.models.employee_query import EmployeeQuery

router = APIRouter(prefix="/queries", tags=["Queries"])

QueryPriority = Literal["low", "normal", "high", "urgent"]
QueryStatus = Literal["open", "in_review", "resolved"]


class QueryCreate(BaseModel):
    subject: str = Field(min_length=3, max_length=200)
    category: str = Field(default="payroll", max_length=60)
    message: str = Field(min_length=5, max_length=3000)
    priority: QueryPriority = "normal"


class QueryReply(BaseModel):
    reply: str = Field(min_length=2, max_length=3000)
    status: QueryStatus = "resolved"


class QueryResponse(BaseModel):
    id: UUID
    organization_id: UUID
    employee_id: UUID
    employee_name: str | None = None
    answered_by: UUID | None = None
    subject: str
    category: str
    message: str
    priority: str
    status: str
    reply: str | None = None
    created_at: datetime | None = None
    answered_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


def _scoped_query(db: Session, actor: Employee):
    query = (
        db.query(EmployeeQuery, Employee.full_name)
        .join(Employee, EmployeeQuery.employee_id == Employee.id)
        .filter(EmployeeQuery.organization_id == actor.organization_id)
    )
    if actor.role == "employee":
        return query.filter(EmployeeQuery.employee_id == actor.id)
    if actor.role == "manager":
        if actor.department_id is None:
            return query.filter(EmployeeQuery.employee_id == actor.id)
        return query.filter(
            (Employee.department_id == actor.department_id) | (EmployeeQuery.employee_id == actor.id)
        )
    return query


@router.get("/", response_model=list[QueryResponse])
def list_queries(
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    query = _scoped_query(db, actor)
    if status_filter:
        query = query.filter(EmployeeQuery.status == status_filter.strip().lower())
    rows = query.order_by(EmployeeQuery.created_at.desc()).limit(limit).all()
    return [
        QueryResponse(
            id=q.id,
            organization_id=q.organization_id,
            employee_id=q.employee_id,
            employee_name=name,
            answered_by=q.answered_by,
            subject=q.subject,
            category=q.category,
            message=q.message,
            priority=q.priority,
            status=q.status,
            reply=q.reply,
            created_at=q.created_at,
            answered_at=q.answered_at,
        )
        for q, name in rows
    ]


@router.post("/", response_model=QueryResponse, status_code=status.HTTP_201_CREATED)
def submit_query(
    data: QueryCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    item = EmployeeQuery(
        organization_id=actor.organization_id,
        employee_id=actor.id,
        subject=data.subject.strip(),
        category=data.category.strip().lower(),
        message=data.message.strip(),
        priority=data.priority,
        status="open",
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return QueryResponse(
        id=item.id,
        organization_id=item.organization_id,
        employee_id=item.employee_id,
        employee_name=actor.full_name,
        answered_by=None,
        subject=item.subject,
        category=item.category,
        message=item.message,
        priority=item.priority,
        status=item.status,
        reply=None,
        created_at=item.created_at,
        answered_at=None,
    )


@router.patch("/{query_id}/reply", response_model=QueryResponse)
def reply_query(
    query_id: UUID,
    data: QueryReply,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    row = _scoped_query(db, actor).filter(EmployeeQuery.id == query_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Query not found.")
    item, name = row
    item.reply = data.reply.strip()
    item.status = data.status
    item.answered_by = actor.id
    item.answered_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(item)
    return QueryResponse(
        id=item.id,
        organization_id=item.organization_id,
        employee_id=item.employee_id,
        employee_name=name,
        answered_by=item.answered_by,
        subject=item.subject,
        category=item.category,
        message=item.message,
        priority=item.priority,
        status=item.status,
        reply=item.reply,
        created_at=item.created_at,
        answered_at=item.answered_at,
    )
