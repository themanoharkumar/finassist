"""FastAPI application entry point."""

from contextlib import asynccontextmanager
import json
import logging
from pathlib import Path
import sys
import time
from uuid import uuid4

# Ensure backend/ is importable when serverless runtimes load app/main.py by file path.
_BACKEND_DIR = str(Path(__file__).resolve().parent.parent)
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import DataError, IntegrityError, SQLAlchemyError

from app.config import settings
from app.database import Base, engine, get_db_init_error
import app.models  # noqa: F401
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

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(message)s",
)
logger = logging.getLogger("finassist.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        settings.validate_runtime()
    except ValueError as exc:
        logger.error(json.dumps({"event": "config_invalid", "error": str(exc)}))
        if not settings.is_serverless:
            raise
    logger.info(json.dumps({"event": "startup", "app": settings.app_name, "version": settings.app_version}))
    # Pre-warm DB connection/DNS cache locally; skip heavy DDL on serverless cold starts.
    if engine is not None and not settings.is_serverless:
        try:
            Base.metadata.create_all(bind=engine, checkfirst=True)
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info(json.dumps({"event": "db_warmup_ok"}))
        except SQLAlchemyError as exc:
            logger.warning(json.dumps({"event": "db_warmup_failed", "error_type": type(exc).__name__}))
    yield
    if engine is not None:
        engine.dispose()
    logger.info(json.dumps({"event": "shutdown"}))


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    debug=settings.debug,
    docs_url="/docs" if settings.enable_api_docs else None,
    redoc_url="/redoc" if settings.enable_api_docs else None,
    openapi_url="/openapi.json" if settings.enable_api_docs else None,
    lifespan=lifespan,
)


def _request_id(request: Request) -> str:
    return getattr(request.state, "request_id", "unknown")


@app.exception_handler(IntegrityError)
async def integrity_error_handler(request: Request, exc: IntegrityError):
    """Map unique/FK/CHECK constraint violations to safe 409 responses."""
    logger.warning(json.dumps({
        "event": "db_integrity_error",
        "request_id": _request_id(request),
        "path": request.url.path,
        "error_type": type(exc.orig).__name__ if exc.orig else type(exc).__name__,
    }))
    return JSONResponse(
        status_code=409,
        content={"detail": "Request conflicts with existing data or database constraints."},
    )


@app.exception_handler(DataError)
async def data_error_handler(request: Request, exc: DataError):
    """Map string truncation / numeric overflow errors to safe 422 responses."""
    logger.warning(json.dumps({
        "event": "db_data_error",
        "request_id": _request_id(request),
        "path": request.url.path,
        "error_type": type(exc.orig).__name__ if exc.orig else type(exc).__name__,
    }))
    return JSONResponse(
        status_code=422,
        content={"detail": "One or more input values are out of range or invalid."},
    )


@app.exception_handler(SQLAlchemyError)
async def database_error_handler(request: Request, exc: SQLAlchemyError):
    """Return a safe database error response without exposing SQL or credentials."""
    logger.error(json.dumps({
        "event": "db_unavailable",
        "request_id": _request_id(request),
        "path": request.url.path,
        "error_type": type(exc).__name__,
    }))
    return JSONResponse(
        status_code=503,
        content={"detail": "Database service is temporarily unavailable."},
    )


@app.middleware("http")
async def security_and_logging_middleware(request: Request, call_next):
    req_id = request.headers.get("X-Request-ID") or str(uuid4())
    request.state.request_id = req_id
    t0 = time.perf_counter()
    response = await call_next(request)
    duration_ms = round((time.perf_counter() - t0) * 1000, 2)

    response.headers["X-Request-ID"] = req_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path.startswith("/api"):
        response.headers["Cache-Control"] = "no-store, private"
        response.headers["Pragma"] = "no-cache"

    logger.info(json.dumps({
        "event": "http_request",
        "request_id": req_id,
        "method": request.method,
        "path": request.url.path,
        "status": response.status_code,
        "duration_ms": duration_ms,
    }))
    return response


app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    expose_headers=["X-Request-ID", "Retry-After"],
)

for router in (
    auth.router,
    organization.router,
    employees.router,
    departments.router,
    attendance.router,
    leaves.router,
    payroll.router,
    finance.router,
    tasks.router,
    announcements.router,
    projects.router,
    queries.router,
    documents.router,
    reports.router,
    assistant.router,
    dashboard.router,
):
    app.include_router(router, prefix="/api")

# Compatibility prefixes used by the existing frontend service modules.
# The same role dependencies and organization filters apply on every prefix.
for router in (employees.router, departments.router, payroll.router):
    app.include_router(router, prefix="/api/admin")
    app.include_router(router, prefix="/api/manager")
    app.include_router(router, prefix="/api/employee")
app.include_router(finance.router, prefix="/api/admin/finance")
app.include_router(finance.router, prefix="/api/manager")
app.add_api_route(
    "/api/admin/dashboard",
    dashboard.admin_dashboard,
    methods=["GET"],
    tags=["Dashboards"],
    name="admin_dashboard_legacy",
)
app.add_api_route(
    "/api/manager/dashboard",
    dashboard.manager_dashboard,
    methods=["GET"],
    tags=["Dashboards"],
    name="manager_dashboard_legacy",
)
app.add_api_route(
    "/api/employee/dashboard",
    dashboard.employee_dashboard,
    methods=["GET"],
    tags=["Dashboards"],
    name="employee_dashboard_legacy",
)


@app.get("/", tags=["system"])
def root() -> dict[str, str]:
    """Identify the API without making a database connection."""
    return {"application": settings.app_name, "status": "running"}


@app.get("/health/live", tags=["system"])
def liveness_check() -> dict[str, str]:
    """Process-only liveness probe (no database I/O)."""
    return {"status": "alive"}


@app.get("/health/ready", tags=["system"])
@app.get("/health", tags=["system"])
def health_check() -> dict[str, str]:
    """Readiness probe checking PostgreSQL without returning connection details."""
    if engine is None:
        init_err = get_db_init_error()
        raise HTTPException(
            status_code=503,
            detail=(
                f"Database engine initialization error: {init_err}"
                if init_err
                else "DATABASE_URL is not configured in deployment environment variables."
            ),
        )
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.error(json.dumps({"event": "readiness_failed", "error_type": type(exc).__name__}))
        raise HTTPException(
            status_code=503,
            detail="Database is temporarily unavailable.",
        ) from None
    return {"status": "ok", "database": "connected"}
