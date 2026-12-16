"""Organization- and role-scoped leave management routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.employee import Employee
from app.models.leave_request import LeaveRequest
from app.schemas.leave_request import LeaveRequestCreate, LeaveRequestResponse

router = APIRouter(prefix="/leaves", tags=["Leaves"])


def _scoped_query(db: Session, actor: Employee):
    query = (
        db.query(LeaveRequest, Employee.full_name)
        .join(Employee, LeaveRequest.employee_id == Employee.id)
        .filter(Employee.organization_id == actor.organization_id)
    )
    if actor.role == "employee":
        return query.filter(LeaveRequest.employee_id == actor.id)
    if actor.role == "manager":
        if actor.department_id is None:
            return query.filter(LeaveRequest.employee_id == actor.id)
        return query.filter(
            (Employee.department_id == actor.department_id) | (LeaveRequest.employee_id == actor.id)
        )
    return query


def _to_resp(row: LeaveRequest, emp_name: str | None) -> LeaveRequestResponse:
    return LeaveRequestResponse(
        id=row.id,
        employee_id=row.employee_id,
        employee_name=emp_name,
        leave_type=row.leave_type,
        start_date=row.start_date,
        end_date=row.end_date,
        reason=row.reason,
        status=row.status,
        reviewed_by=row.reviewed_by,
        created_at=row.created_at,
    )


@router.get("/", response_model=list[LeaveRequestResponse])
def list_leaves(
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    query = _scoped_query(db, actor)
    if status_filter:
        query = query.filter(LeaveRequest.status == status_filter.strip().lower())
    rows = query.order_by(LeaveRequest.created_at.desc()).offset(offset).limit(limit).all()
    return [_to_resp(leave, name) for leave, name in rows]


@router.post("/", response_model=LeaveRequestResponse, status_code=status.HTTP_201_CREATED)
def apply_leave(
    data: LeaveRequestCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    leave = LeaveRequest(
        employee_id=actor.id,
        leave_type=data.leave_type,
        start_date=data.start_date,
        end_date=data.end_date,
        reason=data.reason.strip(),
        status="pending",
    )
    db.add(leave)
    db.commit()
    db.refresh(leave)
    return _to_resp(leave, actor.full_name)


def _decide(db: Session, leave_id: UUID, actor: Employee, new_status: str) -> LeaveRequestResponse:
    row = _scoped_query(db, actor).filter(LeaveRequest.id == leave_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Leave request not found.")
    leave, emp_name = row
    if leave.employee_id == actor.id and actor.role != "administrator":
        raise HTTPException(status_code=403, detail="You cannot review your own leave request.")
    if leave.status != "pending":
        raise HTTPException(status_code=409, detail="Only pending leave requests can be reviewed.")
    leave.status = new_status
    leave.reviewed_by = actor.id
    db.commit()
    db.refresh(leave)
    return _to_resp(leave, emp_name)


@router.patch("/{leave_id}/approve", response_model=LeaveRequestResponse)
def approve_leave(
    leave_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    return _decide(db, leave_id, actor, "approved")


@router.patch("/{leave_id}/reject", response_model=LeaveRequestResponse)
def reject_leave(
    leave_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    return _decide(db, leave_id, actor, "rejected")


@router.delete("/{leave_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancel_leave(
    leave_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    row = (
        db.query(LeaveRequest)
        .join(Employee, LeaveRequest.employee_id == Employee.id)
        .filter(
            LeaveRequest.id == leave_id,
            Employee.organization_id == actor.organization_id,
        )
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Leave request not found.")
    if actor.role != "administrator":
        if row.employee_id != actor.id or row.status != "pending":
            raise HTTPException(status_code=403, detail="Only your own pending requests can be cancelled.")
    db.delete(row)
    db.commit()
    return None
