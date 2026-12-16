"""Company announcements and notices routes."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.announcement import Announcement
from app.models.employee import Employee

router = APIRouter(prefix="/announcements", tags=["Announcements"])

NoticePriority = Literal["normal", "high", "urgent"]


class AnnouncementCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=3, max_length=3000)
    category: str = Field(default="general", max_length=80)
    priority: NoticePriority = "normal"
    audience: str = Field(default="all", max_length=60)
    expires_at: date | None = None


class AnnouncementResponse(BaseModel):
    id: UUID
    organization_id: UUID
    published_by: UUID | None = None
    author_name: str | None = None
    title: str
    description: str
    category: str | None = None
    priority: str
    audience: str
    expires_at: date | None = None
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


@router.get("/", response_model=list[AnnouncementResponse])
def list_announcements(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    rows = (
        db.query(Announcement, Employee.full_name)
        .outerjoin(Employee, Announcement.published_by == Employee.id)
        .filter(Announcement.organization_id == actor.organization_id)
        .order_by(Announcement.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        AnnouncementResponse(
            id=a.id,
            organization_id=a.organization_id,
            published_by=a.published_by,
            author_name=author,
            title=a.title,
            description=a.description,
            category=a.category,
            priority=a.priority,
            audience=a.audience,
            expires_at=a.expires_at,
            created_at=a.created_at,
        )
        for a, author in rows
    ]


@router.post("/", response_model=AnnouncementResponse, status_code=status.HTTP_201_CREATED)
def create_announcement(
    data: AnnouncementCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    item = Announcement(
        organization_id=actor.organization_id,
        published_by=actor.id,
        title=data.title.strip(),
        description=data.description.strip(),
        category=data.category.strip(),
        priority=data.priority,
        audience=data.audience.strip(),
        expires_at=data.expires_at,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return AnnouncementResponse(
        id=item.id,
        organization_id=item.organization_id,
        published_by=item.published_by,
        author_name=actor.full_name,
        title=item.title,
        description=item.description,
        category=item.category,
        priority=item.priority,
        audience=item.audience,
        expires_at=item.expires_at,
        created_at=item.created_at,
    )


@router.delete("/{announcement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_announcement(
    announcement_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    item = db.query(Announcement).filter(
        Announcement.id == announcement_id,
        Announcement.organization_id == actor.organization_id,
    ).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    if actor.role == "manager" and item.published_by != actor.id:
        raise HTTPException(status_code=403, detail="Only the publisher or an administrator can delete this notice.")
    db.delete(item)
    db.commit()
    return None
