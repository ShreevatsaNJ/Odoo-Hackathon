from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee, Department
from models.attendance import Attendance
from models.leave import LeaveRequest
from models.payroll import Payroll
from datetime import date, datetime, timedelta
from sqlalchemy import func, extract

analytics_bp = Blueprint('analytics', __name__, url_prefix='/api/analytics')


@analytics_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard_stats():
    """Get top-level dashboard statistics. Admin/HR only."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Unauthorized'}), 403

    today = date.today()
    current_month = today.month
    current_year = today.year

    total_employees = Employee.query.filter_by(status='active').count()
    present_today = Attendance.query.filter(
        Attendance.date == today,
        Attendance.status.in_(['present', 'late'])
    ).count()
    on_leave = LeaveRequest.query.filter(
        LeaveRequest.status == 'approved',
        LeaveRequest.start_date <= today,
        LeaveRequest.end_date >= today,
    ).count()
    pending_leaves = LeaveRequest.query.filter_by(status='pending').count()

    # Monthly payroll cost
    monthly_payroll = db.session.query(
        func.coalesce(func.sum(Payroll.net_salary), 0)
    ).filter_by(month=current_month, year=current_year).scalar()

    # Department headcount
    dept_stats = db.session.query(
        Department.name,
        func.count(Employee.id)
    ).join(Employee, Employee.department_id == Department.id).filter(
        Employee.status == 'active'
    ).group_by(Department.name).all()

    return jsonify({
        'total_employees': total_employees,
        'present_today': present_today,
        'absent_today': total_employees - present_today,
        'on_leave': on_leave,
        'pending_leave_requests': pending_leaves,
        'monthly_payroll': float(monthly_payroll),
        'department_stats': [{'name': name, 'count': count} for name, count in dept_stats],
    }), 200


@analytics_bp.route('/attendance-trend', methods=['GET'])
@jwt_required()
def attendance_trend():
    """Get daily attendance count for the last 30 days."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Unauthorized'}), 403

    end_date = date.today()
    start_date = end_date - timedelta(days=30)

    daily = db.session.query(
        Attendance.date,
        func.count(Attendance.id)
    ).filter(
        Attendance.date >= start_date,
        Attendance.date <= end_date,
        Attendance.status.in_(['present', 'late'])
    ).group_by(Attendance.date).order_by(Attendance.date).all()

    return jsonify({
        'trend': [{'date': d.isoformat(), 'count': c} for d, c in daily]
    }), 200


@analytics_bp.route('/leave-summary', methods=['GET'])
@jwt_required()
def leave_summary():
    """Summary of leave requests by type and status for the current year."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Unauthorized'}), 403

    current_year = datetime.now().year

    by_status = db.session.query(
        LeaveRequest.status,
        func.count(LeaveRequest.id),
        func.coalesce(func.sum(LeaveRequest.total_days), 0)
    ).filter(
        extract('year', LeaveRequest.start_date) == current_year
    ).group_by(LeaveRequest.status).all()

    return jsonify({
        'leave_summary': [
            {'status': status, 'count': count, 'total_days': float(days)}
            for status, count, days in by_status
        ]
    }), 200
