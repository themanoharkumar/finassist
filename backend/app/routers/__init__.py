"""FastAPI router package."""

from app.routers import (
    announcements,
    assistant,
    attendance,
    auth,
    dashboard,
    departments,
    documents,
    employees,
    finance,
    leaves,
    organization,
    payroll,
    projects,
    queries,
    reports,
    tasks,
)

__all__ = [
    "announcements",
    "assistant",
    "attendance",
    "auth",
    "dashboard",
    "departments",
    "documents",
    "employees",
    "finance",
    "leaves",
    "organization",
    "payroll",
    "projects",
    "queries",
    "reports",
    "tasks",
]
