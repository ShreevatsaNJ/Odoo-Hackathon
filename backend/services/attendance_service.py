from models import db
from models.attendance import Attendance
from models.employee import Employee
from datetime import date, timedelta
from sqlalchemy import func


def get_monthly_summary(employee_id, month=None, year=None):
    """Get monthly attendance summary for an employee."""
    if not month:
        month = date.today().month
    if not year:
        year = date.today().year

    records = Attendance.query.filter(
        Attendance.employee_id == employee_id,
        db.extract('month', Attendance.date) == month,
        db.extract('year', Attendance.date) == year,
    ).all()

    total_days = len(records)
    present = sum(1 for r in records if r.status in ('present', 'late'))
    late = sum(1 for r in records if r.status == 'late')
    absent = sum(1 for r in records if r.status == 'absent')
    half_days = sum(1 for r in records if r.status == 'half_day')
    total_hours = sum(r.work_hours for r in records if r.work_hours)
    total_overtime = sum(r.overtime_hours for r in records if r.overtime_hours)

    return {
        'total_days': total_days,
        'present': present,
        'late': late,
        'absent': absent,
        'half_days': half_days,
        'total_work_hours': round(total_hours, 2),
        'total_overtime_hours': round(total_overtime, 2),
        'average_hours_per_day': round(total_hours / present, 2) if present > 0 else 0,
    }
