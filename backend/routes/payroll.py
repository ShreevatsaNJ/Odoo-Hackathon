from flask import Blueprint, request, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.user import User
from models.employee import Employee
from models.payroll import Payroll
from datetime import datetime
from services.payslip_pdf import generate_payslip_pdf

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

    base = float(employee.base_salary or 0.0)
    hra = float(data.get('hra', employee.hra if employee.hra else round(base * 0.20, 2)))
    da = float(data.get('da', employee.da if employee.da else round(base * 0.10, 2)))
    overtime_pay = float(data.get('overtime_pay', 0.0))
    bonuses = float(data.get('bonuses', employee.performance_bonus or 0.0))
    pf = float(data.get('pf', employee.pf if employee.pf else round(base * 0.12, 2)))
    tax = float(data.get('tax', employee.tax if employee.tax else round(base * 0.10, 2)))
    insurance = float(data.get('insurance', employee.insurance if employee.insurance else 500.0))
    other_deductions = float(data.get('other_deductions', employee.other_deductions or 0.0))

    payroll = Payroll(
        employee_id=employee.id,
        month=month,
        year=year,
        base_salary=base,
        hra=hra,
        da=da,
        overtime_pay=overtime_pay,
        bonuses=bonuses,
        pf=pf,
        tax=tax,
        insurance=insurance,
        other_deductions=other_deductions,
    )
    payroll.calculate_totals()
    db.session.add(payroll)
    db.session.commit()

    return jsonify({'payroll': payroll.to_dict(), 'message': 'Payroll generated'}), 201


@payroll_bp.route('/bulk-generate', methods=['POST'])
@jwt_required()
def bulk_generate_payroll():
    """Generate payroll for all active employees using assigned allowances & deductions."""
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

        base = float(emp.base_salary or 0.0)
        hra = float(emp.hra if emp.hra else round(base * 0.20, 2))
        da = float(emp.da if emp.da else round(base * 0.10, 2))
        bonuses = float(emp.performance_bonus or 0.0)
        pf = float(emp.pf if emp.pf else round(base * 0.12, 2))
        tax = float(emp.tax if emp.tax else round(base * 0.10, 2))
        insurance = float(emp.insurance if emp.insurance else 500.0)
        other_deductions = float(emp.other_deductions or 0.0)

        payroll = Payroll(
            employee_id=emp.id,
            month=month,
            year=year,
            base_salary=base,
            hra=hra,
            da=da,
            overtime_pay=0.0,
            bonuses=bonuses,
            pf=pf,
            tax=tax,
            insurance=insurance,
            other_deductions=other_deductions,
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
        if not emp:
            return jsonify({'payroll_records': [], 'total': 0, 'pages': 0, 'current_page': page}), 200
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


@payroll_bp.route('/<int:payroll_id>/payslip', methods=['GET'])
@jwt_required()
def download_payslip(payroll_id):
    """Download ReportLab-generated PDF salary slip. Accessible to Employee and Admin."""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    payroll = Payroll.query.get_or_404(payroll_id)
    employee = Employee.query.get(payroll.employee_id)

    # Security check: only allow own payslip unless admin/HR
    if user.role not in ('admin', 'hr'):
        curr_emp = Employee.query.filter_by(user_id=user_id).first()
        if not curr_emp or curr_emp.id != payroll.employee_id:
            return jsonify({'error': 'Unauthorized to view this payslip'}), 403

    pdf_buffer = generate_payslip_pdf(payroll, employee)
    emp_code = employee.employee_id if employee else f"EMP{payroll.employee_id}"
    months = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    m_name = months[payroll.month] if 1 <= payroll.month <= 12 else str(payroll.month)
    filename = f"Payslip_{emp_code}_{m_name}_{payroll.year}.pdf"

    return send_file(
        pdf_buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=filename
    )
