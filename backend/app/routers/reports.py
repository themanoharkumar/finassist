"""Computed financial & operations reports and CSV export."""

import csv
from datetime import datetime, timezone
from decimal import Decimal
import io

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import require_roles
from app.models.department import Department
from app.models.employee import Employee
from app.models.expense import Expense
from app.models.leave_request import LeaveRequest
from app.models.payroll import Payroll
from app.models.project import Project
from app.models.task import Task
from app.utils.helpers import year_date_range

router = APIRouter(prefix="/reports", tags=["Reports"])


def _safe_csv_cell(value) -> str:
    """Mitigate CSV formula injection in spreadsheet tools."""
    s = "" if value is None else str(value)
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{s}"
    return s


@router.get("/summary")
def report_summary(
    year: int | None = Query(default=None, ge=2000, le=2100),
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    year = year or datetime.now(timezone.utc).year
    start, end = year_date_range(year)
    org_id = actor.organization_id

    exp_query = db.query(Expense.category, func.coalesce(func.sum(Expense.amount), 0)).filter(
        Expense.organization_id == org_id,
        Expense.expense_date >= start,
        Expense.expense_date < end,
    )
    if actor.role == "manager":
        exp_query = exp_query.filter(Expense.recorded_by == actor.id)
    exp_by_cat = [
        {"category": cat or "Uncategorized", "total": float(Decimal(total))}
        for cat, total in exp_query.group_by(Expense.category).all()
    ]
    total_expenses = round(sum(item["total"] for item in exp_by_cat), 2)

    pay_query = (
        db.query(Payroll.payment_status, func.coalesce(func.sum(Payroll.net_salary), 0))
        .join(Employee, Payroll.employee_id == Employee.id)
        .filter(
            Employee.organization_id == org_id,
            Payroll.pay_period_start >= start,
            Payroll.pay_period_start < end,
        )
    )
    if actor.role == "manager":
        if actor.department_id is None:
            pay_rows = []
        else:
            pay_rows = pay_query.filter(Employee.department_id == actor.department_id).group_by(Payroll.payment_status).all()
    else:
        pay_rows = pay_query.group_by(Payroll.payment_status).all()

    payroll_totals = {"paid": 0.0, "pending": 0.0, "cancelled": 0.0}
    for st, amt in pay_rows:
        key = (st or "pending").strip().lower()
        if key in payroll_totals:
            payroll_totals[key] += float(Decimal(amt))

    projects_q = db.query(
        func.count(Project.id),
        func.coalesce(func.sum(Project.budget), 0),
        func.coalesce(func.sum(Project.spent), 0),
    ).filter(Project.organization_id == org_id)
    if actor.role == "manager":
        projects_q = projects_q.filter(Project.manager_id == actor.id)
    proj_count, proj_budget, proj_spent = projects_q.one()

    dept_headcount = []
    if actor.role == "administrator":
        rows = (
            db.query(Department.name, func.count(Employee.id))
            .outerjoin(Employee, (Employee.department_id == Department.id) & (Employee.employment_status == "active"))
            .filter(Department.organization_id == org_id)
            .group_by(Department.id, Department.name)
            .order_by(Department.name)
            .all()
        )
        dept_headcount = [{"department": n, "active_employees": int(c)} for n, c in rows]

    open_tasks_q = db.query(func.count(Task.id)).filter(
        Task.organization_id == org_id,
        Task.status != "completed",
    )
    if actor.role == "manager":
        if actor.department_id is None:
            open_tasks_q = open_tasks_q.filter((Task.assigned_to == actor.id) | (Task.created_by == actor.id))
        else:
            open_tasks_q = open_tasks_q.filter(
                (Task.department_id == actor.department_id) | (Task.assigned_to == actor.id) | (Task.created_by == actor.id)
            )
    open_tasks = open_tasks_q.scalar() or 0

    pending_leaves_q = (
        db.query(func.count(LeaveRequest.id))
        .join(Employee, LeaveRequest.employee_id == Employee.id)
        .filter(Employee.organization_id == org_id, LeaveRequest.status == "pending")
    )
    if actor.role == "manager":
        if actor.department_id is None:
            pending_leaves_q = pending_leaves_q.filter(LeaveRequest.employee_id == actor.id)
        else:
            pending_leaves_q = pending_leaves_q.filter(
                (Employee.department_id == actor.department_id) | (LeaveRequest.employee_id == actor.id)
            )
    pending_leaves = pending_leaves_q.scalar() or 0

    return {
        "year": year,
        "total_expenses": total_expenses,
        "expenses_by_category": sorted(exp_by_cat, key=lambda x: x["total"], reverse=True),
        "payroll_by_status": payroll_totals,
        "total_active_payroll": round(payroll_totals["paid"] + payroll_totals["pending"], 2),
        "project_count": int(proj_count or 0),
        "project_budget_total": float(Decimal(proj_budget)),
        "project_spent_total": float(Decimal(proj_spent)),
        "departments": dept_headcount,
        "open_tasks": int(open_tasks),
        "pending_leaves": int(pending_leaves),
    }


@router.get("/export/csv")
def export_expenses_csv(
    year: int | None = Query(default=None, ge=2000, le=2100),
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    year = year or datetime.now(timezone.utc).year
    start, end = year_date_range(year)
    query = db.query(Expense).filter(
        Expense.organization_id == actor.organization_id,
        Expense.expense_date >= start,
        Expense.expense_date < end,
    )
    if actor.role == "manager":
        query = query.filter(Expense.recorded_by == actor.id)
    rows = query.order_by(Expense.expense_date.desc()).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Date", "Title", "Category", "Amount (INR)", "Description"])
    for e in rows:
        writer.writerow([
            _safe_csv_cell(e.expense_date.isoformat()),
            _safe_csv_cell(e.title),
            _safe_csv_cell(e.category or ""),
            _safe_csv_cell(e.amount),
            _safe_csv_cell(e.description or ""),
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="expenses-{year}.csv"'},
    )
