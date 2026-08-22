from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee, Department

employees_bp = Blueprint('employees', __name__, url_prefix='/api/employees')


def get_current_employee():
    """Helper to get the current user's employee record."""
    user_id = int(get_jwt_identity())
    return Employee.query.filter_by(user_id=user_id).first()


def is_admin_or_hr():
    """Check if the current user has admin or HR role."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    return user and user.role in ('admin', 'hr')


@employees_bp.route('/', methods=['GET'])
@jwt_required()
def get_employees():
    """Get all employees (admin/HR) or limited list (manager/employee)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)
    search = request.args.get('search', '')
    department_id = request.args.get('department_id', type=int)
    status = request.args.get('status', '')

    query = Employee.query

    if search:
        query = query.filter(
            db.or_(
                Employee.first_name.ilike(f'%{search}%'),
                Employee.last_name.ilike(f'%{search}%'),
                Employee.email.ilike(f'%{search}%'),
                Employee.employee_id.ilike(f'%{search}%'),
            )
        )
    if department_id:
        query = query.filter_by(department_id=department_id)
    if status:
        query = query.filter_by(status=status)

    # Non-admin users only see their team
    if user.role not in ('admin', 'hr'):
        emp = Employee.query.filter_by(user_id=user_id).first()
        if emp and user.role == 'manager':
            query = query.filter(
                db.or_(Employee.manager_id == emp.id, Employee.id == emp.id)
            )
        else:
            query = query.filter_by(user_id=user_id)

    pagination = query.order_by(Employee.first_name).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify({
        'employees': [e.to_summary_dict() for e in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page,
    }), 200


@employees_bp.route('/<int:emp_id>', methods=['GET'])
@jwt_required()
def get_employee(emp_id):
    """Get a single employee's full profile."""
    employee = Employee.query.get_or_404(emp_id)
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr', 'manager') and employee.user_id != user_id:
        return jsonify({'error': 'You can only view your own profile'}), 403
    return jsonify({'employee': employee.to_dict()}), 200


@employees_bp.route('/<int:emp_id>', methods=['PUT'])
@jwt_required()
def update_employee(emp_id):
    """Update an employee's profile. Admin/HR can edit any, employee can edit their own."""
    employee = Employee.query.get_or_404(emp_id)
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    # Authorization: admin/HR or self
    if user.role not in ('admin', 'hr') and employee.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403

    data = request.get_json()
    editable_fields = [
        'first_name', 'last_name', 'phone', 'date_of_birth', 'gender',
        'address', 'profile_image_url', 'personal_email', 'nationality',
        'marital_status', 'bank_account_number', 'bank_name', 'bank_ifsc_code',
        'pan_no', 'uan_no', 'company_name', 'location',
        'about', 'job_love', 'interests', 'skills', 'certifications'
    ]
    admin_fields = [
        'department_id', 'designation', 'manager_id', 'employment_type',
        'status', 'base_salary', 'hra', 'da', 'special_allowance',
        'medical_allowance', 'performance_bonus', 'lta',
        'pf', 'tax', 'insurance', 'other_deductions'
    ]

    for field in editable_fields:
        if field in data:
            setattr(employee, field, data[field])

    if user.role in ('admin', 'hr'):
        for field in admin_fields:
            if field in data:
                setattr(employee, field, data[field])

    db.session.commit()
    return jsonify({'employee': employee.to_dict(), 'message': 'Profile updated'}), 200


@employees_bp.route('/<int:emp_id>', methods=['DELETE'])
@jwt_required()
def delete_employee(emp_id):
    """Soft-delete an employee (set status to terminated). Admin/HR only."""
    if not is_admin_or_hr():
        return jsonify({'error': 'Unauthorized'}), 403

    employee = Employee.query.get_or_404(emp_id)
    employee.status = 'terminated'
    user = User.query.get(employee.user_id)
    if user:
        user.is_active = False
    db.session.commit()
    return jsonify({'message': 'Employee terminated'}), 200


# --- Departments ---

@employees_bp.route('/departments', methods=['GET'])
@jwt_required()
def get_departments():
    """List all departments."""
    departments = Department.query.all()
    return jsonify({'departments': [d.to_dict() for d in departments]}), 200


@employees_bp.route('/departments', methods=['POST'])
@jwt_required()
def create_department():
    """Create a new department. Admin/HR only."""
    if not is_admin_or_hr():
        return jsonify({'error': 'Unauthorized'}), 403

    data = request.get_json()
    if Department.query.filter_by(name=data.get('name')).first():
        return jsonify({'error': 'Department already exists'}), 409

    dept = Department(name=data['name'], description=data.get('description', ''))
    db.session.add(dept)
    db.session.commit()
    return jsonify({'department': dept.to_dict(), 'message': 'Department created'}), 201
