"""Idempotent test data seeder for FinAssist ERP (local/testing only).

Creates synthetic departments, shifts, 2 manager accounts, 6 employee accounts,
and realistic dummy records across every module without modifying existing real
user accounts.

Usage (from backend/):
    python scripts/seed_test_data.py
    python scripts/seed_test_data.py --cleanup
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
import os
from pathlib import Path
import sys
from uuid import uuid4

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.security import hash_password
from app.database import SessionLocal
from app.models import (
    Announcement,
    Attendance,
    Department,
    Document,
    Employee,
    EmployeeQuery,
    Expense,
    LeaveRequest,
    Organization,
    Payroll,
    Project,
    Shift,
    Task,
)

TEST_PASSWORD = os.environ.get("SEED_TEST_PASSWORD", "").strip()
TEST_DOMAIN = "@test.yourcompany.com"
UPLOAD_ROOT = (BACKEND_ROOT / "uploads").resolve()

SEED_TASK_TITLES = [
    "Finalize December TDS worksheet",
    "Run November attendance lock check",
    "Approve Q4 departmental variance memo",
    "Enable automated DB backup check",
    "Audit responsive breakpoints on reports",
    "Rotate staging API credentials",
    "Renew Bengaluru office broadband contract",
    "Update travel reimbursement policy PDF",
    "Archive October vendor invoices",
    "Load-test CSV report export",
]

SEED_ANNOUNCEMENT_TITLES = [
    "December Payroll Cut-Off Notice",
    "Tax Proof Submission Window",
    "Year-End Town Hall",
    "Updated Travel Per-Diem Policy",
]

SEED_EXPENSE_TITLES = [
    "Cloud Infrastructure - Oct",
    "Cloud Infrastructure - Nov",
    "Annual Audit Retainer",
]


def _minimal_pdf(title: str, lines: list[str]) -> bytes:
    """Build a valid single-page PDF 1.4 document with readable text."""
    def _esc(s: str) -> str:
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    text_cmds = ["BT", "/F1 16 Tf", "50 750 Td", f"({_esc(title)}) Tj", "/F1 11 Tf", "0 -28 Td"]
    for line in lines:
        text_cmds.append(f"({_esc(line)}) Tj")
        text_cmds.append("0 -18 Td")
    text_cmds.append("ET")
    stream = "\n".join(text_cmds).encode("latin-1", errors="replace")

    objs = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
        f"4 0 obj << /Length {len(stream)} >> stream\n".encode("ascii") + stream + b"\nendstream endobj\n",
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objs:
        offsets.append(len(out))
        out.extend(obj)
    xref_pos = len(out)
    out.extend(f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    out.extend(
        f"trailer << /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return bytes(out)


def _last_n_weekdays(n: int, end_before: date) -> list[date]:
    days: list[date] = []
    cur = end_before - timedelta(days=1)
    while len(days) < n:
        if cur.weekday() < 5:
            days.append(cur)
        cur -= timedelta(days=1)
    return list(reversed(days))


def _get_or_create_dept(db, org_id, name: str, description: str) -> Department:
    dept = db.query(Department).filter(
        Department.organization_id == org_id,
        Department.name == name,
    ).first()
    if dept is None:
        dept = Department(organization_id=org_id, name=name, description=description)
        db.add(dept)
        db.flush()
    return dept


def _get_or_create_shift(db, org_id, shift_name: str, start: time, end: time) -> Shift:
    shift = db.query(Shift).filter(
        Shift.organization_id == org_id,
        Shift.shift_name == shift_name,
    ).first()
    if shift is None:
        shift = Shift(organization_id=org_id, shift_name=shift_name, start_time=start, end_time=end)
        db.add(shift)
        db.flush()
    return shift


def _get_or_create_emp(db, org_id, spec: dict, pw_hash: str) -> tuple[Employee, bool]:
    emp = db.query(Employee).filter(
        Employee.organization_id == org_id,
        Employee.email == spec["email"],
    ).first()
    if emp is not None:
        return emp, False
    emp = Employee(
        organization_id=org_id,
        department_id=spec.get("department_id"),
        shift_id=spec.get("shift_id"),
        manager_id=spec.get("manager_id"),
        employee_code=spec["employee_code"],
        full_name=spec["full_name"],
        email=spec["email"],
        password_hash=pw_hash,
        phone=spec["phone"],
        designation=spec["designation"],
        role=spec["role"],
        joining_date=spec["joining_date"],
        employment_status="active",
        salary=spec["salary"],
    )
    db.add(emp)
    db.flush()
    return emp, True


def cleanup(db, org_id) -> None:
    test_emps = (
        db.query(Employee)
        .filter(Employee.organization_id == org_id, Employee.email.like(f"%{TEST_DOMAIN}"))
        .all()
    )
    test_ids = [e.id for e in test_emps]

    docs = db.query(Document).filter(
        Document.organization_id == org_id,
        Document.name.like("sample-%"),
    ).all()
    files_to_unlink = []
    for doc in docs:
        target = (UPLOAD_ROOT / doc.storage_path).resolve()
        try:
            target.relative_to(UPLOAD_ROOT)
            files_to_unlink.append(target)
        except ValueError:
            pass
        db.delete(doc)

    db.query(Task).filter(Task.organization_id == org_id, Task.title.in_(SEED_TASK_TITLES)).delete(synchronize_session=False)
    db.query(Announcement).filter(Announcement.organization_id == org_id, Announcement.title.in_(SEED_ANNOUNCEMENT_TITLES)).delete(synchronize_session=False)
    db.query(Project).filter(Project.organization_id == org_id, Project.code.like("TST-%")).delete(synchronize_session=False)
    db.query(Expense).filter(Expense.organization_id == org_id, Expense.title.in_(SEED_EXPENSE_TITLES)).delete(synchronize_session=False)

    if test_ids:
        db.query(Attendance).filter(Attendance.employee_id.in_(test_ids)).delete(synchronize_session=False)
        db.query(Payroll).filter(Payroll.employee_id.in_(test_ids)).delete(synchronize_session=False)
        db.query(LeaveRequest).filter(LeaveRequest.employee_id.in_(test_ids)).delete(synchronize_session=False)
        db.query(EmployeeQuery).filter(EmployeeQuery.employee_id.in_(test_ids)).delete(synchronize_session=False)
        db.query(Expense).filter(Expense.organization_id == org_id, Expense.recorded_by.in_(test_ids)).delete(synchronize_session=False)
        db.query(Employee).filter(Employee.organization_id == org_id, Employee.id.in_(test_ids)).delete(synchronize_session=False)
    db.commit()
    for target in files_to_unlink:
        if target.is_file():
            target.unlink(missing_ok=True)
    print(f"Cleanup removed {len(test_emps)} synthetic {TEST_DOMAIN} account(s), {len(docs)} sample PDF(s), and linked test rows.")


def seed() -> None:
    db = SessionLocal()
    try:
        org = db.query(Organization).order_by(Organization.created_at).first()
        if org is None:
            raise RuntimeError("No organization found in database.")

        if "--cleanup" in sys.argv:
            cleanup(db, org.id)
            return

        if len(TEST_PASSWORD) < 8:
            raise RuntimeError("Set SEED_TEST_PASSWORD (min 8 chars) before running seed_test_data.py.")

        admin = (
            db.query(Employee)
            .filter(Employee.organization_id == org.id, Employee.role == "administrator")
            .order_by(Employee.created_at)
            .first()
        )
        admin_id = admin.id if admin else None
        today = datetime.now(timezone.utc).date()
        pw_hash = hash_password(TEST_PASSWORD)

        # 1. Departments & Shifts
        dept_fin = _get_or_create_dept(db, org.id, "Finance & Accounting", "Payroll, statutory compliance, budgeting, and expense control.")
        dept_eng = _get_or_create_dept(db, org.id, "Engineering", "Platform development, security, and cloud infrastructure.")
        dept_ops = _get_or_create_dept(db, org.id, "Operations", "Workplace logistics, vendor management, and employee support.")

        shift_gen = _get_or_create_shift(db, org.id, "General Shift", time(9, 30), time(18, 30))
        shift_early = _get_or_create_shift(db, org.id, "Early Shift", time(8, 0), time(17, 0))

        # 2. Managers (2) & Employees (6)
        mgr_specs = [
            {
                "employee_code": "TEST-MGR01",
                "full_name": "Ananya Sharma",
                "email": f"manager.finance{TEST_DOMAIN}",
                "phone": "9000010101",
                "designation": "Finance Manager",
                "role": "manager",
                "department_id": dept_fin.id,
                "shift_id": shift_gen.id,
                "joining_date": date(2023, 4, 10),
                "salary": Decimal("125000.00"),
            },
            {
                "employee_code": "TEST-MGR02",
                "full_name": "Rohan Mehta",
                "email": f"manager.eng{TEST_DOMAIN}",
                "phone": "9000010102",
                "designation": "Engineering Manager",
                "role": "manager",
                "department_id": dept_eng.id,
                "shift_id": shift_gen.id,
                "joining_date": date(2022, 11, 1),
                "salary": Decimal("140000.00"),
            },
        ]
        created_accounts: list[tuple[str, str, str, str, bool]] = []
        mgr_fin, is_new = _get_or_create_emp(db, org.id, mgr_specs[0], pw_hash)
        created_accounts.append(("manager", "Finance & Accounting", mgr_fin.employee_code, mgr_fin.email, is_new))
        mgr_eng, is_new = _get_or_create_emp(db, org.id, mgr_specs[1], pw_hash)
        created_accounts.append(("manager", "Engineering", mgr_eng.employee_code, mgr_eng.email, is_new))

        emp_specs = [
            {
                "employee_code": "TEST-EMP01",
                "full_name": "Priya Nair",
                "email": f"priya.nair{TEST_DOMAIN}",
                "phone": "9000020101",
                "designation": "Senior Accountant",
                "role": "employee",
                "department_id": dept_fin.id,
                "manager_id": mgr_fin.id,
                "shift_id": shift_gen.id,
                "joining_date": date(2024, 1, 15),
                "salary": Decimal("72000.00"),
            },
            {
                "employee_code": "TEST-EMP02",
                "full_name": "Vikram Patel",
                "email": f"vikram.patel{TEST_DOMAIN}",
                "phone": "9000020102",
                "designation": "Payroll Analyst",
                "role": "employee",
                "department_id": dept_fin.id,
                "manager_id": mgr_fin.id,
                "shift_id": shift_early.id,
                "joining_date": date(2024, 6, 3),
                "salary": Decimal("58000.00"),
            },
            {
                "employee_code": "TEST-EMP03",
                "full_name": "Meera Iyer",
                "email": f"meera.iyer{TEST_DOMAIN}",
                "phone": "9000020103",
                "designation": "Backend Engineer",
                "role": "employee",
                "department_id": dept_eng.id,
                "manager_id": mgr_eng.id,
                "shift_id": shift_gen.id,
                "joining_date": date(2023, 9, 18),
                "salary": Decimal("92000.00"),
            },
            {
                "employee_code": "TEST-EMP04",
                "full_name": "Arjun Verma",
                "email": f"arjun.verma{TEST_DOMAIN}",
                "phone": "9000020104",
                "designation": "Frontend Engineer",
                "role": "employee",
                "department_id": dept_eng.id,
                "manager_id": mgr_eng.id,
                "shift_id": shift_gen.id,
                "joining_date": date(2024, 3, 11),
                "salary": Decimal("85000.00"),
            },
            {
                "employee_code": "TEST-EMP05",
                "full_name": "Kavya Reddy",
                "email": f"kavya.reddy{TEST_DOMAIN}",
                "phone": "9000020105",
                "designation": "Operations Specialist",
                "role": "employee",
                "department_id": dept_ops.id,
                "manager_id": None,
                "shift_id": shift_early.id,
                "joining_date": date(2024, 8, 5),
                "salary": Decimal("54000.00"),
            },
            {
                "employee_code": "TEST-EMP06",
                "full_name": "Siddharth Joshi",
                "email": f"siddharth.joshi{TEST_DOMAIN}",
                "phone": "9000020106",
                "designation": "Compliance Analyst",
                "role": "employee",
                "department_id": dept_ops.id,
                "manager_id": None,
                "shift_id": shift_gen.id,
                "joining_date": date(2025, 1, 6),
                "salary": Decimal("64000.00"),
            },
        ]
        test_people: list[Employee] = [mgr_fin, mgr_eng]
        dept_names = {dept_fin.id: "Finance & Accounting", dept_eng.id: "Engineering", dept_ops.id: "Operations"}
        for spec in emp_specs:
            e, is_new = _get_or_create_emp(db, org.id, spec, pw_hash)
            test_people.append(e)
            created_accounts.append(("employee", dept_names[e.department_id], e.employee_code, e.email, is_new))

        priya, vikram, meera, arjun, kavya, siddharth = test_people[2:]

        # 3. Payroll (3 months: Oct paid, Nov paid, Dec pending)
        periods = [
            (date(2026, 10, 1), date(2026, 10, 31), "paid", date(2026, 10, 30)),
            (date(2026, 11, 1), date(2026, 11, 30), "paid", date(2026, 11, 28)),
            (date(2026, 12, 1), date(2026, 12, 31), "pending", None),
        ]
        payroll_added = 0
        for p in test_people:
            base = Decimal(p.salary or Decimal("50000.00"))
            allowances = (base * Decimal("0.15")).quantize(Decimal("0.01"))
            deductions = (base * Decimal("0.12")).quantize(Decimal("0.01"))
            net = base + allowances - deductions
            for p_start, p_end, p_status, p_date in periods:
                exists = db.query(Payroll.id).filter(
                    Payroll.employee_id == p.id,
                    Payroll.pay_period_start == p_start,
                ).first()
                if exists is None:
                    db.add(Payroll(
                        employee_id=p.id,
                        pay_period_start=p_start,
                        pay_period_end=p_end,
                        basic_salary=base,
                        allowances=allowances,
                        deductions=deductions,
                        net_salary=net,
                        payment_status=p_status,
                        payment_date=p_date,
                    ))
                    payroll_added += 1

        # 4. Attendance (last 10 weekdays BEFORE today so live Check-In works today)
        weekdays = _last_n_weekdays(10, today)
        statuses = ["present", "present", "present", "late", "present", "present", "half_day", "present", "present", "leave"]
        att_added = 0
        for idx_p, p in enumerate(test_people):
            for idx_d, d in enumerate(weekdays):
                exists = db.query(Attendance.id).filter(
                    Attendance.employee_id == p.id,
                    Attendance.attendance_date == d,
                ).first()
                if exists is not None:
                    continue
                st = statuses[(idx_p + idx_d) % len(statuses)]
                if st in ("absent", "leave"):
                    ci, co = None, None
                elif st == "late":
                    ci, co = time(10, 12), time(18, 45)
                elif st == "half_day":
                    ci, co = time(9, 30), time(13, 45)
                else:
                    ci, co = time(9, 25 + (idx_p % 5)), time(18, 30 + (idx_d % 4) * 5)
                db.add(Attendance(
                    employee_id=p.id,
                    attendance_date=d,
                    check_in=ci,
                    check_out=co,
                    status=st,
                ))
                att_added += 1

        # 5. Leave requests (pending for review + approved/rejected + manager self-pending)
        leave_specs = [
            (priya.id, "casual", today + timedelta(days=5), today + timedelta(days=6), "Family wedding travel", "pending", None),
            (vikram.id, "sick", today - timedelta(days=4), today - timedelta(days=3), "Seasonal fever and rest", "approved", mgr_fin.id),
            (meera.id, "earned", today + timedelta(days=10), today + timedelta(days=14), "Year-end vacation in Kerala", "pending", None),
            (arjun.id, "casual", today - timedelta(days=12), today - timedelta(days=11), "Personal errand", "rejected", mgr_eng.id),
            (kavya.id, "emergency", today + timedelta(days=2), today + timedelta(days=2), "Urgent home maintenance", "pending", None),
            (siddharth.id, "earned", today - timedelta(days=20), today - timedelta(days=18), "Short break", "approved", admin_id),
            (mgr_fin.id, "casual", today + timedelta(days=8), today + timedelta(days=9), "Conference travel extension", "pending", None),
            (mgr_eng.id, "sick", today - timedelta(days=9), today - timedelta(days=9), "Dental recovery", "approved", admin_id),
        ]
        leave_added = 0
        for emp_id, l_type, s_date, e_date, reason, st, rev_by in leave_specs:
            exists = db.query(LeaveRequest.id).filter(
                LeaveRequest.employee_id == emp_id,
                LeaveRequest.start_date == s_date,
                LeaveRequest.leave_type == l_type,
            ).first()
            if exists is None:
                db.add(LeaveRequest(
                    employee_id=emp_id,
                    leave_type=l_type,
                    start_date=s_date,
                    end_date=e_date,
                    reason=reason,
                    status=st,
                    reviewed_by=rev_by,
                ))
                leave_added += 1

        # 6. Expenses (12 records spanning Oct-Dec 2026 across roles)
        expense_specs = [
            (admin_id or mgr_fin.id, "Cloud Infrastructure - Oct", "Cloud Hosting", Decimal("48500.00"), date(2026, 10, 14), "Monthly production hosting and backups"),
            (admin_id or mgr_fin.id, "Cloud Infrastructure - Nov", "Cloud Hosting", Decimal("51200.00"), date(2026, 11, 14), "Database compute scaling for Q4"),
            (admin_id or mgr_fin.id, "Annual Audit Retainer", "Compliance", Decimal("75000.00"), date(2026, 11, 5), "External statutory audit milestone 1"),
            (mgr_fin.id, "Accounting Software License", "Software", Decimal("18400.00"), date(2026, 10, 22), "Annual GST reconciliation suite"),
            (mgr_fin.id, "Client Workshop Travel", "Travel", Decimal("14250.00"), date(2026, 12, 3), "Flight and cab fare for Mumbai review"),
            (mgr_eng.id, "CI Build Runner Upgrade", "Software", Decimal("22900.00"), date(2026, 11, 19), "Faster deployment pipelines"),
            (priya.id, "Vendor Reconciliation Lunch", "Meals", Decimal("2450.00"), date(2026, 12, 2), "Working lunch with tax advisors"),
            (vikram.id, "Stationery & Payslip Envelopes", "Office Supplies", Decimal("1820.00"), date(2026, 11, 27), "Printer toner and filing supplies"),
            (meera.id, "Security Conference Pass", "Training", Decimal("12500.00"), date(2026, 10, 29), "OWASP workshop registration"),
            (arjun.id, "Ergonomic Monitor Stand", "Equipment", Decimal("4200.00"), date(2026, 12, 6), "Home-office setup reimbursement"),
            (kavya.id, "Courier & Dispatch Charges", "Logistics", Decimal("3150.00"), date(2026, 11, 21), "Signed vendor agreements courier"),
            (siddharth.id, "Compliance Handbook Printing", "Office Supplies", Decimal("1650.00"), date(2026, 12, 9), "Printed policy binders for onboarding"),
        ]
        exp_added = 0
        for rec_by, title, cat, amt, e_date, desc in expense_specs:
            exists = db.query(Expense.id).filter(
                Expense.organization_id == org.id,
                Expense.title == title,
                Expense.expense_date == e_date,
            ).first()
            if exists is None:
                db.add(Expense(
                    organization_id=org.id,
                    recorded_by=rec_by,
                    title=title,
                    category=cat,
                    amount=amt,
                    expense_date=e_date,
                    description=desc,
                ))
                exp_added += 1

        # 7. Tasks (10 tasks)
        task_specs = [
            (dept_fin.id, priya.id, mgr_fin.id, "Finalize December TDS worksheet", "Verify investment proofs and reconcile Form 16 projections.", "Payroll", "high", "in_progress", today + timedelta(days=4)),
            (dept_fin.id, vikram.id, mgr_fin.id, "Run November attendance lock check", "Cross-check half-days and approved leaves before payout.", "Attendance", "medium", "completed", today - timedelta(days=5)),
            (dept_fin.id, mgr_fin.id, admin_id or mgr_fin.id, "Approve Q4 departmental variance memo", "Review budget vs actual spend ahead of board sync.", "Finance", "urgent", "pending", today + timedelta(days=2)),
            (dept_eng.id, meera.id, mgr_eng.id, "Enable automated DB backup check", "Confirm daily snapshot restoration in staging.", "Infrastructure", "high", "in_progress", today + timedelta(days=6)),
            (dept_eng.id, arjun.id, mgr_eng.id, "Audit responsive breakpoints on reports", "Verify tables scroll cleanly on 375px screens.", "UI", "medium", "pending", today + timedelta(days=8)),
            (dept_eng.id, mgr_eng.id, admin_id or mgr_eng.id, "Rotate staging API credentials", "Complete quarterly secret hygiene cycle.", "Security", "high", "completed", today - timedelta(days=3)),
            (dept_ops.id, kavya.id, admin_id or mgr_fin.id, "Renew Bengaluru office broadband contract", "Compare SLA quotes before renewal date.", "Vendor", "medium", "in_progress", today + timedelta(days=11)),
            (dept_ops.id, siddharth.id, admin_id or mgr_fin.id, "Update travel reimbursement policy PDF", "Reflect revised per-diem limits for FY 2026-27.", "Compliance", "low", "pending", today + timedelta(days=14)),
            (dept_fin.id, priya.id, mgr_fin.id, "Archive October vendor invoices", "Tag paid GST invoices under the Q3 ledger folder.", "Finance", "low", "completed", today - timedelta(days=9)),
            (dept_eng.id, meera.id, mgr_eng.id, "Load-test CSV report export", "Benchmark export latency with 5,000 expense rows.", "Performance", "medium", "pending", today + timedelta(days=9)),
        ]
        tasks_added = 0
        for dept_id, a_to, c_by, title, desc, cat, prio, st, d_date in task_specs:
            exists = db.query(Task.id).filter(
                Task.organization_id == org.id,
                Task.title == title,
            ).first()
            if exists is None:
                db.add(Task(
                    organization_id=org.id,
                    department_id=dept_id,
                    assigned_to=a_to,
                    created_by=c_by,
                    title=title,
                    description=desc,
                    category=cat,
                    priority=prio,
                    status=st,
                    due_date=d_date,
                ))
                tasks_added += 1

        # 8. Projects (4 projects across Finance & Engineering)
        project_specs = [
            ("TST-FIN01", "FY26 Automated Payroll Rollout", "Migrate manual spreadsheet checks to audited payroll periods.", "Finance", "Internal", dept_fin.id, mgr_fin.id, Decimal("350000.00"), Decimal("214000.00"), 68, "high", "ongoing", date(2026, 9, 1), date(2027, 1, 31)),
            ("TST-FIN02", "Q4 Statutory Audit Prep", "Organize vouchers, tax filings, and bank reconciliations.", "Compliance", "External Auditor", dept_fin.id, mgr_fin.id, Decimal("180000.00"), Decimal("92000.00"), 45, "urgent", "delayed", date(2026, 10, 1), date(2026, 12, 28)),
            ("TST-ENG01", "Customer Portal Coral Redesign", "Ship warm-paper ledger UI across all role portals.", "Product", "Internal", dept_eng.id, mgr_eng.id, Decimal("420000.00"), Decimal("318000.00"), 84, "high", "ongoing", date(2026, 10, 15), date(2027, 1, 10)),
            ("TST-ENG02", "Security Hardening Phase 2", "Add automated CI gates, audit logs, and token rotation.", "Security", "Internal", dept_eng.id, mgr_eng.id, Decimal("200000.00"), Decimal("200000.00"), 100, "medium", "completed", date(2026, 8, 1), date(2026, 11, 15)),
        ]
        proj_added = 0
        for code, name, desc, cat, client, d_id, m_id, bud, sp, prog, prio, st, s_d, due in project_specs:
            exists = db.query(Project.id).filter(
                Project.organization_id == org.id,
                Project.code == code,
            ).first()
            if exists is None:
                db.add(Project(
                    organization_id=org.id,
                    department_id=d_id,
                    manager_id=m_id,
                    code=code,
                    name=name,
                    description=desc,
                    category=cat,
                    client_name=client,
                    budget=bud,
                    spent=sp,
                    progress=prog,
                    priority=prio,
                    status=st,
                    start_date=s_d,
                    due_date=due,
                ))
                proj_added += 1

        # 9. Announcements (4 company-wide notices)
        ann_specs = [
            ("December Payroll Cut-Off Notice", "Submit all pending expense claims and leave corrections before 24 December 2026 for timely salary processing.", "payroll", "urgent", "all", today + timedelta(days=14)),
            ("Tax Proof Submission Window", "Employees opting for the old tax regime should upload investment proofs via Documents by 15 January 2027.", "compliance", "high", "all", today + timedelta(days=30)),
            ("Year-End Town Hall", "Join the Q4 financial review and FY27 roadmap session on Friday at 4:00 PM IST.", "general", "normal", "all", today + timedelta(days=10)),
            ("Updated Travel Per-Diem Policy", "Revised hotel and meal caps for domestic client travel are available in the Documents section.", "policy", "normal", "all", today + timedelta(days=60)),
        ]
        ann_added = 0
        for title, desc, cat, prio, aud, exp_at in ann_specs:
            exists = db.query(Announcement.id).filter(
                Announcement.organization_id == org.id,
                Announcement.title == title,
            ).first()
            if exists is None:
                db.add(Announcement(
                    organization_id=org.id,
                    published_by=admin_id or mgr_fin.id,
                    title=title,
                    description=desc,
                    category=cat,
                    priority=prio,
                    audience=aud,
                    expires_at=exp_at,
                ))
                ann_added += 1

        # 10. Employee Queries (6 across open/in_review/resolved)
        query_specs = [
            (priya.id, "TDS calculation on November payslip", "payroll", "Could you confirm whether the revised HRA declaration was applied in November?", "normal", "resolved", mgr_fin.id, "Yes, the updated HRA rent receipts were applied; the deduction reflects the revised slab."),
            (vikram.id, "Reimbursement payout date for stationery", "expense", "When will the INR 1,820 stationery claim from 27 Nov be settled?", "low", "open", None, None),
            (meera.id, "December leave balance confirmation", "leave", "I applied for 5 days of earned leave starting in 10 days. Can you confirm remaining EL balance?", "normal", "open", None, None),
            (arjun.id, "Monitor stand claim eligibility", "expense", "Does the ergonomic stand count toward the annual WFH allowance?", "normal", "in_review", mgr_eng.id, "Reviewing the invoice against the FY26 equipment cap; update shortly."),
            (kavya.id, "Shift swap request for Friday", "attendance", "Can I work General Shift this Friday due to vendor delivery?", "high", "open", None, None),
            (siddharth.id, "Form 16 download schedule", "tax", "When will provisional tax computation PDFs be uploaded?", "normal", "resolved", admin_id or mgr_fin.id, "Provisional statements are published in Documents by the first week of January."),
        ]
        q_added = 0
        for emp_id, subj, cat, msg, prio, st, ans_by, rep in query_specs:
            exists = db.query(EmployeeQuery.id).filter(
                EmployeeQuery.organization_id == org.id,
                EmployeeQuery.employee_id == emp_id,
                EmployeeQuery.subject == subj,
            ).first()
            if exists is None:
                db.add(EmployeeQuery(
                    organization_id=org.id,
                    employee_id=emp_id,
                    answered_by=ans_by,
                    subject=subj,
                    category=cat,
                    message=msg,
                    priority=prio,
                    status=st,
                    reply=rep,
                    answered_at=datetime.now(timezone.utc) if rep else None,
                ))
                q_added += 1

        # 11. Documents (4 real downloadable %PDF-1.4 files)
        doc_specs = [
            (None, admin_id or mgr_fin.id, "sample-expense-policy-fy26.pdf", "policy", "company", "FY 2026-27", "Expense Reimbursement Policy FY 2026-27", [
                "Organization: Your Company (Synthetic Sample)",
                "Meal cap: INR 1,500 per client meeting with valid GST receipt.",
                "Travel approvals require manager sign-off prior to booking.",
                "All claims must be submitted by the 24th of each month.",
            ]),
            (None, admin_id or mgr_fin.id, "sample-q3-finance-summary.pdf", "financial_report", "company", "Q3 FY26", "Q3 Financial Summary (Sample)", [
                "Total synthetic test payroll tracked across 8 staff accounts.",
                "Departments: Finance & Accounting, Engineering, Operations.",
                "Prepared for local end-to-end portal testing only.",
            ]),
            (priya.id, mgr_fin.id, "sample-payslip-priya-nov-2026.pdf", "payslip", "employee", "Nov 2026", "Payslip - Priya Nair (Nov 2026)", [
                "Employee Code: TEST-EMP01",
                "Department: Finance & Accounting",
                "Basic Salary: INR 72,000.00 | Allowances: INR 10,800.00",
                "Deductions: INR 8,640.00 | Net Salary: INR 74,160.00",
                "Status: PAID (Synthetic test record)",
            ]),
            (meera.id, mgr_eng.id, "sample-payslip-meera-nov-2026.pdf", "payslip", "employee", "Nov 2026", "Payslip - Meera Iyer (Nov 2026)", [
                "Employee Code: TEST-EMP03",
                "Department: Engineering",
                "Basic Salary: INR 92,000.00 | Allowances: INR 13,800.00",
                "Deductions: INR 11,040.00 | Net Salary: INR 94,760.00",
                "Status: PAID (Synthetic test record)",
            ]),
        ]
        docs_added = 0
        for target_emp_id, up_by, fname, cat, scope, period, pdf_title, pdf_lines in doc_specs:
            exists = db.query(Document.id).filter(
                Document.organization_id == org.id,
                Document.name == fname,
            ).first()
            if exists is not None:
                continue
            pdf_bytes = _minimal_pdf(pdf_title, pdf_lines)
            rel_key = f"{org.id}/{uuid4().hex}.pdf"
            dest = (UPLOAD_ROOT / rel_key).resolve()
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(pdf_bytes)
            db.add(Document(
                organization_id=org.id,
                employee_id=target_emp_id,
                uploaded_by=up_by,
                name=fname,
                category=cat,
                scope=scope,
                period=period,
                file_size=len(pdf_bytes),
                mime_type="application/pdf",
                status="stored",
                storage_path=rel_key,
            ))
            docs_added += 1

        db.commit()

        print(f"Organization: {org.name} ({org.id})")
        print(f"Test accounts password (all {TEST_DOMAIN} accounts): {TEST_PASSWORD}")
        for role, dept, code, email, is_new in created_accounts:
            tag = "CREATED" if is_new else "EXISTS"
            print(f"  [{tag:7s}] {role:8s} | {code:10s} | {dept:20s} | {email}")
        print(
            f"Inserted new rows -> payroll:{payroll_added} attendance:{att_added} leaves:{leave_added} "
            f"expenses:{exp_added} tasks:{tasks_added} projects:{proj_added} announcements:{ann_added} "
            f"queries:{q_added} documents:{docs_added}"
        )
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
