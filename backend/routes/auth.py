import secrets
import string
from datetime import datetime
from flask import Blueprint, current_app, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee, Department
from models.attendance import Attendance
from models.attendance_session import AttendanceSession
from models.admin_security import AdminSecurity
from werkzeug.security import generate_password_hash, check_password_hash

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


@auth_bp.route('/register', methods=['POST'])
@jwt_required()
def register():
    """Create an employee account for an admin or HR user."""
    creator = User.query.get(int(get_jwt_identity()))
    if not creator or creator.role not in ('admin', 'hr'):
        return jsonify({'error': 'Only Admin or HR can create employee accounts'}), 403

    data = request.get_json()

    required_fields = ('email', 'first_name', 'last_name', 'date_of_joining')
    if not data or any(not data.get(field) for field in required_fields):
        return jsonify({'error': 'Email, first name, last name, and joining date are required'}), 400

    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409

    try:
        joining_date = datetime.strptime(data['date_of_joining'], '%Y-%m-%d').date()
    except (TypeError, ValueError):
        return jsonify({'error': 'Joining date must use YYYY-MM-DD format'}), 400

    first_name_prefix = ''.join(char for char in data['first_name'] if char.isalnum())[:2].upper().ljust(2, 'X')
    last_name_prefix = ''.join(char for char in data['last_name'] if char.isalnum())[:2].upper().ljust(2, 'X')
    serial = Employee.query.filter(
        db.extract('year', Employee.date_of_joining) == joining_date.year
    ).count() + 1
    generated_emp_code = f'{first_name_prefix}{last_name_prefix}{joining_date.year}{serial:04d}'
    while Employee.query.filter_by(employee_id=generated_emp_code).first():
        serial += 1
        generated_emp_code = f'{first_name_prefix}{last_name_prefix}{joining_date.year}{serial:04d}'

    temporary_password = data.get('password') or ''.join(
        secrets.choice(string.ascii_letters + string.digits + '!@#$%') for _ in range(14)
    )
    user = User(email=data['email'], role='employee')
    user.set_password(temporary_password)
    db.session.add(user)
    db.session.flush()  # Get the user ID

    wage = float(data.get('base_salary', 50000.0))
    hra = float(data.get('hra', round(wage * 0.20, 2)))
    da = float(data.get('da', round(wage * 0.10, 2)))
    special_allowance = float(data.get('special_allowance', 0.0))
    medical_allowance = float(data.get('medical_allowance', 0.0))
    perf_bonus = float(data.get('performance_bonus', 0.0))
    lta = float(data.get('lta', 0.0))

    # Deductions
    pf = float(data.get('pf', round(wage * 0.12, 2)))
    tax = float(data.get('tax', round(wage * 0.10, 2)))
    insurance = float(data.get('insurance', 500.0))
    other_deductions = float(data.get('other_deductions', 0.0))

    employee = Employee(
        user_id=user.id,
        employee_id=generated_emp_code,
        first_name=data.get('first_name', ''),
        last_name=data.get('last_name', ''),
        email=data['email'],
        phone=data.get('phone', ''),
        department_id=data.get('department_id'),
        designation=data.get('designation', ''),
        date_of_joining=joining_date,
        base_salary=wage,
        hra=hra,
        da=da,
        special_allowance=special_allowance,
        medical_allowance=medical_allowance,
        performance_bonus=perf_bonus,
        lta=lta,
        pf=pf,
        tax=tax,
        insurance=insurance,
        other_deductions=other_deductions,
    )
    db.session.add(employee)
    db.session.commit()

    return jsonify({
        'message': 'Employee account created successfully',
        'credentials': {
            'login_id': generated_emp_code,
            'email': user.email,
            'temporary_password': temporary_password,
        },
        'employee': employee.to_dict(),
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    """Authenticate a user and return a JWT token (supports email or Employee Login ID)."""
    data = request.get_json()

    login_identifier = data.get('email') or data.get('login_id')
    password = data.get('password')
    requested_role = data.get('role')
    admin_secret = data.get('admin_secret')

    if not login_identifier or not password:
        return jsonify({'error': 'Login ID/Email and password are required'}), 400

    # Search user by email or by employee code
    user = User.query.filter_by(email=login_identifier).first()
    if not user:
        emp = Employee.query.filter(Employee.employee_id.ilike(login_identifier)).first()
        if emp:
            user = User.query.get(emp.user_id)

    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid Login ID/Email or password'}), 401

    if not user.is_active:
        return jsonify({'error': 'Account is deactivated'}), 403

    if requested_role == 'admin' and user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Use Employee Login for this account'}), 403
    if requested_role == 'employee' and user.role in ('admin', 'hr'):
        return jsonify({'error': 'Use Admin Login for this account'}), 403
    if requested_role == 'admin' and admin_secret:
        saved_secret = AdminSecurity.query.first()
        valid_secret = check_password_hash(saved_secret.secret_hash, admin_secret) if saved_secret else admin_secret == current_app.config['ADMIN_SECRET_KEY']
        if not valid_secret:
            return jsonify({'error': 'Invalid admin secret key'}), 403

    access_token = create_access_token(identity=str(user.id))
    employee = Employee.query.filter_by(user_id=user.id).first()

    if employee:
        now = datetime.utcnow()
        today = now.date()
        session = AttendanceSession(
            employee_id=employee.id,
            date=today,
            login_at=now,
        )
        db.session.add(session)
        attendance = Attendance.query.filter_by(employee_id=employee.id, date=today).first()
        if not attendance:
            attendance = Attendance(employee_id=employee.id, date=today, check_in=now, status='present')
            db.session.add(attendance)
        elif not attendance.check_in or now < attendance.check_in:
            attendance.check_in = now
        db.session.commit()

    return jsonify({
        'access_token': access_token,
        'user': user.to_dict(),
        'employee': employee.to_dict() if employee else None,
    }), 200


@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """Close the current login session and update today's attendance summary."""
    user_id = int(get_jwt_identity())
    employee = Employee.query.filter_by(user_id=user_id).first()
    if employee:
        now = datetime.utcnow()
        session = AttendanceSession.query.filter_by(
            employee_id=employee.id,
            date=now.date(),
            logout_at=None,
        ).order_by(AttendanceSession.login_at.desc()).first()
        if session:
            session.logout_at = now

        attendance = Attendance.query.filter_by(employee_id=employee.id, date=now.date()).first()
        if attendance:
            attendance.check_out = now
            attendance.calculate_work_hours()
            if attendance.work_hours < 4:
                attendance.status = 'half_day'
        db.session.commit()

    return jsonify({'message': 'Logged out successfully'}), 200


@auth_bp.route('/admin-signup', methods=['POST'])
def admin_signup():
    """Register a new Admin user account."""
    data = request.get_json() or {}

    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    first_name = data.get('first_name', '').strip()
    last_name = data.get('last_name', '').strip()
    admin_secret = data.get('admin_secret', '').strip()

    if not email or not password or not first_name or not last_name:
        return jsonify({'error': 'First name, last name, email, and password are required'}), 400

    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email is already registered'}), 409

    # Create admin user
    user = User(email=email, role='admin')
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    # Generate employee ID for admin
    count = Employee.query.count() + 1
    admin_emp_id = f'ADM-{count:03d}'
    while Employee.query.filter_by(employee_id=admin_emp_id).first():
        count += 1
        admin_emp_id = f'ADM-{count:03d}'

    dept = Department.query.first()

    employee = Employee(
        user_id=user.id,
        employee_id=admin_emp_id,
        first_name=first_name,
        last_name=last_name,
        email=email,
        phone=data.get('phone', ''),
        designation=data.get('designation', 'System Administrator'),
        department_id=dept.id if dept else None,
        date_of_joining=datetime.utcnow().date(),
        base_salary=100000.0,
        status='active',
    )
    db.session.add(employee)

    # Optional admin secret key set during signup
    if admin_secret:
        if len(admin_secret) < 8:
            return jsonify({'error': 'Admin secret key must be at least 8 characters'}), 400
        saved_secret = AdminSecurity.query.first()
        if saved_secret:
            saved_secret.secret_hash = generate_password_hash(admin_secret)
        else:
            db.session.add(AdminSecurity(secret_hash=generate_password_hash(admin_secret)))

    db.session.commit()

    access_token = create_access_token(identity=str(user.id))

    return jsonify({
        'message': 'Admin account created successfully',
        'access_token': access_token,
        'user': user.to_dict(),
        'employee': employee.to_dict(),
    }), 201


@auth_bp.route('/admin-secret/status', methods=['GET'])
@jwt_required()
def get_admin_secret_status():
    """Check if an admin secret key has been configured."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user or user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Only Admin or HR can view admin security status'}), 403
    saved_secret = AdminSecurity.query.first()
    return jsonify({'is_set': bool(saved_secret)}), 200


@auth_bp.route('/admin-secret', methods=['PUT'])
@jwt_required()
def set_admin_secret():
    """Let an authenticated admin choose or update a personal secret key."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user or user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Only Admin or HR can update the admin secret'}), 403

    data = request.get_json() or {}
    new_secret = data.get('new_secret', '').strip()
    current_secret = data.get('current_secret', '')
    if len(new_secret) < 8:
        return jsonify({'error': 'Admin secret must be at least 8 characters'}), 400

    saved_secret = AdminSecurity.query.first()
    if saved_secret:
        current_valid = check_password_hash(saved_secret.secret_hash, current_secret) if current_secret else False
        if not current_valid:
            return jsonify({'error': 'Current admin secret is incorrect'}), 403
        saved_secret.secret_hash = generate_password_hash(new_secret)
    else:
        db.session.add(AdminSecurity(secret_hash=generate_password_hash(new_secret)))

    db.session.commit()
    return jsonify({'message': 'Admin secret updated successfully'}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Get the current authenticated user's profile."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    employee = Employee.query.filter_by(user_id=user.id).first()
    return jsonify({
        'user': user.to_dict(),
        'employee': employee.to_dict() if employee else None,
    }), 200


@auth_bp.route('/change-password', methods=['PUT'])
@jwt_required()
def change_password():
    """Change the current user's password."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    data = request.get_json()

    if not user.check_password(data.get('current_password', '')):
        return jsonify({'error': 'Current password is incorrect'}), 400

    user.set_password(data['new_password'])
    db.session.commit()
    return jsonify({'message': 'Password changed successfully'}), 200
