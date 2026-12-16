"""Organization- and role-scoped attendance routes."""

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.attendance import Attendance
from app.models.employee import Employee
from app.schemas.attendance import AttendanceCreate, AttendanceResponse, AttendanceUpdate
from app.utils.helpers import month_date_range

router = APIRouter(prefix="/attendance", tags=["Attendance"])


def _scoped_query(db: Session, actor: Employee):
    query = (
        db.query(Attendance, Employee.full_name)
        .join(Employee, Attendance.employee_id == Employee.id)
        .filter(Employee.organization_id == actor.organization_id)
    )
    if actor.role == "employee":
        return query.filter(Attendance.employee_id == actor.id)
    if actor.role == "manager":
        if actor.department_id is None:
            return query.filter(Attendance.employee_id == actor.id)
        return query.filter(
            (Employee.department_id == actor.department_id) | (Attendance.employee_id == actor.id)
        )
    return query


def _to_resp(row: Attendance, emp_name: str | None) -> AttendanceResponse:
    return AttendanceResponse(
        id=row.id,
        employee_id=row.employee_id,
        employee_name=emp_name,
        attendance_date=row.attendance_date,
        check_in=row.check_in,
        check_out=row.check_out,
        status=row.status,
        created_at=row.created_at,
    )


@router.get("/", response_model=list[AttendanceResponse])
def list_attendance(
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None, ge=2000, le=2100),
    employee_id: UUID | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    query = _scoped_query(db, actor)
    if month is not None and year is not None:
        start, end = month_date_range(year, month)
        query = query.filter(Attendance.attendance_date >= start, Attendance.attendance_date < end)
    if employee_id is not None and actor.role != "employee":
        query = query.filter(Attendance.employee_id == employee_id)
    rows = query.order_by(Attendance.attendance_date.desc()).offset(offset).limit(limit).all()
    return [_to_resp(att, name) for att, name in rows]


@router.get("/summary")
def attendance_summary(
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None, ge=2000, le=2100),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    now = datetime.now(timezone.utc)
    month = month or now.month
    year = year or now.year
    start, end = month_date_range(year, month)
    query = (
        db.query(Attendance.status, func.count(Attendance.id))
        .join(Employee, Attendance.employee_id == Employee.id)
        .filter(
            Employee.organization_id == actor.organization_id,
            Attendance.attendance_date >= start,
            Attendance.attendance_date < end,
        )
    )
    if actor.role == "employee":
        query = query.filter(Attendance.employee_id == actor.id)
    elif actor.role == "manager":
        if actor.department_id is None:
            query = query.filter(Attendance.employee_id == actor.id)
        else:
            query = query.filter(
                (Employee.department_id == actor.department_id) | (Attendance.employee_id == actor.id)
            )
    counts = {"present": 0, "absent": 0, "late": 0, "half_day": 0, "leave": 0}
    for st, cnt in query.group_by(Attendance.status).all():
        key = (st or "present").strip().lower()
        if key in counts:
            counts[key] += int(cnt)
    return {"month": month, "year": year, "total_records": sum(counts.values()), **counts}


@router.post("/check-in", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
def check_in(db: Session = Depends(get_db), actor: Employee = Depends(get_current_employee)):
    now = datetime.now(timezone.utc)
    today = now.date()
    existing = db.query(Attendance).filter(
        Attendance.employee_id == actor.id,
        Attendance.attendance_date == today,
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="You have already checked in today.")
    record = Attendance(
        employee_id=actor.id,
        attendance_date=today,
        check_in=now.time().replace(microsecond=0),
        status="present",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return _to_resp(record, actor.full_name)


@router.post("/check-out", response_model=AttendanceResponse)
def check_out(db: Session = Depends(get_db), actor: Employee = Depends(get_current_employee)):
    now = datetime.now(timezone.utc)
    today = now.date()
    record = db.query(Attendance).filter(
        Attendance.employee_id == actor.id,
        Attendance.attendance_date == today,
    ).first()
    if record is None:
        raise HTTPException(status_code=404, detail="No check-in found for today.")
    if record.check_out is not None:
        raise HTTPException(status_code=409, detail="You have already checked out today.")
    record.check_out = now.time().replace(microsecond=0)
    db.commit()
    db.refresh(record)
    return _to_resp(record, actor.full_name)


@router.post("/", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
def mark_attendance(
    data: AttendanceCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    target_id = data.employee_id or actor.id
    target = db.query(Employee).filter(
        Employee.id == target_id,
        Employee.organization_id == actor.organization_id,
    ).first()
    if target is None:
        raise HTTPException(status_code=404, detail="Employee not found.")
    if actor.role == "manager" and target.id != actor.id and (
        actor.department_id is None or target.department_id != actor.department_id
    ):
        raise HTTPException(status_code=403, detail="You can only mark attendance for your department.")
    record = Attendance(
        employee_id=target.id,
        attendance_date=data.attendance_date,
        check_in=data.check_in,
        check_out=data.check_out,
        status=data.status,
    )
    db.add(record)
    try:
        db.commit()
        db.refresh(record)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Attendance already exists for that employee and date.") from None
    return _to_resp(record, target.full_name)


@router.put("/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: UUID,
    data: AttendanceUpdate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    row = _scoped_query(db, actor).filter(Attendance.id == attendance_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Attendance record not found.")
    record, emp_name = row
    updates = data.model_dump(exclude_unset=True)
    for k, v in updates.items():
        setattr(record, k, v)
    if record.check_in and record.check_out and record.check_out <= record.check_in:
        raise HTTPException(status_code=422, detail="Check-out must be later than check-in.")
    db.commit()
    db.refresh(record)
    return _to_resp(record, emp_name)
