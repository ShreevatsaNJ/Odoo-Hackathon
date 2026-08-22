from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


@auth_bp.route('/register', methods=['POST'])
def register():
    """Register a new user and create an employee profile."""
    data = request.get_json()

    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Email and password are required'}), 400

    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409

    user = User(
        email=data['email'],
        role=data.get('role', 'employee')
    )
    user.set_password(data['password'])
    db.session.add(user)
    db.session.flush()  # Get the user ID

    # Generate Odoo India Employee Code format: OI + FN[:2] + LN[:2] + YEAR + SERIAL
    fn = (data.get('first_name') or 'EM')[:2].upper().ljust(2, 'X')
    ln = (data.get('last_name') or 'PL')[:2].upper().ljust(2, 'X')
    year = datetime.now().year
    count_this_year = Employee.query.count() + 1
    generated_emp_code = f"OI{fn}{ln}{year}{count_this_year:04d}"

    wage = float(data.get('base_salary', 50000.0))
    basic = round(wage * 0.50, 2)
    hra = round(basic * 0.50, 2)
    perf_bonus = round(basic * 0.0833, 2)
    lta = round(basic * 0.0833, 2)
    std_allowance = 4167.00
    fixed_allowance = max(0.0, round(wage - (basic + hra + perf_bonus + lta + std_allowance), 2))

    employee = Employee(
        user_id=user.id,
        employee_id=generated_emp_code,
        first_name=data.get('first_name', ''),
        last_name=data.get('last_name', ''),
        email=data['email'],
        phone=data.get('phone', ''),
        department_id=data.get('department_id'),
        designation=data.get('designation', ''),
        date_of_joining=data.get('date_of_joining', datetime.now().date()),
        base_salary=wage,
        hra=hra,
        performance_bonus=perf_bonus,
        lta=lta,
        special_allowance=fixed_allowance,
    )
    db.session.add(employee)
    db.session.commit()

    access_token = create_access_token(identity=str(user.id))
    return jsonify({
        'message': 'Registration successful',
        'access_token': access_token,
        'user': user.to_dict(),
        'employee': employee.to_dict(),
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    """Authenticate a user and return a JWT token (supports email or Employee Login ID)."""
    data = request.get_json()

    login_identifier = data.get('email') or data.get('login_id')
    password = data.get('password')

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

    access_token = create_access_token(identity=str(user.id))
    employee = Employee.query.filter_by(user_id=user.id).first()

    return jsonify({
        'access_token': access_token,
        'user': user.to_dict(),
        'employee': employee.to_dict() if employee else None,
    }), 200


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
