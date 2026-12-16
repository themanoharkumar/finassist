"""Organization-scoped project tracking routes."""

from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import require_roles
from app.models.department import Department
from app.models.employee import Employee
from app.models.project import Project

router = APIRouter(prefix="/projects", tags=["Projects"])

ProjectStatus = Literal["upcoming", "planning", "ongoing", "on_hold", "completed", "delayed"]
ProjectPriority = Literal["low", "medium", "high", "urgent"]


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    code: str | None = Field(default=None, max_length=40)
    description: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=80)
    client_name: str | None = Field(default=None, max_length=150)
    department_id: UUID | None = None
    budget: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    spent: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=2)
    progress: int = Field(default=0, ge=0, le=100)
    priority: ProjectPriority = "medium"
    status: ProjectStatus = "planning"
    start_date: date | None = None
    due_date: date | None = None

    @model_validator(mode="after")
    def validate_dates(self):
        if self.start_date and self.due_date and self.due_date < self.start_date:
            raise ValueError("Due date cannot precede start date.")
        return self


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    budget: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    spent: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    progress: int | None = Field(default=None, ge=0, le=100)
    priority: ProjectPriority | None = None
    status: ProjectStatus | None = None
    due_date: date | None = None


class ProjectResponse(BaseModel):
    id: UUID
    organization_id: UUID
    department_id: UUID | None = None
    manager_id: UUID | None = None
    code: str | None = None
    name: str
    description: str | None = None
    category: str | None = None
    client_name: str | None = None
    budget: Decimal
    spent: Decimal
    progress: int
    priority: str
    status: str
    start_date: date | None = None
    due_date: date | None = None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


def _scoped_project_query(db: Session, actor: Employee):
    query = db.query(Project).filter(Project.organization_id == actor.organization_id)
    if actor.role == "manager":
        if actor.department_id is None:
            query = query.filter(Project.manager_id == actor.id)
        else:
            query = query.filter(
                (Project.department_id == actor.department_id) | (Project.manager_id == actor.id)
            )
    return query


@router.get("/", response_model=list[ProjectResponse])
def list_projects(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    return _scoped_project_query(db, actor).order_by(Project.created_at.desc()).offset(offset).limit(limit).all()


@router.post("/", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    if data.department_id is not None:
        dept = db.query(Department.id).filter(
            Department.id == data.department_id,
            Department.organization_id == actor.organization_id,
        ).first()
        if dept is None:
            raise HTTPException(status_code=422, detail="Department is outside your organization.")
    project = Project(
        **data.model_dump(),
        organization_id=actor.organization_id,
        manager_id=actor.id,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: UUID,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    project = _scoped_project_query(db, actor).filter(Project.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(project, k, v)
    db.commit()
    db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    project = db.query(Project).filter(
        Project.id == project_id,
        Project.organization_id == actor.organization_id,
    ).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    db.delete(project)
    db.commit()
    return None
