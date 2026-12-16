# Product Context — FinAssist AI

## Purpose
FinAssist AI is a multi-role company finance and operations workspace built for Indian organizations (INR currency formatting) with three role-scoped portals:
- **Employee:** personal dashboard, payslips & PDF download, attendance check-in/out & leave requests, tasks, personal expense claims, queries, documents, profile & password change, and role-scoped AI financial assistant.
- **Manager:** department dashboard, team roster & payroll view, task assignment, attendance & leave approval queue, employee query replies, documents, personal finance, profile, and department-scoped AI financial assistant.
- **Administrator:** organization overview, employee directory CRUD, department CRUD, payroll run management, expense ledger CRUD, project tracking, computed reports & CSV export, organization settings, office shifts, announcements, documents, and organization-scoped AI financial assistant.

## Core Principles
- Every authenticated screen loads and mutates real PostgreSQL records through FastAPI with JWT + RBAC + organization isolation.
- Demo preview routes (`/demo/*`) stay visually faithful and 100% isolated from live APIs.
- Honest empty states over invented metrics: when a table has zero records, the UI explains what belongs there and provides the primary creation action.
- Financial figures use exact INR formatting in tabular monospace (`Geist Mono`).
