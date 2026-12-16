"""Organization-scoped department endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.department import Department
from app.models.employee import Employee
from app.schemas.department import DepartmentCreate, DepartmentResponse, DepartmentUpdate

router = APIRouter(prefix="/departments", tags=["Departments"])


def _department(db: Session, department_id: UUID, actor: Employee) -> Department:
    query = db.query(Department).filter(
        Department.id == department_id,
        Department.organization_id == actor.organization_id,
    )
    if actor.role != "administrator":
        if actor.department_id is None:
            raise HTTPException(status_code=404, detail="Department not found.")
        query = query.filter(Department.id == actor.department_id)
    result = query.first()
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found.")
    return result


def _to_response(department: Department, employee_count: int) -> dict:
    return {
        "id": department.id,
        "name": department.name,
        "description": department.description,
        "organization_id": department.organization_id,
        "created_at": department.created_at,
        "employee_count": int(employee_count or 0),
    }


@router.get("/", response_model=list[DepartmentResponse])
def list_departments(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    # Single LEFT OUTER JOIN + GROUP BY eliminates the N+1 count query (PERF-005).
    query = (
        db.query(Department, func.count(Employee.id))
        .outerjoin(Employee, Employee.department_id == Department.id)
        .filter(Department.organization_id == actor.organization_id)
    )
    if actor.role != "administrator":
        if actor.department_id is None:
            return []
        query = query.filter(Department.id == actor.department_id)
    rows = (
        query.group_by(Department.id)
        .order_by(Department.name)
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [_to_response(dept, count) for dept, count in rows]


@router.post("/", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED)
def create_department(
    data: DepartmentCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    name = data.name.strip()
    exists = db.query(Department.id).filter(
        Department.organization_id == actor.organization_id,
        func.lower(Department.name) == name.lower(),
    ).first()
    if exists:
        raise HTTPException(status_code=409, detail="Department name already exists.")
    department = Department(
        name=name,
        description=data.description,
        organization_id=actor.organization_id,
    )
    db.add(department)
    try:
        db.commit()
        db.refresh(department)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Department name already exists.") from None
    except Exception:
        db.rollback()
        raise
    return _to_response(department, 0)


@router.get("/{department_id}", response_model=DepartmentResponse)
def get_department(
    department_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    department = _department(db, department_id, actor)
    count = db.query(func.count(Employee.id)).filter(Employee.department_id == department.id).scalar() or 0
    return _to_response(department, count)


@router.put("/{department_id}", response_model=DepartmentResponse)
def update_department(
    department_id: UUID,
    data: DepartmentUpdate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    department = _department(db, department_id, actor)
    updates = data.model_dump(exclude_unset=True)
    if updates.get("name") is not None:
        updates["name"] = updates["name"].strip()
        duplicate = db.query(Department.id).filter(
            Department.organization_id == actor.organization_id,
            func.lower(Department.name) == updates["name"].lower(),
            Department.id != department.id,
        ).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="Department name already exists.")
    for key, value in updates.items():
        setattr(department, key, value)
    try:
        db.commit()
        db.refresh(department)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Department name already exists.") from None
    except Exception:
        db.rollback()
        raise
    count = db.query(func.count(Employee.id)).filter(Employee.department_id == department.id).scalar() or 0
    return _to_response(department, count)


@router.delete("/{department_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_department(
    department_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    department = _department(db, department_id, actor)
    has_employees = db.query(Employee.id).filter(Employee.department_id == department.id).first()
    if has_employees:
        raise HTTPException(
            status_code=409,
            detail="Department has employees and cannot be deleted.",
        )
    try:
        db.delete(department)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Department is still referenced and cannot be deleted.",
        ) from None
    return None
