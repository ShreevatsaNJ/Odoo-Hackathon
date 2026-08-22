from models import db
from models.employee import Employee
from models.payroll import Payroll
from models.attendance import Attendance
from datetime import datetime
from sqlalchemy import func


def generate_payroll_for_employee(employee_id, month=None, year=None):
    """Generate a payroll record for a single employee based on their attendance and base salary."""
    if not month:
        month = datetime.now().month
    if not year:
        year = datetime.now().year

    employee = Employee.query.get(employee_id)
    if not employee:
        return None, "Employee not found"

    existing = Payroll.query.filter_by(
        employee_id=employee_id, month=month, year=year
    ).first()
    if existing:
        return existing, "Payroll already exists for this period"

    # Calculate overtime from attendance
    overtime = db.session.query(
        func.coalesce(func.sum(Attendance.overtime_hours), 0)
    ).filter_by(employee_id=employee_id).filter(
        db.extract('month', Attendance.date) == month,
        db.extract('year', Attendance.date) == year,
    ).scalar()

    base = employee.base_salary
    overtime_rate = base / (22 * 8)  # Hourly rate assuming 22 working days

    payroll = Payroll(
        employee_id=employee.id,
        month=month,
        year=year,
        base_salary=base,
        hra=round(base * 0.20, 2),
        da=round(base * 0.10, 2),
        overtime_pay=round(float(overtime) * overtime_rate * 1.5, 2),
        pf=round(base * 0.12, 2),
        tax=round(base * 0.10, 2),
        insurance=500,
    )
    payroll.calculate_totals()
    db.session.add(payroll)
    db.session.commit()
    return payroll, "Payroll generated successfully"
