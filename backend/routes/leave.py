from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee
from models.leave import LeaveType, LeaveRequest
from datetime import datetime

leave_bp = Blueprint('leave', __name__, url_prefix='/api/leave')


@leave_bp.route('/types', methods=['GET'])
@jwt_required()
def get_leave_types():
    """List all available leave types."""
    types = LeaveType.query.all()
    return jsonify({'leave_types': [t.to_dict() for t in types]}), 200


@leave_bp.route('/types', methods=['POST'])
@jwt_required()
def create_leave_type():
    """Create a new leave type. Admin/HR only."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Unauthorized'}), 403

    data = request.get_json()
    lt = LeaveType(
        name=data['name'],
        description=data.get('description', ''),
        max_days_per_year=data.get('max_days_per_year', 12),
        is_paid=data.get('is_paid', True),
    )
    db.session.add(lt)
    db.session.commit()
    return jsonify({'leave_type': lt.to_dict()}), 201


@leave_bp.route('/request', methods=['POST'])
@jwt_required()
def create_leave_request():
    """Submit a new leave request."""
    user_id = int(get_jwt_identity())
    employee = Employee.query.filter_by(user_id=user_id).first()
    if not employee:
        return jsonify({'error': 'Employee profile not found'}), 404

    data = request.get_json()
    start = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
    end = datetime.strptime(data['end_date'], '%Y-%m-%d').date()
    total_days = (end - start).days + 1

    if total_days <= 0:
        return jsonify({'error': 'End date must be after start date'}), 400

    # Check for overlapping requests
    overlapping = LeaveRequest.query.filter(
        LeaveRequest.employee_id == employee.id,
        LeaveRequest.status.in_(['pending', 'approved']),
        LeaveRequest.start_date <= end,
        LeaveRequest.end_date >= start,
    ).first()

    if overlapping:
        return jsonify({'error': 'You have an overlapping leave request'}), 400

    leave_req = LeaveRequest(
        employee_id=employee.id,
        leave_type_id=data['leave_type_id'],
        start_date=start,
        end_date=end,
        total_days=total_days,
        reason=data.get('reason', ''),
        attachment_url=data.get('attachment_url'),
    )
    db.session.add(leave_req)

    db.session.commit()
    return jsonify({'leave_request': leave_req.to_dict(), 'message': 'Leave request submitted'}), 201


@leave_bp.route('/requests', methods=['GET'])
@jwt_required()
def get_leave_requests():
    """Get leave requests. Admins see all, employees see their own."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    status_filter = request.args.get('status', '')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)

    query = LeaveRequest.query

    if user.role not in ('admin', 'hr', 'manager'):
        emp = Employee.query.filter_by(user_id=user_id).first()
        query = query.filter_by(employee_id=emp.id)
    elif user.role == 'manager':
        emp = Employee.query.filter_by(user_id=user_id).first()
        team_ids = [r.id for r in Employee.query.filter_by(manager_id=emp.id).all()]
        team_ids.append(emp.id)
        query = query.filter(LeaveRequest.employee_id.in_(team_ids))

    if status_filter:
        query = query.filter_by(status=status_filter)

    pagination = query.order_by(LeaveRequest.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify({
        'leave_requests': [lr.to_dict() for lr in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page,
    }), 200


@leave_bp.route('/requests/<int:req_id>/approve', methods=['PUT'])
@jwt_required()
def approve_leave(req_id):
    """Approve a leave request. Admin/HR/Manager only."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr', 'manager'):
        return jsonify({'error': 'Unauthorized'}), 403

    leave_req = LeaveRequest.query.get_or_404(req_id)
    if leave_req.status != 'pending':
        return jsonify({'error': 'Can only approve pending requests'}), 400

    approver = Employee.query.filter_by(user_id=user_id).first()
    leave_req.status = 'approved'
    leave_req.approved_by = approver.id if approver else None

    db.session.commit()

    return jsonify({'leave_request': leave_req.to_dict(), 'message': 'Leave approved'}), 200


@leave_bp.route('/requests/<int:req_id>/reject', methods=['PUT'])
@jwt_required()
def reject_leave(req_id):
    """Reject a leave request with an optional reason. Admin/HR/Manager only."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr', 'manager'):
        return jsonify({'error': 'Unauthorized'}), 403

    leave_req = LeaveRequest.query.get_or_404(req_id)
    if leave_req.status != 'pending':
        return jsonify({'error': 'Can only reject pending requests'}), 400

    data = request.get_json() or {}
    leave_req.status = 'rejected'
    leave_req.rejection_reason = data.get('Your leave is Rejected', '')

    db.session.commit()

    return jsonify({'leave_request': leave_req.to_dict(), 'message': 'Leave rejected'}), 200


@leave_bp.route('/balance', methods=['GET'])
@jwt_required()
def get_leave_balance():
    """Get leave balance for an employee.
    Admins/HR/managers can pass ?employee_id=<id> to view another employee's balance.
    Optional ?year=<year> filters by calendar year. If omitted, counts all approved leaves.
    """
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    # Allow admins to query any employee's balance
    target_employee_id = request.args.get('employee_id', type=int)
    if target_employee_id and user.role in ('admin', 'hr', 'manager'):
        employee = Employee.query.get(target_employee_id)
    else:
        employee = Employee.query.filter_by(user_id=user_id).first()

    if not employee:
        return jsonify({'error': 'Employee profile not found'}), 404

    year = request.args.get('year', type=int)
    leave_types = LeaveType.query.all()
    balances = []

    for lt in leave_types:
        query = db.session.query(db.func.coalesce(db.func.sum(LeaveRequest.total_days), 0)).filter(
            LeaveRequest.employee_id == employee.id,
            LeaveRequest.leave_type_id == lt.id,
            LeaveRequest.status == 'approved',
        )
        if year:
            query = query.filter(db.extract('year', LeaveRequest.start_date) == year)
        
        used = query.scalar() or 0

        balances.append({
            'leave_type': lt.to_dict(),
            'total_allowed': lt.max_days_per_year,
            'used': float(used),
            'remaining': max(0.0, float(lt.max_days_per_year) - float(used)),
        })

    return jsonify({'balances': balances, 'employee_name': employee.full_name}), 200
