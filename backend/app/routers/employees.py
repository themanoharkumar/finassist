"""Organization-scoped employee management endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.employee import Employee
from app.schemas.employee import EmployeeCreate, EmployeeResponse, EmployeeUpdate
from app.services.employee_service import (
    create_employee,
    deactivate_employee,
    get_all_employees,
    get_employee_by_id,
    update_employee,
)

router = APIRouter(prefix="/employees", tags=["Employee Management"])


@router.post("/", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
def add_employee(
    data: EmployeeCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    return create_employee(db, data, actor)


@router.get("/", response_model=list[EmployeeResponse])
def list_employees(
    search: str | None = None,
    department_id: UUID | None = None,
    designation: str | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    return get_all_employees(db, actor, search, department_id, designation, limit, offset)


@router.get("/{employee_id}", response_model=EmployeeResponse)
def employee_details(
    employee_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    return get_employee_by_id(db, employee_id, actor)


@router.put("/{employee_id}", response_model=EmployeeResponse)
def edit_employee(
    employee_id: UUID,
    data: EmployeeUpdate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    return update_employee(db, employee_id, data, actor)


@router.delete("/{employee_id}", response_model=EmployeeResponse)
def remove_employee(
    employee_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    return deactivate_employee(db, employee_id, actor)
