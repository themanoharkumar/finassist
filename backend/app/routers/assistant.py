"""DB-grounded AI financial assistant backed by persisted chat_messages.

Strictly derives identity, organization, and data visibility from the verified
JWT. Answers are grounded solely in live PostgreSQL records — never invented.
"""

from datetime import datetime, timezone
from decimal import Decimal
import json
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee
from app.models.announcement import Announcement
from app.models.attendance import Attendance
from app.models.chat_message import ChatMessage
from app.models.department import Department
from app.models.employee import Employee
from app.models.expense import Expense
from app.models.leave_request import LeaveRequest
from app.models.payroll import Payroll
from app.models.project import Project
from app.models.task import Task
from app.utils.helpers import month_date_range

router = APIRouter(prefix="/assistant", tags=["AI Assistant"])


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: str | None = Field(default=None, max_length=80)
    model: str = Field(default="FinAssist SQL Analyst", max_length=60)


class SourceItem(BaseModel):
    table: str
    scope: str
    records: int


class ChatMessageResponse(BaseModel):
    id: UUID
    conversation_id: str
    role: str
    model: str | None = None
    content: str
    sources: list[SourceItem] = []
    created_at: datetime | None = None


def _inr(value) -> str:
    return f"INR {Decimal(value or 0):,.2f}"


