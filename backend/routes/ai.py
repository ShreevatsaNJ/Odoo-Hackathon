from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee
from models.attendance import Attendance
from models.leave import LeaveRequest
from models.payroll import Payroll
from services.ai_service import get_ai_response
from services.attendance_service import get_monthly_summary
from datetime import datetime
from sqlalchemy import func

ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')


@ai_bp.route('/chat', methods=['POST'])
@jwt_required()
def chat():
    """Chat with the Dayflow AI HR Assistant."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    employee = Employee.query.filter_by(user_id=user_id).first()

    data = request.get_json()
    prompt = data.get('message', '')

    if not prompt:
        return jsonify({'error': 'Message is required'}), 400

    # Build context from the employee's data
    context_parts = []

    if employee:
        context_parts.append(f"Employee: {employee.full_name}, ID: {employee.employee_id}")
        context_parts.append(f"Department: {employee.department.name if employee.department else 'N/A'}")
        context_parts.append(f"Role: {user.role}")

        # Attendance summary
        summary = get_monthly_summary(employee.id)
        context_parts.append(
            f"This month's attendance: {summary['present']} days present, "
            f"{summary['late']} late, {summary['absent']} absent, "
            f"{summary['total_work_hours']} total hours"
        )

        # Leave balance
        pending_leaves = LeaveRequest.query.filter_by(
            employee_id=employee.id, status='pending'
        ).count()
        approved_leaves = LeaveRequest.query.filter_by(
            employee_id=employee.id, status='approved'
        ).filter(
            LeaveRequest.start_date >= datetime(datetime.now().year, 1, 1).date()
        ).count()
        context_parts.append(f"Pending leave requests: {pending_leaves}, Approved this year: {approved_leaves}")

        # Latest payroll
        latest_payroll = Payroll.query.filter_by(employee_id=employee.id).order_by(
            Payroll.year.desc(), Payroll.month.desc()
        ).first()
        if latest_payroll:
            context_parts.append(
                f"Latest payroll ({latest_payroll.month}/{latest_payroll.year}): "
                f"Net salary ₹{latest_payroll.net_salary:,.2f}"
            )

    # For admin, add org-wide stats
    if user.role in ('admin', 'hr'):
        total_emp = Employee.query.filter_by(status='active').count()
        context_parts.append(f"Total active employees in organization: {total_emp}")

    context = "\n".join(context_parts)
    response_text = get_ai_response(prompt, context)

    return jsonify({
        'response': response_text,
        'context_used': bool(context_parts),
    }), 200
