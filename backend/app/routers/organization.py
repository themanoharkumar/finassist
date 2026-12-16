"""Organization profile and shift management routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.employee import Employee
from app.models.organization import Organization
from app.models.shift import Shift
from app.schemas.organization import OrganizationResponse, OrganizationUpdate
from app.schemas.shift import ShiftCreate, ShiftResponse

router = APIRouter(prefix="/organization", tags=["Organization"])


@router.get("/", response_model=OrganizationResponse)
def get_organization(
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    org = db.query(Organization).filter(Organization.id == actor.organization_id).first()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found.")
    return org


@router.put("/", response_model=OrganizationResponse)
def update_organization(
    data: OrganizationUpdate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    org = db.query(Organization).filter(Organization.id == actor.organization_id).first()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found.")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(org, key, value)
    db.commit()
    db.refresh(org)
    return org


@router.get("/shifts", response_model=list[ShiftResponse])
def list_shifts(
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    return (
        db.query(Shift)
        .filter(Shift.organization_id == actor.organization_id)
        .order_by(Shift.start_time)
        .all()
    )


@router.post("/shifts", response_model=ShiftResponse, status_code=status.HTTP_201_CREATED)
def create_shift(
    data: ShiftCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    shift = Shift(
        organization_id=actor.organization_id,
        shift_name=data.shift_name.strip(),
        start_time=data.start_time,
        end_time=data.end_time,
    )
    db.add(shift)
    db.commit()
    db.refresh(shift)
    return shift


@router.delete("/shifts/{shift_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_shift(
    shift_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    shift = db.query(Shift).filter(
        Shift.id == shift_id,
        Shift.organization_id == actor.organization_id,
    ).first()
    if shift is None:
        raise HTTPException(status_code=404, detail="Shift not found.")
    db.delete(shift)
    db.commit()
    return None
