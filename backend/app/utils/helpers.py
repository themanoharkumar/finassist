"""Shared small database/query helpers."""

from datetime import date


def month_date_range(year: int, month: int) -> tuple[date, date]:
    """Return half-open [start, next_month_start) bounds for sargable B-tree filtering."""
    start = date(year, month, 1)
    if month == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month + 1, 1)
    return start, end


def year_date_range(year: int) -> tuple[date, date]:
    """Return half-open [Jan 1 year, Jan 1 year+1) bounds for sargable B-tree filtering."""
    return date(year, 1, 1), date(year + 1, 1, 1)


def escape_like(term: str) -> str:
    """Escape SQL LIKE/ILIKE metacharacters using backslash escape character."""
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
