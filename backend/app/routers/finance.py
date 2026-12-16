"""Organization-scoped expense APIs for the existing schema."""

from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import extract, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_employee, require_roles
from app.models.employee import Employee
from app.models.expense import Expense
from app.schemas.expense import ExpenseCreate, ExpenseResponse, ExpenseSummaryResponse, ExpenseUpdate
from app.utils.helpers import month_date_range, year_date_range

router = APIRouter(prefix="/expenses", tags=["Expenses"])


def _query(db: Session, actor: Employee):
    query = db.query(Expense).filter(Expense.organization_id == actor.organization_id)
    if actor.role in ("manager", "employee"):
        query = query.filter(Expense.recorded_by == actor.id)
    return query


def _get(db: Session, expense_id: UUID, actor: Employee) -> Expense:
    item = _query(db, actor).filter(Expense.id == expense_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Expense not found.")
    return item


@router.get("/", response_model=list[ExpenseResponse])
def list_expenses(
    category: str | None = None,
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None, ge=2000, le=2100),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    query = _query(db, actor)
    if category:
        query = query.filter(func.lower(Expense.category) == category.strip().lower())
    if year is not None and month is not None:
        start, end = month_date_range(year, month)
        query = query.filter(Expense.expense_date >= start, Expense.expense_date < end)
    elif year is not None:
        start, end = year_date_range(year)
        query = query.filter(Expense.expense_date >= start, Expense.expense_date < end)
    elif month is not None:
        query = query.filter(extract("month", Expense.expense_date) == month)
    return query.order_by(Expense.expense_date.desc()).offset(offset).limit(limit).all()


@router.get("/summary", response_model=ExpenseSummaryResponse)
def expense_summary(
    month: int = Query(ge=1, le=12),
    year: int = Query(ge=2000, le=2100),
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    start, end = month_date_range(year, month)
    total = (
        _query(db, actor)
        .filter(Expense.expense_date >= start, Expense.expense_date < end)
        .with_entities(func.coalesce(func.sum(Expense.amount), 0))
        .scalar()
    )
    return ExpenseSummaryResponse(month=month, year=year, total=Decimal(total))


@router.post("/", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
def create_expense(
    data: ExpenseCreate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    expense = Expense(
        **data.model_dump(),
        organization_id=actor.organization_id,
        recorded_by=actor.id,
    )
    db.add(expense)
    try:
        db.commit()
        db.refresh(expense)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Expense conflicts with an existing record.") from None
    except Exception:
        db.rollback()
        raise
    return expense


@router.get("/{expense_id}", response_model=ExpenseResponse)
def get_expense(
    expense_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(get_current_employee),
):
    return _get(db, expense_id, actor)


@router.put("/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: UUID,
    data: ExpenseUpdate,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator", "manager")),
):
    item = _get(db, expense_id, actor)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    try:
        db.commit()
        db.refresh(item)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Expense update conflicts with an existing record.") from None
    except Exception:
        db.rollback()
        raise
    return item


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expense(
    expense_id: UUID,
    db: Session = Depends(get_db),
    actor: Employee = Depends(require_roles("administrator")),
):
    item = _get(db, expense_id, actor)
    db.delete(item)
    db.commit()
    return None
