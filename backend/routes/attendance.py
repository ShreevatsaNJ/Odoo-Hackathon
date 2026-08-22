from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee
from models.attendance import Attendance
from models.attendance_session import AttendanceSession
from datetime import datetime, date, timezone, timedelta

IST = timezone(timedelta(hours=5, minutes=30))

attendance_bp = Blueprint('attendance', __name__, url_prefix='/api/attendance')


@attendance_bp.route('/check-in', methods=['POST'])
@jwt_required()
def check_in():
    """Record employee check-in for today."""
    user_id = int(get_jwt_identity())
    employee = Employee.query.filter_by(user_id=user_id).first()
    if not employee:
        return jsonify({'error': 'Employee profile not found'}), 404

    today = date.today()
    existing = Attendance.query.filter_by(employee_id=employee.id, date=today).first()
    if existing and existing.check_in:
        return jsonify({'error': 'Already checked in today', 'attendance': existing.to_dict()}), 400

    if existing:
        existing.check_in = datetime.now(IST)
        existing.status = 'present'
    else:
        existing = Attendance(
            employee_id=employee.id,
            date=today,
            check_in=datetime.now(IST),
            status='present'
        )
        db.session.add(existing)

    # Late if after 9:30 AM IST
    now_ist = datetime.now(IST)
    if now_ist.hour > 9 or (now_ist.hour == 9 and now_ist.minute > 30):
        existing.status = 'late'

    db.session.commit()
    return jsonify({'message': 'Checked in successfully', 'attendance': existing.to_dict()}), 200


@attendance_bp.route('/check-out', methods=['POST'])
@jwt_required()
def check_out():
    """Record employee check-out for today."""
    user_id = int(get_jwt_identity())
    employee = Employee.query.filter_by(user_id=user_id).first()
    if not employee:
        return jsonify({'error': 'Employee profile not found'}), 404

    today = date.today()
    record = Attendance.query.filter_by(employee_id=employee.id, date=today).first()
    if not record or not record.check_in:
        return jsonify({'error': 'No check-in record found for today'}), 400

    if record.check_out:
        return jsonify({'error': 'Already checked out today'}), 400

    record.check_out = datetime.now(IST)
    record.calculate_work_hours()

    # Mark half-day if under 4 hours
    if record.work_hours < 4:
        record.status = 'half_day'

    db.session.commit()
    return jsonify({'message': 'Checked out successfully', 'attendance': record.to_dict()}), 200


@attendance_bp.route('/today', methods=['GET'])
@jwt_required()
def get_today_attendance():
    """Get today's attendance record for the current employee."""
    user_id = int(get_jwt_identity())
    employee = Employee.query.filter_by(user_id=user_id).first()
    if not employee:
        return jsonify({'error': 'Employee profile not found'}), 404

    record = Attendance.query.filter_by(employee_id=employee.id, date=date.today()).first()
    sessions = AttendanceSession.query.filter_by(
        employee_id=employee.id, date=date.today()
    ).order_by(AttendanceSession.login_at.asc()).all()
    return jsonify({
        'attendance': record.to_dict() if record else None,
        'sessions': [session.to_dict() for session in sessions],
    }), 200


@attendance_bp.route('/history', methods=['GET'])
@jwt_required()
def get_attendance_history():
    """Get attendance history with optional filters."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    employee_id = request.args.get('employee_id', type=int)
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 30, type=int)

    query = Attendance.query

    # Non-admin can only see their own
    if user.role not in ('admin', 'hr', 'manager'):
        emp = Employee.query.filter_by(user_id=user_id).first()
        query = query.filter_by(employee_id=emp.id)
    elif employee_id:
        query = query.filter_by(employee_id=employee_id)

    if start_date:
        query = query.filter(Attendance.date >= start_date)
    if end_date:
        query = query.filter(Attendance.date <= end_date)

    pagination = query.order_by(Attendance.date.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify({
        'records': [r.to_dict() for r in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page,
    }), 200


@attendance_bp.route('/team-today', methods=['GET'])
@jwt_required()
def get_team_today():
    """Get today's attendance for the entire team (admin/HR/manager)."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    if user.role not in ('admin', 'hr', 'manager'):
        return jsonify({'error': 'Unauthorized'}), 403

    today = date.today()
    records = db.session.query(Attendance, Employee).join(
        Employee, Attendance.employee_id == Employee.id
    ).filter(Attendance.date == today).all()

    result = []
    for attendance, employee in records:
        entry = attendance.to_dict()
        entry['employee_name'] = employee.full_name
        entry['employee_code'] = employee.employee_id
        sessions = AttendanceSession.query.filter_by(
            employee_id=employee.id, date=today
        ).order_by(AttendanceSession.login_at.asc()).all()
        entry['sessions'] = [session.to_dict() for session in sessions]
        entry['logout_count'] = sum(1 for session in sessions if session.logout_at)
        result.append(entry)

    total_employees = Employee.query.filter_by(status='active').count()
    present_count = len([r for r in result if r['status'] in ('present', 'late')])

    return jsonify({
        'records': result,
        'summary': {
            'total_employees': total_employees,
            'present': present_count,
            'absent': total_employees - present_count,
        }
    }), 200
