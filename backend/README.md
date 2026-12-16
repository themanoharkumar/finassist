# FinAssist ERP Backend

Modular FastAPI foundation for the existing React/Vite ERP frontend. This step
creates the application structure, environment-based configuration, SQLAlchemy
session primitives, and Alembic scaffolding. It does not create tables, connect
to PostgreSQL at startup, implement authentication, or add business logic.

## Requirements

- Python 3.10 or newer
- PostgreSQL is not required to start the API shell. The configured database URL
  is only used when a database session or migration is explicitly requested.

## Install

From the repository root in PowerShell:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` with local configuration before using database features. Do not
commit `.env`, passwords, or generated secrets.

Set `DATABASE_URL` to your own PostgreSQL connection string, for example:

```text
postgresql+psycopg://YOUR_USER:YOUR_PASSWORD@localhost:5432/finassist_erp
```

Replace the placeholders with credentials and a database that exist on your
machine. The API can start without them, but a connection test cannot succeed
until PostgreSQL is running and the URL is valid.

## Start the API

From the `backend` directory with the virtual environment active:

```powershell
uvicorn app.main:app --reload
```

Open the interactive API documentation at `http://127.0.0.1:8000/docs`.

## Initial endpoints

- `GET /` returns the API name and `running` status.
- `GET /health` returns API process health and explicitly reports
  `database: not_checked`.

No PostgreSQL connection is attempted by these endpoints. A successful response
does not mean the database is connected.

To explicitly test the configured database from `backend/`, run
`python test_db.py`. It executes `SELECT 1` and reports a clear connection error
if the URL is missing, invalid, or the PostgreSQL server is unavailable.

## Structure

- `app/models`: future SQLAlchemy model declarations; no tables yet.
- `app/schemas`: future Pydantic request and response contracts.
- `app/routers`: feature-specific HTTP route modules.
- `app/services`: business operations separate from request handling.
- `app/core`: future security, authorization, and shared request dependencies.
- `app/utils`: small shared helpers.
- `alembic`: migration environment and revision directory.
- `tests`: backend test package.

## Alembic

Migration configuration reads `DATABASE_URL` through application settings.
There are currently no revisions and no tables. Run Alembic commands only after
database configuration and migration work have been reviewed.
