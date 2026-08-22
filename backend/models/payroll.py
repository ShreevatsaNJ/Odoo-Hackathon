from models import db
from datetime import datetime


class Payroll(db.Model):
    """Monthly payroll record for each employee."""
    __tablename__ = 'payroll'

    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=False)
    month = db.Column(db.Integer, nullable=False)  # 1-12
    year = db.Column(db.Integer, nullable=False)

    # Earnings
    base_salary = db.Column(db.Float, default=0.0)
    hra = db.Column(db.Float, default=0.0)  # House Rent Allowance
    da = db.Column(db.Float, default=0.0)  # Dearness Allowance
    overtime_pay = db.Column(db.Float, default=0.0)
    bonuses = db.Column(db.Float, default=0.0)
    total_earnings = db.Column(db.Float, default=0.0)

    # Deductions
    pf = db.Column(db.Float, default=0.0)  # Provident Fund
    tax = db.Column(db.Float, default=0.0)
    insurance = db.Column(db.Float, default=0.0)
    other_deductions = db.Column(db.Float, default=0.0)
    total_deductions = db.Column(db.Float, default=0.0)

    # Net
    net_salary = db.Column(db.Float, default=0.0)
    status = db.Column(db.String(20), default='draft')  # draft, processed, paid
    payment_date = db.Column(db.Date, nullable=True)
    salary_slip_url = db.Column(db.String(500))

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('employee_id', 'month', 'year', name='unique_employee_month_year'),
    )

    def calculate_totals(self):
        """Compute total earnings, deductions, and net salary."""
        self.total_earnings = (
            (self.base_salary or 0) + (self.hra or 0) + (self.da or 0) +
            (self.overtime_pay or 0) + (self.bonuses or 0)
        )
        self.total_deductions = (
            (self.pf or 0) + (self.tax or 0) + (self.insurance or 0) + (self.other_deductions or 0)
        )
        self.net_salary = self.total_earnings - self.total_deductions

    def to_dict(self):
        return {
            'id': self.id,
            'employee_id': self.employee_id,
            'employee_name': self.employee.full_name if self.employee else None,
            'month': self.month,
            'year': self.year,
            'base_salary': self.base_salary,
            'hra': self.hra,
            'da': self.da,
            'overtime_pay': self.overtime_pay,
            'bonuses': self.bonuses,
            'total_earnings': self.total_earnings,
            'pf': self.pf,
            'tax': self.tax,
            'insurance': self.insurance,
            'other_deductions': self.other_deductions,
            'total_deductions': self.total_deductions,
            'net_salary': self.net_salary,
            'status': self.status,
            'payment_date': self.payment_date.isoformat() if self.payment_date else None,
            'salary_slip_url': self.salary_slip_url,
        }
