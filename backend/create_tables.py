
from app.database import Base, engine

# Import all models
from app.models import (
    Organization,
    Department,
    Shift,
    Employee,
    Attendance,
    Payroll,
    Expense,
    LeaveRequest
)

def create_tables():
    Base.metadata.create_all(bind=engine)
    print("All database tables created successfully!")

if __name__ == "__main__":
    create_tables()
