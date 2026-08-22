from datetime import date, datetime

from models import db


class AttendanceSession(db.Model):
    """One login/logout session for an employee on a given day."""
    __tablename__ = 'attendance_sessions'

    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False)
    date = db.Column(db.Date, nullable=False, default=date.today)
    login_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    logout_at = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        def _fmt(dt):
            if not dt:
                return None
            s = dt.isoformat()
            if '+' not in s and 'Z' not in s:
                s += '+05:30'
            return s

        return {
            'id': self.id,
            'employee_id': self.employee_id,
            'date': self.date.isoformat() if self.date else None,
            'login_at': _fmt(self.login_at),
            'logout_at': _fmt(self.logout_at),
        }