def _build_grounded_answer(db: Session, actor: Employee, prompt: str) -> tuple[str, list[dict]]:
    q = prompt.lower()
    today = datetime.now(timezone.utc).date()
    start, end = month_date_range(today.year, today.month)
    org_id = actor.organization_id
    sources: list[dict] = []
    sections: list[str] = []

    want_all = not any(
        k in q
        for k in (
            "payroll", "salary", "payslip", "pay", "expense", "spend", "cost",
            "employee", "staff", "team", "headcount", "department", "dept",
            "attendance", "check", "leave", "holiday", "task", "todo",
            "project", "budget", "notice", "announcement",
        )
    )

    # Payroll / Salary
    if want_all or any(k in q for k in ("payroll", "salary", "payslip", "pay")):
        pq = db.query(Payroll).join(Employee, Payroll.employee_id == Employee.id).filter(
            Employee.organization_id == org_id
        )
        scope_label = "organization"
        if actor.role == "employee":
            pq = pq.filter(Payroll.employee_id == actor.id)
            scope_label = "your account"
        elif actor.role == "manager":
            if actor.department_id is None:
                pq = pq.filter(Payroll.employee_id == actor.id)
                scope_label = "your account"
            else:
                pq = pq.filter(Employee.department_id == actor.department_id)
                scope_label = "your department"
        rows = pq.order_by(Payroll.pay_period_start.desc()).all()
        paid_sum = sum((Decimal(r.net_salary or 0) for r in rows if (r.payment_status or "").lower() == "paid"), Decimal("0"))
        pending_sum = sum((Decimal(r.net_salary or 0) for r in rows if (r.payment_status or "").lower() == "pending"), Decimal("0"))
        sources.append({"table": "payroll", "scope": scope_label, "records": len(rows)})
        if rows:
            latest = rows[0]
            sections.append(
                f"**Payroll ({scope_label})**\n"
                f"- Records available: {len(rows)}\n"
                f"- Total paid: {_inr(paid_sum)}\n"
                f"- Total pending: {_inr(pending_sum)}\n"
                f"- Latest period: {latest.pay_period_start} to {latest.pay_period_end} ({_inr(latest.net_salary)}, {latest.payment_status})"
            )
        else:
            sections.append(f"**Payroll ({scope_label})**\nNo payroll records exist yet in your authorized scope.")

    # Expenses
    if want_all or any(k in q for k in ("expense", "spend", "cost")):
        eq = db.query(Expense).filter(Expense.organization_id == org_id)
        scope_label = "organization"
        if actor.role in ("employee", "manager"):
            eq = eq.filter(Expense.recorded_by == actor.id)
            scope_label = "submitted by you"
        rows = eq.order_by(Expense.expense_date.desc()).all()
        month_sum = sum((Decimal(r.amount or 0) for r in rows if start <= r.expense_date < end), Decimal("0"))
        total_sum = sum((Decimal(r.amount or 0) for r in rows), Decimal("0"))
        sources.append({"table": "expenses", "scope": scope_label, "records": len(rows)})
        if rows:
            by_cat: dict[str, Decimal] = {}
            for r in rows:
                c = r.category or "Uncategorized"
                by_cat[c] = by_cat.get(c, Decimal("0")) + Decimal(r.amount or 0)
            top = sorted(by_cat.items(), key=lambda x: x[1], reverse=True)[:3]
            top_txt = "; ".join(f"{c}: {_inr(v)}" for c, v in top)
            sections.append(
                f"**Expenses ({scope_label})**\n"
                f"- Total recorded ({len(rows)} items): {_inr(total_sum)}\n"
                f"- Current month ({today.strftime('%B %Y')}): {_inr(month_sum)}\n"
                f"- Top categories: {top_txt}"
            )
        else:
            sections.append(f"**Expenses ({scope_label})**\nNo expenses have been recorded yet in your scope.")

    # Employees & Departments
    if actor.role != "employee" and (want_all or any(k in q for k in ("employee", "staff", "team", "headcount", "department", "dept"))):
        emp_q = db.query(Employee).filter(
            Employee.organization_id == org_id, Employee.employment_status == "active"
        )
        scope_label = "organization"
        if actor.role == "manager":
            scope_label = "your department"
            emp_count = 0 if actor.department_id is None else emp_q.filter(Employee.department_id == actor.department_id).count()
        else:
            emp_count = emp_q.count()
        dept_count = db.query(func.count(Department.id)).filter(Department.organization_id == org_id).scalar() or 0
        sources.append({"table": "employees", "scope": scope_label, "records": emp_count})
        sections.append(
            f"**Headcount ({scope_label})**\n"
            f"- Active employees: {emp_count}\n"
            f"- Departments configured: {dept_count}"
        )

    # Attendance & Leaves
    if want_all or any(k in q for k in ("attendance", "check", "leave", "holiday")):
        att_q = db.query(Attendance).join(Employee, Attendance.employee_id == Employee.id).filter(
            Employee.organization_id == org_id,
            Attendance.attendance_date >= start,
            Attendance.attendance_date < end,
        )
        lv_q = db.query(LeaveRequest).join(Employee, LeaveRequest.employee_id == Employee.id).filter(
            Employee.organization_id == org_id
        )
        if actor.role == "employee":
            att_q = att_q.filter(Attendance.employee_id == actor.id)
            lv_q = lv_q.filter(LeaveRequest.employee_id == actor.id)
            scope_label = "your account"
        elif actor.role == "manager":
            if actor.department_id is None:
                att_q = att_q.filter(Attendance.employee_id == actor.id)
                lv_q = lv_q.filter(LeaveRequest.employee_id == actor.id)
                scope_label = "your account"
            else:
                att_q = att_q.filter(Employee.department_id == actor.department_id)
                lv_q = lv_q.filter(Employee.department_id == actor.department_id)
                scope_label = "your department"
        else:
            scope_label = "organization"
        att_cnt = att_q.count()
        pending_lv = lv_q.filter(LeaveRequest.status == "pending").count()
        sources.append({"table": "attendance", "scope": scope_label, "records": att_cnt})
        sources.append({"table": "leave_requests", "scope": scope_label, "records": pending_lv})
        sections.append(
            f"**Attendance and leaves ({scope_label})**\n"
            f"- Attendance entries this month: {att_cnt}\n"
            f"- Pending leave requests: {pending_lv}"
        )

    # Tasks
    if want_all or any(k in q for k in ("task", "todo")):
        tq = db.query(Task).filter(Task.organization_id == org_id)
        if actor.role == "employee":
            tq = tq.filter((Task.assigned_to == actor.id) | (Task.created_by == actor.id))
            scope_label = "assigned to you"
        else:
            scope_label = "organization" if actor.role == "administrator" else "your scope"
        open_cnt = tq.filter(Task.status != "completed").count()
        done_cnt = tq.filter(Task.status == "completed").count()
        sources.append({"table": "tasks", "scope": scope_label, "records": open_cnt + done_cnt})
        sections.append(f"**Tasks ({scope_label})**\n- Open: {open_cnt}\n- Completed: {done_cnt}")

    # Projects
    if actor.role != "employee" and (want_all or any(k in q for k in ("project", "budget"))):
        proj_q = db.query(Project).filter(Project.organization_id == org_id)
        scope_label = "organization"
        if actor.role == "manager":
            if actor.department_id is None:
                proj_q = proj_q.filter(Project.manager_id == actor.id)
                scope_label = "managed by you"
            else:
                proj_q = proj_q.filter(
                    (Project.department_id == actor.department_id) | (Project.manager_id == actor.id)
                )
                scope_label = "your department"
        rows = proj_q.all()
        budget = sum((Decimal(p.budget or 0) for p in rows), Decimal("0"))
        spent = sum((Decimal(p.spent or 0) for p in rows), Decimal("0"))
        sources.append({"table": "projects", "scope": scope_label, "records": len(rows)})
        sections.append(
            f"**Projects ({scope_label})**\n- Total projects: {len(rows)}\n- Allocated budget: {_inr(budget)}\n- Spent: {_inr(spent)}"
        )

    # Announcements
    if any(k in q for k in ("notice", "announcement")):
        ann_rows = (
            db.query(Announcement)
            .filter(Announcement.organization_id == org_id)
            .order_by(Announcement.created_at.desc())
            .limit(3)
            .all()
        )
        sources.append({"table": "announcements", "scope": "organization", "records": len(ann_rows)})
        if ann_rows:
            lines = "\n".join(f"- {a.title} ({a.priority})" for a in ann_rows)
            sections.append(f"**Recent announcements**\n{lines}")
        else:
            sections.append("**Recent announcements**\nNo notices have been published yet.")

    if not sections:
        sections.append(
            "I answer strictly from live PostgreSQL records permitted for your role. "
            "Try asking about payroll, expenses, headcount, attendance, leaves, tasks, projects, or announcements."
        )

    header = f"Live summary for **{actor.full_name}** ({actor.role}) as of {today.isoformat()}:\n\n"
    return header + "\n\n".join(sections), sources


