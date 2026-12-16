"""Organization- and role-scoped task management routes."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee
from app.models.employee import Employee
from app.models.task import Task

router = APIRouter(prefix="/tasks", tags=["Tasks"])

TaskPriority = Literal["low", "medium", "high", "urgent"]
TaskStatus = Literal["pending", "in_progress", "completed"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=80)
    priority: TaskPriority = "medium"
    due_date: date | None = None
    assigned_to: UUID | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    priority: TaskPriority | None = None
    status: TaskStatus | None = None
    due_date: date | None = None


class TaskResponse(BaseModel):
    id: UUID
    organization_id: UUID
    department_id: UUID | None = None
    assigned_to: UUID | None = None
    assignee_name: str | None = None
    created_by: UUID | None = None
    title: str
    description: str | None = None
    category: str | None = None
    priority: str
    status: str
    due_date: date | None = None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


def _scoped_query(db: Session, actor: Employee):
    query = db.query(Task).filter(Task.organization_id == actor.organization_id)
    if actor.role == "employee":
        query = query.filter((Task.assigned_to == actor.id) | (Task.created_by == actor.id))
    elif actor.role == "manager":
        if actor.department_id is None:
            query = query.filter((Task.assigned_to == actor.id) | (Task.created_by == actor.id))
        else:
            query = query.filter(
                (Task.department_id == actor.department_id)
                | (Task.assigned_to == actor.id)
                | (Task.created_by == actor.id)
            )
    return query


def _enrich(db: Session, tasks: list[Task]) -> list[TaskResponse]:
    ids = {t.assigned_to for t in tasks if t.assigned_to}
    names = {}
    if ids:
        names = dict(db.query(Employee.id, Employee.full_name).filter(Employee.id.in_(ids)).all())
    return [
        TaskResponse(
            id=t.id,
            organization_id=t.organization_id,
            department_id=t.department_id,
            assigned_to=t.assigned_to,
            assignee_name=names.get(t.assigned_to),
            created_by=t.created_by,
            title=t.title,
            description=t.description,
            category=t.category,
            priority=t.priority,
            status=t.status,
            due_date=t.due_date,
            created_at=t.created_at,
        )
        for t in tasks
    ]


@router.get("/", response_model=list[TaskResponse])
def list_tasks(
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    query = _scoped_query(db, actor)
    if status_filter:
        query = query.filter(Task.status == status_filter.strip().lower())
    rows = query.order_by(Task.created_at.desc()).offset(offset).limit(limit).all()
    return _enrich(db, rows)


@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    data: TaskCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    assigned_id = data.assigned_to or actor.id
    dept_id = actor.department_id
    if actor.role == "employee":
        assigned_id = actor.id
    else:
        assignee = db.query(Employee).filter(
            Employee.id == assigned_id,
            Employee.organization_id == actor.organization_id,
        ).first()
        if assignee is None:
            raise HTTPException(status_code=422, detail="Assignee is outside your organization.")
        dept_id = assignee.department_id or actor.department_id

    task = Task(
        organization_id=actor.organization_id,
        department_id=dept_id,
        assigned_to=assigned_id,
        created_by=actor.id,
        title=data.title.strip(),
        description=data.description,
        category=data.category,
        priority=data.priority,
        status="pending",
        due_date=data.due_date,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _enrich(db, [task])[0]


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: UUID,
    data: TaskUpdate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    task = _scoped_query(db, actor).filter(Task.id == task_id).first()
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found.")
    updates = data.model_dump(exclude_unset=True)
    for k, v in updates.items():
        setattr(task, k, v)
    db.commit()
    db.refresh(task)
    return _enrich(db, [task])[0]


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    task = _scoped_query(db, actor).filter(Task.id == task_id).first()
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found.")
    if actor.role == "employee" and task.created_by != actor.id:
        raise HTTPException(status_code=403, detail="Only the task creator or manager can delete this task.")
    db.delete(task)
    db.commit()
    return None
