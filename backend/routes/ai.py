from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee
from models.attendance import Attendance
from models.leave import LeaveRequest
from models.payroll import Payroll
from services.ai_service import get_ai_response, set_custom_gemini_key
from services.attendance_service import get_monthly_summary
from datetime import datetime

ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')


@ai_bp.route('/set-key', methods=['POST'])
@jwt_required()
def set_key():
    """Update runtime Gemini API key."""
    data = request.get_json() or {}
    key = data.get('api_key', '').strip()
    if not key:
        return jsonify({'error': 'API key is required'}), 400
    set_custom_gemini_key(key)
    return jsonify({'message': 'Gemini API key updated successfully'}), 200


@ai_bp.route('/chat', methods=['POST'])
@jwt_required()
def chat():
    """Chat with the WorkSphere AI HR Assistant."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    employee = Employee.query.filter_by(user_id=user_id).first()

    data = request.get_json() or {}
    prompt = data.get('message', '')
    api_key_override = data.get('api_key') or request.headers.get('X-Gemini-Key')

    if not prompt:
        return jsonify({'error': 'Message is required'}), 400

    # Build rich context from the employee's data
    context_parts = []

    if employee:
        context_parts.append(f"Employee Name: {employee.full_name}, ID: {employee.employee_id}")
        context_parts.append(f"Designation: {employee.designation or 'Staff'}, Department: {employee.department.name if employee.department else 'N/A'}")
        context_parts.append(f"Base Salary: ₹{employee.base_salary:,.2f}")

        # Attendance summary
        summary = get_monthly_summary(employee.id)
        context_parts.append(
            f"This Month Attendance: {summary['present']} days present, "
            f"{summary['late']} days late, {summary['absent']} days absent, "
            f"{summary['total_work_hours']} total hours worked"
        )

        # Leave balance
        pending_leaves = LeaveRequest.query.filter_by(
            employee_id=employee.id, status='pending'
        ).count()
        approved_leaves = LeaveRequest.query.filter_by(
            employee_id=employee.id, status='approved'
        ).count()
        context_parts.append(f"Pending Leave Requests: {pending_leaves}, Approved Leaves: {approved_leaves}")

        # Latest payroll
        latest_payroll = Payroll.query.filter_by(employee_id=employee.id).order_by(
            Payroll.year.desc(), Payroll.month.desc()
        ).first()
        if latest_payroll:
            context_parts.append(
                f"Latest Payroll ({latest_payroll.month}/{latest_payroll.year}): "
                f"Gross Earnings ₹{latest_payroll.total_earnings:,.2f}, "
                f"Deductions ₹{latest_payroll.total_deductions:,.2f}, "
                f"Net Salary ₹{latest_payroll.net_salary:,.2f}, Status: {latest_payroll.status}"
            )

    # For admin, add org-wide stats
    if user.role in ('admin', 'hr'):
        total_emp = Employee.query.filter_by(status='active').count()
        context_parts.append(f"Total active employees in organization: {total_emp}")

    context = "\n".join(context_parts)
    response_text = get_ai_response(prompt, context, api_key_override=api_key_override)

    return jsonify({
        'response': response_text,
        'context_used': bool(context_parts),
    }), 200
