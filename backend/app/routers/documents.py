"""Validated PDF document upload, listing, download, and deletion routes."""

from datetime import datetime
import os
from pathlib import Path
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.config import BACKEND_ROOT
from app.database import get_db
from app.dependencies.auth import get_current_employee
from app.models.document import Document
from app.models.employee import Employee

router = APIRouter(prefix="/documents", tags=["Documents"])

UPLOAD_ROOT = (
    Path("/tmp/finassist_uploads").resolve()
    if os.environ.get("VERCEL")
    else (BACKEND_ROOT / "uploads").resolve()
)
MAX_PDF_BYTES = 10 * 1024 * 1024  # 10 MB


class DocumentResponse(BaseModel):
    id: UUID
    organization_id: UUID
    employee_id: UUID | None = None
    uploaded_by: UUID | None = None
    uploader_name: str | None = None
    name: str
    category: str
    scope: str
    period: str | None = None
    file_size: int
    mime_type: str
    status: str
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


def _safe_file_path(rel_key: str) -> Path:
    resolved = (UPLOAD_ROOT / rel_key).resolve()
    try:
        resolved.relative_to(UPLOAD_ROOT)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid storage path.") from None
    return resolved


def _scoped_query(db: Session, actor: Employee):
    query = db.query(Document).filter(Document.organization_id == actor.organization_id)
    if actor.role == "employee":
        return query.filter((Document.employee_id == actor.id) | (Document.scope == "company"))
    if actor.role == "manager":
        return query.filter((Document.scope == "company") | (Document.uploaded_by == actor.id) | (Document.employee_id == actor.id))
    return query


@router.get("/", response_model=list[DocumentResponse])
def list_documents(
    scope: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    query = _scoped_query(db, actor)
    if scope:
        query = query.filter(Document.scope == scope.strip().lower())
    docs = query.order_by(Document.created_at.desc()).limit(limit).all()
    ids = {d.uploaded_by for d in docs if d.uploaded_by}
    names = dict(db.query(Employee.id, Employee.full_name).filter(Employee.id.in_(ids)).all()) if ids else {}
    return [
        DocumentResponse(
            id=d.id,
            organization_id=d.organization_id,
            employee_id=d.employee_id,
            uploaded_by=d.uploaded_by,
            uploader_name=names.get(d.uploaded_by),
            name=d.name,
            category=d.category,
            scope=d.scope,
            period=d.period,
            file_size=d.file_size,
            mime_type=d.mime_type,
            status=d.status,
            created_at=d.created_at,
        )
        for d in docs
    ]


@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    category: str = Form(default="financial_report"),
    scope: str = Form(default="employee"),
    period: str | None = Form(default=None),
    employee_id: UUID | None = Form(default=None),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    filename = Path(file.filename or "document.pdf").name[:220]
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=422, detail="Only PDF files are accepted.")

    content = await file.read(MAX_PDF_BYTES + 1)
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="PDF exceeds the 10 MB limit.")
    if not content.startswith(b"%PDF-"):
        raise HTTPException(status_code=422, detail="Uploaded file is not a valid PDF document.")

    clean_scope = scope.strip().lower()
    if actor.role == "employee":
        clean_scope = "employee"
        target_emp_id = actor.id
    else:
        if clean_scope not in {"company", "employee"}:
            raise HTTPException(status_code=422, detail="Scope must be 'company' or 'employee'.")
        if clean_scope == "employee":
            target_emp_id = employee_id or actor.id
            exists = db.query(Employee.id).filter(
                Employee.id == target_emp_id,
                Employee.organization_id == actor.organization_id,
            ).first()
            if exists is None:
                raise HTTPException(status_code=422, detail="Employee is outside your organization.")
        else:
            target_emp_id = None

    rel_key = f"{actor.organization_id}/{uuid4().hex}.pdf"
    dest = _safe_file_path(rel_key)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(content)

    doc = Document(
        organization_id=actor.organization_id,
        employee_id=target_emp_id,
        uploaded_by=actor.id,
        name=filename,
        category=category.strip()[:80] or "financial_report",
        scope=clean_scope,
        period=(period or "").strip()[:40] or None,
        file_size=len(content),
        mime_type="application/pdf",
        status="stored",
        storage_path=rel_key,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return DocumentResponse(
        id=doc.id,
        organization_id=doc.organization_id,
        employee_id=doc.employee_id,
        uploaded_by=doc.uploaded_by,
        uploader_name=actor.full_name,
        name=doc.name,
        category=doc.category,
        scope=doc.scope,
        period=doc.period,
        file_size=doc.file_size,
        mime_type=doc.mime_type,
        status=doc.status,
        created_at=doc.created_at,
    )


@router.get("/{document_id}/download")
def download_document(
    document_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    doc = _scoped_query(db, actor).filter(Document.id == document_id).first()
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    path = _safe_file_path(doc.storage_path)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Stored file is no longer available on disk.")
    return FileResponse(path=str(path), media_type="application/pdf", filename=Path(doc.name).name)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    doc = _scoped_query(db, actor).filter(Document.id == document_id).first()
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    if actor.role != "administrator" and doc.uploaded_by != actor.id:
        raise HTTPException(status_code=403, detail="Only the uploader or an administrator can delete this document.")
    path = _safe_file_path(doc.storage_path)
    db.delete(doc)
    db.commit()
    if path.is_file():
        path.unlink(missing_ok=True)
    return None
