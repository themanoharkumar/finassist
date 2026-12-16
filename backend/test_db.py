
"""Manual database connectivity check; pytest must not execute it implicitly."""

from sqlalchemy.exc import SQLAlchemyError

from app.database import test_connection as run_connection_check

if __name__ == "__main__":
    try:
        run_connection_check()
    except SQLAlchemyError:
        print("Database connection failed. Connection details are suppressed.")
        raise SystemExit(1) from None
