from models import db
from datetime import datetime, date


class Attendance(db.Model):
    """Attendance tracking model with check-in/check-out and work hours calculation."""
    __tablename__ = 'attendance'

    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False)
    date = db.Column(db.Date, nullable=False, default=date.today)
    check_in = db.Column(db.DateTime, nullable=True)
    check_out = db.Column(db.DateTime, nullable=True)
    status = db.Column(db.String(20), default='present')  # present, absent, half_day, late, on_leave
    work_hours = db.Column(db.Float, default=0.0)
    overtime_hours = db.Column(db.Float, default=0.0)
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('employee_id', 'date', name='unique_employee_date'),
    )

    def calculate_work_hours(self):
        """Calculate total work hours from check-in and check-out."""
        if self.check_in and self.check_out:
            delta = self.check_out - self.check_in
            total_hours = delta.total_seconds() / 3600
            self.work_hours = round(total_hours, 2)
            # Standard workday is 8 hours
            if total_hours > 8:
                self.overtime_hours = round(total_hours - 8, 2)
            else:
                self.overtime_hours = 0.0

    def to_dict(self):
        def _fmt(dt):
            """Format datetime with IST offset for frontend."""
            if not dt:
                return None
            s = dt.isoformat()
            # Append IST offset if not already timezone-aware
            if '+' not in s and 'Z' not in s:
                s += '+05:30'
            return s

        return {
            'id': self.id,
            'employee_id': self.employee_id,
            'date': self.date.isoformat() if self.date else None,
            'check_in': _fmt(self.check_in),
            'check_out': _fmt(self.check_out),
            'status': self.status,
            'work_hours': self.work_hours,
            'overtime_hours': self.overtime_hours,
            'notes': self.notes,
        }
