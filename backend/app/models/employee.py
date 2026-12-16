"""SQLAlchemy mapping for the existing Supabase ``employees`` table."""

from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from sqlalchemy import Date, DateTime, ForeignKey, Numeric, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Employee(Base):
    """Employee record mapped to the columns currently present in Supabase."""

    __tablename__ = "employees"
    __table_args__ = (
        UniqueConstraint("auth_user_id", name="employees_auth_user_id_key"),
        UniqueConstraint("organization_id", "email", name="employees_organization_id_email_key"),
        UniqueConstraint("organization_id", "employee_code",
                         name="employees_organization_id_employee_code_key"),
    )

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True), primary_key=True,
        server_default=text("gen_random_uuid()")
    )
    organization_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False
    )
    auth_user_id: Mapped[UUID | None] = mapped_column(PostgreSQLUUID(as_uuid=True))
    department_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("departments.id", ondelete="SET NULL")
    )
    shift_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("shifts.id", ondelete="SET NULL")
    )
    manager_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True), ForeignKey("employees.id", ondelete="SET NULL")
    )

    employee_code: Mapped[str] = mapped_column(String(50), nullable=False)

    full_name: Mapped[str] = mapped_column(String(150), nullable=False)

    email: Mapped[str] = mapped_column(String(150), nullable=False)

    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20))
    designation: Mapped[str | None] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'employee'")
    )
    joining_date: Mapped[date | None] = mapped_column(Date)
    employment_status: Mapped[str | None] = mapped_column(
        String(20), server_default=text("'active'")
    )
    salary: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    created_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), server_default=text("now()")
    )

    # Compatibility properties for existing Python code that uses first/last name.
    # The database stores a single ``full_name`` column.
    @property
    def first_name(self) -> str:
        return self.full_name.split(maxsplit=1)[0] if self.full_name else ""

    @first_name.setter
    def first_name(self, value: str) -> None:
        remainder = self.full_name.split(maxsplit=1)[1] if self.full_name and " " in self.full_name else ""
        self.full_name = f"{value} {remainder}".strip()

    @property
    def last_name(self) -> str:
        parts = self.full_name.split(maxsplit=1) if self.full_name else []
        return parts[1] if len(parts) > 1 else ""

    @last_name.setter
    def last_name(self, value: str) -> None:
        first = self.full_name.split(maxsplit=1)[0] if self.full_name else ""
        self.full_name = f"{first} {value}".strip()

    @property
    def is_active(self) -> bool:
        return self.employment_status == "active"

    @is_active.setter
    def is_active(self, value: bool) -> None:
        self.employment_status = "active" if value else "inactive"

    organization = relationship("Organization", back_populates="employees")
    department = relationship("Department", back_populates="employees")
    shift = relationship("Shift", back_populates="employees")
    attendance_records = relationship("Attendance", back_populates="employee")
    payroll_records = relationship("Payroll", back_populates="employee")
    leave_requests = relationship(
        "LeaveRequest", back_populates="employee",
        foreign_keys="LeaveRequest.employee_id"
    )
