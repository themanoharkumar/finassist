"""SQLAlchemy engine, session factory, and declarative base."""

import importlib
import logging
import re
import socket
import threading
import time

from fastapi import HTTPException
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import settings

logger = logging.getLogger("finassist.db")
DATABASE_URL = settings.database_url
_db_init_error: str | None = None


def _redact_url_credentials(text_val: str) -> str:
    return re.sub(r"://[^/@\s]+@", "://***:***@", text_val)


def _select_driver_url(url: str) -> str:
    """Use an installed Postgres DBAPI (psycopg2 or psycopg3) cleanly."""
    if not url.startswith("postgresql"):
        return url
    has_psycopg2 = False
    has_psycopg3 = False
    try:
        importlib.import_module("psycopg2")
        has_psycopg2 = True
    except (ImportError, OSError):
        pass
    try:
        importlib.import_module("psycopg")
        has_psycopg3 = True
    except (ImportError, OSError):
        pass

    if url.startswith("postgresql://"):
        if not has_psycopg2 and has_psycopg3:
            return "postgresql+psycopg://" + url[len("postgresql://"):]
        return url
    if url.startswith("postgresql+psycopg2://") and not has_psycopg2 and has_psycopg3:
        return "postgresql+psycopg://" + url[len("postgresql+psycopg2://"):]
    if url.startswith("postgresql+psycopg://") and not has_psycopg3 and has_psycopg2:
        return "postgresql://" + url[len("postgresql+psycopg://"):]
    return url

# Lightweight thread-safe DNS cache storing all IPv4 addresses returned by DNS.
# Passes libpq `hostaddr` while keeping the real `host` intact so TLS SNI and
# verify-full hostname verification still work.
_dns_lock = threading.Lock()
_dns_cache: dict[str, tuple[list[str], float, int]] = {}
_DNS_TTL_SECONDS = 300.0


def _resolve_hostaddr(host: str, port: int) -> str | None:
    now = time.monotonic()
    with _dns_lock:
        cached = _dns_cache.get(host)
        if cached and cached[1] > now and cached[0]:
            addrs, expires, idx = cached
            addr = addrs[idx % len(addrs)]
            _dns_cache[host] = (addrs, expires, (idx + 1) % len(addrs))
            return addr

    resolved: list[str] = []
    for attempt in range(2):
        try:
            infos = socket.getaddrinfo(host, port, socket.AF_INET, socket.SOCK_STREAM)
            seen: set[str] = set()
            for info in infos:
                ip = info[4][0]
                if ip not in seen:
                    seen.add(ip)
                    resolved.append(ip)
            if resolved:
                break
        except OSError as exc:
            logger.warning("dns_lookup_failed host=%s attempt=%d err=%s", host, attempt + 1, exc)
            if attempt == 0:
                time.sleep(0.2)

    with _dns_lock:
        if resolved:
            _dns_cache[host] = (resolved, time.monotonic() + _DNS_TTL_SECONDS, 1 % len(resolved))
            return resolved[0]
        stale = _dns_cache.get(host)
        if stale and stale[0]:
            addrs, expires, idx = stale
            addr = addrs[idx % len(addrs)]
            _dns_cache[host] = (addrs, expires, (idx + 1) % len(addrs))
            return addr
        return None


def _invalidate_hostaddr_cache(host: str) -> None:
    """Force rotation / fresh DNS lookup on the next connection attempt."""
    with _dns_lock:
        cached = _dns_cache.get(host)
        if cached and len(cached[0]) > 1:
            addrs, _, idx = cached
            # Expire slightly early only when a single IP remains; otherwise rotate immediately.
            _dns_cache[host] = (addrs, time.monotonic() + 30.0, (idx + 1) % len(addrs))
        else:
            _dns_cache.pop(host, None)


def _engine_kwargs(url: str) -> dict:
    if url.startswith("sqlite"):
        return {"connect_args": {"check_same_thread": False}}
    connect_args = {
        "sslmode": settings.db_sslmode,
        "connect_timeout": settings.db_connect_timeout,
        "options": f"-c statement_timeout={settings.db_statement_timeout_ms}",
    }
    return {
        "pool_pre_ping": True,
        "pool_size": 2 if settings.is_serverless else 5,
        "max_overflow": 2 if settings.is_serverless else 5,
        "pool_timeout": 10,
        "pool_recycle": 300,
        "connect_args": connect_args,
    }


def _build_engine(url: str | None):
    global _db_init_error
    if not url:
        return None
    try:
        effective_url = _select_driver_url(url)
        eng = create_engine(effective_url, **_engine_kwargs(effective_url))
        if not effective_url.startswith("sqlite"):
            parsed = make_url(effective_url)
            if parsed.host:
                db_host = parsed.host
                db_port = parsed.port or 5432

                @event.listens_for(eng, "do_connect")
                def _inject_cached_hostaddr(dialect, conn_rec, cargs, cparams):
                    hostaddr = _resolve_hostaddr(db_host, db_port)
                    if hostaddr:
                        cparams.setdefault("hostaddr", hostaddr)

                @event.listens_for(eng, "handle_error")
                def _rotate_hostaddr_on_error(exc_ctx):
                    if exc_ctx.is_disconnect or "timeout" in str(exc_ctx.original_exception).lower():
                        _invalidate_hostaddr_cache(db_host)
        _db_init_error = None
        return eng
    except Exception as exc:
        _db_init_error = _redact_url_credentials(f"{type(exc).__name__}: {exc}")[:240]
        logger.error("db_engine_init_failed err=%s", _db_init_error)
        return None


def get_db_init_error() -> str | None:
    return _db_init_error


engine = _build_engine(DATABASE_URL)

SessionLocal = (
    sessionmaker(autocommit=False, autoflush=False, bind=engine)
    if engine is not None
    else None
)

Base = declarative_base()


def get_db():
    if SessionLocal is None:
        detail = (
            f"Database engine failed to initialize ({_db_init_error})."
            if _db_init_error
            else "Database is not configured. Set DATABASE_URL in deployment environment variables."
        )
        raise HTTPException(status_code=503, detail=detail)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def test_connection():
    if engine is None:
        raise RuntimeError("DATABASE_URL is not configured.")
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        print("Database connected successfully!")
        print("Test result:", result.scalar())