@router.get("/conversations")
def list_conversations(
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    rows = (
        db.query(ChatMessage)
        .filter(
            ChatMessage.organization_id == actor.organization_id,
            ChatMessage.user_id == actor.id,
        )
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    grouped: dict[str, dict] = {}
    for msg in rows:
        item = grouped.setdefault(
            msg.conversation_id,
            {"id": msg.conversation_id, "title": "Conversation", "updated_at": msg.created_at, "message_count": 0},
        )
        if msg.role == "user" and item["title"] == "Conversation":
            item["title"] = msg.content[:46]
        item["updated_at"] = msg.created_at
        item["message_count"] += 1
    return sorted(grouped.values(), key=lambda x: x["updated_at"] or datetime.min.replace(tzinfo=timezone.utc), reverse=True)


@router.get("/conversations/{conversation_id}", response_model=list[ChatMessageResponse])
def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    rows = (
        db.query(ChatMessage)
        .filter(
            ChatMessage.organization_id == actor.organization_id,
            ChatMessage.user_id == actor.id,
            ChatMessage.conversation_id == conversation_id,
        )
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    return [
        ChatMessageResponse(
            id=m.id,
            conversation_id=m.conversation_id,
            role=m.role,
            model=m.model,
            content=m.content,
            sources=json.loads(m.sources_json) if m.sources_json else [],
            created_at=m.created_at,
        )
        for m in rows
    ]


@router.post("/chat", response_model=ChatMessageResponse)
def chat(
    data: ChatRequest,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    conv_id = (data.conversation_id or "").strip() or str(uuid4())
    user_msg = ChatMessage(
        organization_id=actor.organization_id,
        user_id=actor.id,
        conversation_id=conv_id,
        role="user",
        model=data.model,
        content=data.message.strip(),
    )
    db.add(user_msg)

    answer_text, sources = _build_grounded_answer(db, actor, data.message)
    assistant_msg = ChatMessage(
        organization_id=actor.organization_id,
        user_id=actor.id,
        conversation_id=conv_id,
        role="assistant",
        model="FinAssist Live SQL",
        content=answer_text,
        sources_json=json.dumps(sources),
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)
    return ChatMessageResponse(
        id=assistant_msg.id,
        conversation_id=conv_id,
        role="assistant",
        model=assistant_msg.model,
        content=assistant_msg.content,
        sources=[SourceItem(**s) for s in sources],
        created_at=assistant_msg.created_at,
    )


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    deleted = (
        db.query(ChatMessage)
        .filter(
            ChatMessage.organization_id == actor.organization_id,
            ChatMessage.user_id == actor.id,
            ChatMessage.conversation_id == conversation_id,
        )
        .delete()
    )
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.commit()
    return None
