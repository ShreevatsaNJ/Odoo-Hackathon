from models import db
from datetime import datetime


class Department(db.Model):
    """Department model."""
    __tablename__ = 'departments'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    employees = db.relationship('Employee', backref='department', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'employee_count': len(self.employees),
        }


class Employee(db.Model):
    """Employee profile model with comprehensive HR data."""
    __tablename__ = 'employees'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    employee_id = db.Column(db.String(20), unique=True, nullable=False)  # e.g., EMP-001
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20))
    date_of_birth = db.Column(db.Date)
    gender = db.Column(db.String(10))
    address = db.Column(db.Text)
    profile_image_url = db.Column(db.String(500))

    # Job Info
    company_name = db.Column(db.String(100), default='WorkSphere Corp')
    location = db.Column(db.String(100), default='Headquarters / Bengaluru')
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id'))
    designation = db.Column(db.String(100))
    manager_id = db.Column(db.Integer, db.ForeignKey('employees.id'), nullable=True)
    date_of_joining = db.Column(db.Date, nullable=False)
    employment_type = db.Column(db.String(20), default='full-time')  # full-time, part-time, contract
    status = db.Column(db.String(20), default='active')  # active, on_leave, terminated

    # Salary and Allowances (Earnings)
    base_salary = db.Column(db.Float, default=0.0)
    hra = db.Column(db.Float, default=0.0)
    da = db.Column(db.Float, default=0.0)
    special_allowance = db.Column(db.Float, default=0.0)
    medical_allowance = db.Column(db.Float, default=0.0)
    performance_bonus = db.Column(db.Float, default=0.0)
    lta = db.Column(db.Float, default=0.0)

    # Salary Deductions
    pf = db.Column(db.Float, default=0.0)
    tax = db.Column(db.Float, default=0.0)
    insurance = db.Column(db.Float, default=0.0)
    other_deductions = db.Column(db.Float, default=0.0)

    # Private info
    personal_email = db.Column(db.String(120))
    nationality = db.Column(db.String(50))
    marital_status = db.Column(db.String(20))
    
    # Bank info & Tax identifiers
    bank_account_number = db.Column(db.String(50))
    bank_name = db.Column(db.String(100))
    bank_ifsc_code = db.Column(db.String(20))
    pan_no = db.Column(db.String(20))
    uan_no = db.Column(db.String(20))

    # Social and bio
    about = db.Column(db.Text)
    job_love = db.Column(db.Text)
    interests = db.Column(db.Text)
    skills = db.Column(db.Text)  # comma separated
    certifications = db.Column(db.Text)  # comma separated

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    manager = db.relationship('Employee', remote_side=[id], backref='direct_reports')
    attendance_records = db.relationship('Attendance', backref='employee', lazy=True)
    leave_requests = db.relationship('LeaveRequest', backref='employee', foreign_keys='LeaveRequest.employee_id', lazy=True)
    payroll_records = db.relationship('Payroll', backref='employee', lazy=True)

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'employee_id': self.employee_id,
            'first_name': self.first_name,
            'last_name': self.last_name,
            'full_name': self.full_name,
            'email': self.email,
            'phone': self.phone,
            'date_of_birth': self.date_of_birth.isoformat() if self.date_of_birth else None,
            'gender': self.gender,
            'address': self.address,
            'profile_image_url': self.profile_image_url,
            'company_name': self.company_name or 'WorkSphere Corp',
            'location': self.location or 'Headquarters / Bengaluru',
            'department': self.department.to_dict() if self.department else None,
            'designation': self.designation,
            'manager_id': self.manager_id,
            'manager_name': self.manager.full_name if self.manager else None,
            'date_of_joining': self.date_of_joining.isoformat() if self.date_of_joining else None,
            'employment_type': self.employment_type,
            'status': self.status,
            'base_salary': self.base_salary,
            'hra': self.hra,
            'da': self.da,
            'special_allowance': self.special_allowance,
            'medical_allowance': self.medical_allowance,
            'performance_bonus': self.performance_bonus,
            'lta': self.lta,
            'pf': self.pf,
            'tax': self.tax,
            'insurance': self.insurance,
            'other_deductions': self.other_deductions,
            'personal_email': self.personal_email,
            'nationality': self.nationality,
            'marital_status': self.marital_status,
            'bank_account_number': self.bank_account_number,
            'bank_name': self.bank_name,
            'bank_ifsc_code': self.bank_ifsc_code,
            'pan_no': self.pan_no,
            'uan_no': self.uan_no,
            'about': self.about,
            'job_love': self.job_love,
            'interests': self.interests,
            'skills': self.skills,
            'certifications': self.certifications,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }

    def get_live_status(self):
        """Compute real-time presence: on_leave (airplane), present (green), or absent (red)."""
        if self.status == 'terminated':
            return 'terminated'
        from models.attendance import Attendance
        from models.leave import LeaveRequest
        from datetime import date
        today = date.today()

        # 1. Approved Leave covering today
        on_leave = LeaveRequest.query.filter(
            LeaveRequest.employee_id == self.id,
            LeaveRequest.status == 'approved',
            LeaveRequest.start_date <= today,
            LeaveRequest.end_date >= today
        ).first()
        if on_leave:
            return 'on_leave'

        # 2. Present today in attendance
        att = Attendance.query.filter_by(employee_id=self.id, date=today).first()
        if att and att.check_in is not None:
            return 'present'

        # 3. Absent without info
        return 'absent'

    def to_summary_dict(self):
        """Lightweight dict for list views with live status."""
        return {
            'id': self.id,
            'employee_id': self.employee_id,
            'full_name': self.full_name,
            'email': self.email,
            'designation': self.designation,
            'department': self.department.name if self.department else None,
            'status': self.get_live_status(),
            'profile_image_url': self.profile_image_url,
        }
