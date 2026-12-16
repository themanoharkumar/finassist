"""Payroll endpoints backed by the existing payroll table."""

from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import extract
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.employee import Employee
from app.models.payroll import Payroll
from app.schemas.payroll import PayrollCreate, PayrollResponse, PayrollUpdate
from app.utils.helpers import month_date_range, year_date_range

router = APIRouter(prefix="/payroll", tags=["Payroll"])


def _query(db: Session, actor: Employee):
    query = db.query(Payroll).join(Employee, Payroll.employee_id == Employee.id).filter(
        Employee.organization_id == actor.organization_id
    )
    if actor.role == "employee":
        query = query.filter(Payroll.employee_id == actor.id)
    elif actor.role == "manager":
        # Guard against NULL department_id compiling to IS NULL (SEC-002).
        if actor.department_id is None:
            return None
        query = query.filter(Employee.department_id == actor.department_id)
    return query


def _get(db: Session, payroll_id: UUID, actor: Employee) -> Payroll:
    query = _query(db, actor)
    if query is None:
        raise HTTPException(status_code=404, detail="Payroll record not found.")
    record = query.filter(Payroll.id == payroll_id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Payroll record not found.")
    return record


def _net(basic, allowances, deductions) -> Decimal:
    return Decimal(basic or 0) + Decimal(allowances or 0) - Decimal(deductions or 0)


@router.get("/", response_model=list[PayrollResponse])
def list_payroll(
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None, ge=2000, le=2100),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    query = _query(db, actor)
    if query is None:
        return []
    if year is not None and month is not None:
        start, end = month_date_range(year, month)
        query = query.filter(Payroll.pay_period_start >= start, Payroll.pay_period_start < end)
    elif year is not None:
        start, end = year_date_range(year)
        query = query.filter(Payroll.pay_period_start >= start, Payroll.pay_period_start < end)
    elif month is not None:
        query = query.filter(extract("month", Payroll.pay_period_start) == month)
    return query.order_by(Payroll.pay_period_start.desc()).offset(offset).limit(limit).all()


@router.post("/", response_model=PayrollResponse, status_code=status.HTTP_201_CREATED)
def create_payroll(
    data: PayrollCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    employee = db.query(Employee).filter(
        Employee.id == data.employee_id,
        Employee.organization_id == actor.organization_id,
    ).first()
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found.")
    if (employee.employment_status or "").strip().lower() != "active":
        raise HTTPException(status_code=409, detail="Cannot create payroll for an inactive employee.")
    exists = db.query(Payroll.id).filter(
        Payroll.employee_id == employee.id,
        Payroll.pay_period_start == data.pay_period_start,
    ).first()
    if exists:
        raise HTTPException(status_code=409, detail="Payroll already exists for this period.")
    values = data.model_dump()
    values["net_salary"] = _net(data.basic_salary, data.allowances, data.deductions)
    record = Payroll(**values)
    db.add(record)
    try:
        db.commit()
        db.refresh(record)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Payroll already exists for this period.") from None
    except Exception:
        db.rollback()
        raise
    return record


@router.get("/{payroll_id}", response_model=PayrollResponse)
def get_payroll(
    payroll_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    return _get(db, payroll_id, actor)


@router.put("/{payroll_id}", response_model=PayrollResponse)
def update_payroll(
    payroll_id: UUID,
    data: PayrollUpdate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    record = _get(db, payroll_id, actor)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(record, key, value)
    if (record.deductions or 0) > (record.basic_salary or 0) + (record.allowances or 0):
        raise HTTPException(status_code=422, detail="Deductions cannot exceed gross salary.")
    record.net_salary = _net(record.basic_salary, record.allowances, record.deductions)
    try:
        db.commit()
        db.refresh(record)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Payroll update conflicts with an existing record.") from None
    except Exception:
        db.rollback()
        raise
    return record


@router.delete("/{payroll_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_payroll(
    payroll_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    record = _get(db, payroll_id, actor)
    db.delete(record)
    db.commit()
    return None
