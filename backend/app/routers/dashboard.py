"""Role-specific dashboard summaries calculated from database records."""

from datetime import date, datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import require_roles
from app.models.department import Department
from app.models.employee import Employee
from app.models.expense import Expense
from app.models.payroll import Payroll
from app.utils.helpers import month_date_range

router = APIRouter(prefix="/dashboard", tags=["Dashboards"])


class DepartmentHeadcount(BaseModel):
    department: str
    count: int


class PayrollStatusBreakdown(BaseModel):
    paid: Decimal
    pending: Decimal
    cancelled: Decimal


class AdminDashboardResponse(BaseModel):
    month: int
    year: int
    total_employees: int
    total_departments: int
    monthly_payroll: Decimal
    payroll_by_status: PayrollStatusBreakdown
    monthly_expenses: Decimal
    employees_by_department: list[DepartmentHeadcount]


class ManagerDepartmentRef(BaseModel):
    id: str
    name: str


class ManagerDashboardResponse(BaseModel):
    department: ManagerDepartmentRef | None = None
    employee_count: int
    month: int
    year: int
    monthly_payroll: Decimal
    payroll_by_status: PayrollStatusBreakdown
    monthly_expenses: Decimal


class EmployeeSummaryRef(BaseModel):
    id: str
    employee_code: str
    full_name: str
    email: str
    designation: str | None = None
    department: str | None = None
    joining_date: date | None = None
    employment_status: str | None = None


class RecentPayrollItem(BaseModel):
    id: str
    pay_period_start: date
    pay_period_end: date
    net_salary: Decimal
    payment_status: str | None = None
    payment_date: date | None = None


class EmployeeDashboardResponse(BaseModel):
    employee: EmployeeSummaryRef
    recent_payroll: list[RecentPayrollItem]


def _payroll_breakdown(db: Session, org_id, start: date, end: date, department_id=None) -> PayrollStatusBreakdown:
    query = (
        db.query(Payroll.payment_status, func.coalesce(func.sum(Payroll.net_salary), 0))
        .join(Employee, Payroll.employee_id == Employee.id)
        .filter(
            Employee.organization_id == org_id,
            Payroll.pay_period_start >= start,
            Payroll.pay_period_start < end,
        )
    )
    if department_id is not None:
        query = query.filter(Employee.department_id == department_id)
    totals = {"paid": Decimal("0"), "pending": Decimal("0"), "cancelled": Decimal("0")}
    for status_name, amount in query.group_by(Payroll.payment_status).all():
        key = (status_name or "pending").strip().lower()
        if key in totals:
            totals[key] += Decimal(amount)
    return PayrollStatusBreakdown(**totals)


@router.get("/admin", response_model=AdminDashboardResponse)
def admin_dashboard(
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    today = datetime.now(timezone.utc).date()
    start, end = month_date_range(today.year, today.month)
    employees = (
        db.query(func.count(Employee.id))
        .filter(
            Employee.organization_id == actor.organization_id,
            Employee.employment_status == "active",
        )
        .scalar()
        or 0
    )
    departments = (
        db.query(func.count(Department.id))
        .filter(Department.organization_id == actor.organization_id)
        .scalar()
        or 0
    )
    breakdown = _payroll_breakdown(db, actor.organization_id, start, end)
    expense_total = Decimal(
        db.query(func.coalesce(func.sum(Expense.amount), 0))
        .filter(
            Expense.organization_id == actor.organization_id,
            Expense.expense_date >= start,
            Expense.expense_date < end,
        )
        .scalar()
    )
    by_department = (
        db.query(Department.name, func.count(Employee.id))
        .outerjoin(
            Employee,
            (Employee.department_id == Department.id) & (Employee.employment_status == "active"),
        )
        .filter(Department.organization_id == actor.organization_id)
        .group_by(Department.id, Department.name)
        .all()
    )
    return AdminDashboardResponse(
        month=today.month,
        year=today.year,
        total_employees=employees,
        total_departments=departments,
        # Active liability excludes cancelled payroll runs (BUG-013).
        monthly_payroll=breakdown.paid + breakdown.pending,
        payroll_by_status=breakdown,
        monthly_expenses=expense_total,
        employees_by_department=[
            DepartmentHeadcount(department=name, count=count) for name, count in by_department
        ],
    )


@router.get("/manager", response_model=ManagerDashboardResponse)
def manager_dashboard(
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("manager")),
):
    today = datetime.now(timezone.utc).date()
    start, end = month_date_range(today.year, today.month)
    department = actor.department

    expenses = Decimal(
        db.query(func.coalesce(func.sum(Expense.amount), 0))
        .filter(
            Expense.organization_id == actor.organization_id,
            Expense.recorded_by == actor.id,
            Expense.expense_date >= start,
            Expense.expense_date < end,
        )
        .scalar()
    )

    # Guard against NULL department_id compiling to IS NULL (SEC-002).
    if actor.department_id is None:
        return ManagerDashboardResponse(
            department=None,
            employee_count=0,
            month=today.month,
            year=today.year,
            monthly_payroll=Decimal("0"),
            payroll_by_status=PayrollStatusBreakdown(
                paid=Decimal("0"), pending=Decimal("0"), cancelled=Decimal("0")
            ),
            monthly_expenses=expenses,
        )

    count = (
        db.query(func.count(Employee.id))
        .filter(
            Employee.organization_id == actor.organization_id,
            Employee.department_id == actor.department_id,
            Employee.employment_status == "active",
        )
        .scalar()
        or 0
    )
    breakdown = _payroll_breakdown(db, actor.organization_id, start, end, actor.department_id)
    return ManagerDashboardResponse(
        department=(
            ManagerDepartmentRef(id=str(department.id), name=department.name) if department else None
        ),
        employee_count=count,
        month=today.month,
        year=today.year,
        monthly_payroll=breakdown.paid + breakdown.pending,
        payroll_by_status=breakdown,
        monthly_expenses=expenses,
    )


@router.get("/employee", response_model=EmployeeDashboardResponse)
def employee_dashboard(
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("employee")),
):
    payroll = (
        db.query(Payroll)
        .filter(Payroll.employee_id == actor.id)
        .order_by(Payroll.pay_period_start.desc())
        .limit(6)
        .all()
    )
    return EmployeeDashboardResponse(
        employee=EmployeeSummaryRef(
            id=str(actor.id),
            employee_code=actor.employee_code,
            full_name=actor.full_name,
            email=actor.email,
            designation=actor.designation,
            department=actor.department.name if actor.department else None,
            joining_date=actor.joining_date,
            employment_status=actor.employment_status,
        ),
        recent_payroll=[
            RecentPayrollItem(
                id=str(item.id),
                pay_period_start=item.pay_period_start,
                pay_period_end=item.pay_period_end,
                net_salary=Decimal(item.net_salary),
                payment_status=item.payment_status,
                payment_date=item.payment_date,
            )
            for item in payroll
        ],
    )
