"""SQLAlchemy model for uploaded financial documents."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, Integer, String, func, text
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    employee_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True), ForeignKey("employees.id", ondelete="SET NULL"), index=True
    )
    uploaded_by: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True), ForeignKey("employees.id", ondelete="SET NULL")
    )
    name: Mapped[str] = mapped_column(String(220), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, server_default=text("'financial_report'"))
    scope: Mapped[str] = mapped_column(String(20), nullable=False, server_default=text("'company'"))
    period: Mapped[str | None] = mapped_column(String(40))
    file_size: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False, server_default=text("'application/pdf'"))
    status: Mapped[str] = mapped_column(String(30), nullable=False, server_default=text("'stored'"))
    storage_path: Mapped[str] = mapped_column(String(300), nullable=False)
    created_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), server_default=func.now())
