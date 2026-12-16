"""Organization-scoped employee operations."""

from uuid import UUID, uuid4

from fastapi import HTTPException
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.department import Department
from app.models.employee import Employee
from app.models.shift import Shift
from app.schemas.employee import EmployeeCreate, EmployeeUpdate
from app.utils.helpers import escape_like


def _department_in_org(db: Session, department_id: UUID | None, organization_id: UUID) -> None:
    if department_id is not None and db.query(Department.id).filter(
        Department.id == department_id,
        Department.organization_id == organization_id,
    ).first() is None:
        raise HTTPException(status_code=422, detail="Department is outside your organization.")


def _shift_in_org(db: Session, shift_id: UUID | None, organization_id: UUID) -> None:
    if shift_id is not None and db.query(Shift.id).filter(
        Shift.id == shift_id,
        Shift.organization_id == organization_id,
    ).first() is None:
        raise HTTPException(status_code=422, detail="Shift is outside your organization.")


def _manager_in_org(
    db: Session,
    manager_id: UUID | None,
    organization_id: UUID,
    employee_id: UUID | None = None,
) -> None:
    if manager_id is None:
        return
    if employee_id is not None and manager_id == employee_id:
        raise HTTPException(status_code=422, detail="An employee cannot report to themselves.")
    manager = db.query(Employee.id, Employee.role, Employee.employment_status).filter(
        Employee.id == manager_id,
        Employee.organization_id == organization_id,
    ).first()
    if manager is None:
        raise HTTPException(status_code=422, detail="Reporting manager is outside your organization.")
    if (manager.role or "").strip().lower() not in {"manager", "administrator"}:
        raise HTTPException(status_code=422, detail="Reporting manager must hold a manager or administrator role.")


def create_employee(db: Session, data: EmployeeCreate, actor: Employee) -> Employee:
    email_lower = str(data.email).strip().lower()
    dup_conditions = [func.lower(Employee.email) == email_lower]
    if data.employee_code:
        dup_conditions.append(func.lower(Employee.employee_code) == data.employee_code.strip().lower())
    if db.query(Employee.id).filter(
        Employee.organization_id == actor.organization_id,
        or_(*dup_conditions),
    ).first():
        raise HTTPException(status_code=409, detail="Employee email or code already exists.")

    values = data.model_dump()
    department_name = values.pop("department_name", None)
    shift_name = values.pop("shift_name", None)
    manager_name = values.pop("manager_name", None)
    if not values.get("employee_code"):
        values["employee_code"] = f"EMP-{uuid4().hex[:10].upper()}"
    else:
        values["employee_code"] = values["employee_code"].strip()

    department_id = values.get("department_id")
    if department_name:
        department = db.query(Department).filter(
            Department.organization_id == actor.organization_id,
            func.lower(Department.name) == department_name.strip().lower(),
        ).first()
        if department is None:
            raise HTTPException(status_code=422, detail="Unknown department.")
        department_id = department.id
    _department_in_org(db, department_id, actor.organization_id)
    values["department_id"] = department_id

    if shift_name:
        shift = db.query(Shift).filter(
            Shift.organization_id == actor.organization_id,
            func.lower(Shift.shift_name) == shift_name.strip().lower(),
        ).first()
        if shift is None:
            raise HTTPException(status_code=422, detail="Unknown office shift.")
        values["shift_id"] = shift.id
    _shift_in_org(db, values.get("shift_id"), actor.organization_id)

    if manager_name:
        manager = db.query(Employee).filter(
            Employee.organization_id == actor.organization_id,
            Employee.role == "manager",
            func.lower(Employee.full_name) == manager_name.strip().lower(),
        ).first()
        if manager is None:
            raise HTTPException(status_code=422, detail="Unknown reporting manager.")
        values["manager_id"] = manager.id
    _manager_in_org(db, values.get("manager_id"), actor.organization_id)

    values["email"] = email_lower
    values["organization_id"] = actor.organization_id
    employee = Employee(**values)
    db.add(employee)
    try:
        db.commit()
        db.refresh(employee)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Employee email or code already exists.") from None
    except Exception:
        db.rollback()
        raise
    return employee


def get_all_employees(
    db: Session,
    actor: Employee,
    search: str | None = None,
    department_id: UUID | None = None,
    designation: str | None = None,
    limit: int = 100,
    offset: int = 0,
):
    query = db.query(Employee).filter(Employee.organization_id == actor.organization_id)
    if actor.role == "employee":
        query = query.filter(Employee.id == actor.id)
    elif actor.role == "manager":
        # Guard against NULL department_id compiling to IS NULL (SEC-002).
        if actor.department_id is None:
            return []
        query = query.filter(Employee.department_id == actor.department_id)
    if search:
        term = f"%{escape_like(search.strip())}%"
        query = query.filter(
            or_(
                Employee.full_name.ilike(term, escape="\\"),
                Employee.email.ilike(term, escape="\\"),
                Employee.employee_code.ilike(term, escape="\\"),
            )
        )
    if department_id:
        query = query.filter(Employee.department_id == department_id)
    if designation:
        query = query.filter(Employee.designation.ilike(f"%{escape_like(designation.strip())}%", escape="\\"))
    return query.order_by(Employee.full_name).offset(offset).limit(limit).all()


def get_employee_by_id(db: Session, employee_id: UUID, actor: Employee) -> Employee:
    query = db.query(Employee).filter(
        Employee.id == employee_id,
        Employee.organization_id == actor.organization_id,
    )
    if actor.role == "employee":
        query = query.filter(Employee.id == actor.id)
    elif actor.role == "manager":
        if actor.department_id is None:
            raise HTTPException(status_code=404, detail="Employee not found.")
        query = query.filter(Employee.department_id == actor.department_id)
    employee = query.first()
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found.")
    return employee


def update_employee(
    db: Session,
    employee_id: UUID,
    data: EmployeeUpdate,
    actor: Employee,
) -> Employee:
    employee = get_employee_by_id(db, employee_id, actor)
    updates = data.model_dump(exclude_unset=True)

    if employee.id == actor.id:
        if "role" in updates and updates["role"] != actor.role:
            raise HTTPException(status_code=409, detail="You cannot change your own role.")
        if "employment_status" in updates and updates["employment_status"] != "active":
            raise HTTPException(status_code=409, detail="You cannot deactivate your own account.")

    if updates.get("email") is not None:
        updates["email"] = str(updates["email"]).strip().lower()
        duplicate = db.query(Employee.id).filter(
            Employee.organization_id == actor.organization_id,
            func.lower(Employee.email) == updates["email"],
            Employee.id != employee.id,
        ).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="Email already belongs to an employee.")
    if "department_id" in updates:
        _department_in_org(db, updates["department_id"], actor.organization_id)
    if "shift_id" in updates:
        _shift_in_org(db, updates["shift_id"], actor.organization_id)
    if "manager_id" in updates:
        _manager_in_org(db, updates["manager_id"], actor.organization_id, employee_id=employee.id)

    for key, value in updates.items():
        setattr(employee, key, value)
    try:
        db.commit()
        db.refresh(employee)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Update conflicts with an existing record.") from None
    except Exception:
        db.rollback()
        raise
    return employee


def deactivate_employee(db: Session, employee_id: UUID, actor: Employee) -> Employee:
    employee = get_employee_by_id(db, employee_id, actor)
    if employee.id == actor.id:
        raise HTTPException(status_code=409, detail="You cannot deactivate your own account.")
    employee.employment_status = "inactive"
    db.commit()
    db.refresh(employee)
    return employee
