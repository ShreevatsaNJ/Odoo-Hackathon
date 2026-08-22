from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee
from models.payroll import Payroll
from datetime import datetime

payroll_bp = Blueprint('payroll', __name__, url_prefix='/api/payroll')


@payroll_bp.route('/generate', methods=['POST'])
@jwt_required()
def generate_payroll():
    """Generate payroll for an employee for a given month/year. Admin/HR only."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Unauthorized'}), 403

    data = request.get_json()
    employee_id = data.get('employee_id')
    month = data.get('month', datetime.now().month)
    year = data.get('year', datetime.now().year)

    employee = Employee.query.get_or_404(employee_id)

    # Check if payroll already exists
    existing = Payroll.query.filter_by(
        employee_id=employee_id, month=month, year=year
    ).first()
    if existing:
        return jsonify({'error': 'Payroll already generated for this period', 'payroll': existing.to_dict()}), 409

    base = employee.base_salary
    payroll = Payroll(
        employee_id=employee.id,
        month=month,
        year=year,
        base_salary=base,
        hra=round(base * 0.20, 2),
        da=round(base * 0.10, 2),
        overtime_pay=data.get('overtime_pay', 0),
        bonuses=data.get('bonuses', 0),
        pf=round(base * 0.12, 2),
        tax=round(base * 0.10, 2),
        insurance=data.get('insurance', 500),
        other_deductions=data.get('other_deductions', 0),
    )
    payroll.calculate_totals()
    db.session.add(payroll)
    db.session.commit()

    return jsonify({'payroll': payroll.to_dict(), 'message': 'Payroll generated'}), 201


@payroll_bp.route('/bulk-generate', methods=['POST'])
@jwt_required()
def bulk_generate_payroll():
    """Generate payroll for all active employees. Admin/HR only."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Unauthorized'}), 403

    data = request.get_json() or {}
    month = data.get('month', datetime.now().month)
    year = data.get('year', datetime.now().year)

    employees = Employee.query.filter_by(status='active').all()
    generated = 0
    skipped = 0

    for emp in employees:
        existing = Payroll.query.filter_by(
            employee_id=emp.id, month=month, year=year
        ).first()
        if existing:
            skipped += 1
            continue

        base = emp.base_salary
        payroll = Payroll(
            employee_id=emp.id,
            month=month,
            year=year,
            base_salary=base,
            hra=round(base * 0.20, 2),
            da=round(base * 0.10, 2),
            pf=round(base * 0.12, 2),
            tax=round(base * 0.10, 2),
            insurance=500,
        )
        payroll.calculate_totals()
        db.session.add(payroll)
        generated += 1

    db.session.commit()
    return jsonify({
        'message': f'Payroll generated for {generated} employees, {skipped} skipped (already exists)',
        'generated': generated,
        'skipped': skipped,
    }), 201


@payroll_bp.route('/', methods=['GET'])
@jwt_required()
def get_payroll():
    """Get payroll records with filters."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)

    month = request.args.get('month', type=int)
    year = request.args.get('year', type=int)
    employee_id = request.args.get('employee_id', type=int)
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 20, type=int)

    query = Payroll.query

    if user.role not in ('admin', 'hr'):
        emp = Employee.query.filter_by(user_id=user_id).first()
        query = query.filter_by(employee_id=emp.id)
    elif employee_id:
        query = query.filter_by(employee_id=employee_id)

    if month:
        query = query.filter_by(month=month)
    if year:
        query = query.filter_by(year=year)

    pagination = query.order_by(Payroll.year.desc(), Payroll.month.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify({
        'payroll_records': [p.to_dict() for p in pagination.items],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': page,
    }), 200


@payroll_bp.route('/<int:payroll_id>/process', methods=['PUT'])
@jwt_required()
def process_payroll(payroll_id):
    """Mark payroll as processed/paid. Admin/HR only."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    if user.role not in ('admin', 'hr'):
        return jsonify({'error': 'Unauthorized'}), 403

    payroll = Payroll.query.get_or_404(payroll_id)
    data = request.get_json() or {}
    new_status = data.get('status', 'processed')

    if new_status not in ('processed', 'paid'):
        return jsonify({'error': 'Invalid status'}), 400

    payroll.status = new_status
    if new_status == 'paid':
        payroll.payment_date = datetime.now().date()

    db.session.commit()
    return jsonify({'payroll': payroll.to_dict(), 'message': f'Payroll marked as {new_status}'}), 200
