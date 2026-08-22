import io
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT


def generate_payslip_pdf(payroll, employee):
    """
    Generate a professional, high-fidelity PDF salary slip using ReportLab.
    Returns a BytesIO buffer containing the PDF bytes.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()

    # Custom typography styles
    primary_color = colors.HexColor('#059669')  # Emerald
    dark_color = colors.HexColor('#0f172a')     # Slate 900
    muted_color = colors.HexColor('#64748b')    # Slate 500
    light_bg = colors.HexColor('#f8fafc')       # Slate 50
    border_color = colors.HexColor('#cbd5e1')   # Slate 300
    highlight_bg = colors.HexColor('#ecfdf5')   # Emerald 50

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=primary_color,
        alignment=TA_LEFT
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=muted_color,
        alignment=TA_LEFT
    )

    header_right_style = ParagraphStyle(
        'HeaderRight',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=dark_color,
        alignment=TA_RIGHT
    )

    header_sub_right = ParagraphStyle(
        'HeaderSubRight',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=muted_color,
        alignment=TA_RIGHT
    )

    cell_label = ParagraphStyle(
        'CellLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=muted_color
    )

    cell_value = ParagraphStyle(
        'CellValue',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=dark_color
    )

    tbl_header = ParagraphStyle(
        'TblHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=12,
        textColor=colors.white
    )

    tbl_row_label = ParagraphStyle(
        'TblRowLabel',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=dark_color
    )

    tbl_row_val = ParagraphStyle(
        'TblRowVal',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=dark_color,
        alignment=TA_RIGHT
    )

    tbl_total_label = ParagraphStyle(
        'TblTotalLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=dark_color
    )

    tbl_total_val = ParagraphStyle(
        'TblTotalVal',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=dark_color,
        alignment=TA_RIGHT
    )

    footer_style = ParagraphStyle(
        'FooterStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=10,
        textColor=muted_color,
        alignment=TA_CENTER
    )

    months = ['', 'January', 'February', 'March', 'April', 'May', 'June',
              'July', 'August', 'September', 'October', 'November', 'December']
    month_name = months[payroll.month] if 1 <= payroll.month <= 12 else str(payroll.month)

    story = []

    # 1. Top Header Banner
    header_data = [
        [
            Paragraph("<b>WorkSphere</b>", title_style),
            Paragraph(f"<b>SALARY SLIP</b>", header_right_style)
        ],
        [
            Paragraph("360° Workforce Management Ecosystem", subtitle_style),
            Paragraph(f"Period: <b>{month_name} {payroll.year}</b>", header_sub_right)
        ]
    ]
    header_table = Table(header_data, colWidths=[280, 260])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
        ('TOPPADDING', (0, 0), (-1, -1), 2),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=1.5, color=primary_color, spaceBefore=4, spaceAfter=14))

    # 2. Employee Summary Info Box
    emp_code = employee.employee_id if employee else f"EMP-{payroll.employee_id:03d}"
    emp_name = employee.full_name if employee else (payroll.employee_name or "N/A")
    dept_name = employee.department.name if (employee and employee.department) else "General"
    designation = employee.designation if employee else "Staff"
    doj = employee.date_of_joining.strftime("%d %b %Y") if (employee and employee.date_of_joining) else "N/A"
    
    bank_name = (employee.bank_name or "N/A") if employee else "N/A"
    bank_acc = (employee.bank_account_number or "N/A") if employee else "N/A"
    bank_ifsc = (employee.bank_ifsc_code or "N/A") if employee else "N/A"
    pay_date = payroll.payment_date.strftime("%d %b %Y") if payroll.payment_date else datetime.now().strftime("%d %b %Y")
    status_str = (payroll.status or "draft").upper()

    info_data = [
        [
            Paragraph("Employee Name", cell_label),
            Paragraph(f"<b>{emp_name}</b>", cell_value),
            Paragraph("Bank Name", cell_label),
            Paragraph(bank_name, cell_value),
        ],
        [
            Paragraph("Employee ID", cell_label),
            Paragraph(emp_code, cell_value),
            Paragraph("Account No.", cell_label),
            Paragraph(bank_acc, cell_value),
        ],
        [
            Paragraph("Designation", cell_label),
            Paragraph(designation, cell_value),
            Paragraph("IFSC Code", cell_label),
            Paragraph(bank_ifsc, cell_value),
        ],
        [
            Paragraph("Department", cell_label),
            Paragraph(dept_name, cell_value),
            Paragraph("Payment Date", cell_label),
            Paragraph(pay_date, cell_value),
        ],
        [
            Paragraph("Date of Joining", cell_label),
            Paragraph(doj, cell_value),
            Paragraph("Status", cell_label),
            Paragraph(f"<b>{status_str}</b>", cell_value),
        ],
    ]

    info_table = Table(info_data, colWidths=[95, 175, 95, 175])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), light_bg),
        ('BOX', (0, 0), (-1, -1), 1, border_color),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 16))

    # 3. Earnings & Deductions Breakdown Table
    earnings_items = [
        ("Basic Base Salary", payroll.base_salary or 0.0),
        ("House Rent Allowance (HRA)", payroll.hra or 0.0),
        ("Dearness Allowance (DA)", payroll.da or 0.0),
        ("Overtime Pay", payroll.overtime_pay or 0.0),
        ("Bonuses / Incentives", payroll.bonuses or 0.0),
    ]

    deductions_items = [
        ("Provident Fund (PF)", payroll.pf or 0.0),
        ("Professional Tax / TDS", payroll.tax or 0.0),
        ("Health & Life Insurance", payroll.insurance or 0.0),
        ("Other Deductions", payroll.other_deductions or 0.0),
        ("", None),  # Padding line for alignment
    ]

    breakdown_data = [
        [
            Paragraph("<b>EARNINGS (ADDITIONS)</b>", tbl_header),
            Paragraph("<b>AMOUNT (INR)</b>", tbl_header),
            Paragraph("<b>DEDUCTIONS</b>", tbl_header),
            Paragraph("<b>AMOUNT (INR)</b>", tbl_header),
        ]
    ]

    for (e_name, e_val), (d_name, d_val) in zip(earnings_items, deductions_items):
        breakdown_data.append([
            Paragraph(e_name, tbl_row_label) if e_name else Paragraph("", tbl_row_label),
            Paragraph(f"Rs. {e_val:,.2f}", tbl_row_val) if e_val is not None else Paragraph("", tbl_row_val),
            Paragraph(d_name, tbl_row_label) if d_name else Paragraph("", tbl_row_label),
            Paragraph(f"Rs. {d_val:,.2f}", tbl_row_val) if d_val is not None else Paragraph("", tbl_row_val),
        ])

    # Totals row
    tot_earn = payroll.total_earnings or 0.0
    tot_ded = payroll.total_deductions or 0.0
    breakdown_data.append([
        Paragraph("<b>Total Gross Earnings</b>", tbl_total_label),
        Paragraph(f"<b>Rs. {tot_earn:,.2f}</b>", tbl_total_val),
        Paragraph("<b>Total Deductions</b>", tbl_total_label),
        Paragraph(f"<b>Rs. {tot_ded:,.2f}</b>", tbl_total_val),
    ])

    breakdown_table = Table(breakdown_data, colWidths=[175, 95, 175, 95])
    breakdown_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (1, 0), primary_color),
        ('BACKGROUND', (2, 0), (3, 0), colors.HexColor('#0d9488')),  # Teal
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
        ('BOX', (0, 0), (-1, -1), 1, border_color),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#f1f5f9')),
        ('LINEABOVE', (0, -1), (-1, -1), 1, border_color),
    ]))
    story.append(breakdown_table)
    story.append(Spacer(1, 16))

    # 4. Net Salary Highlight Box
    net_val = payroll.net_salary or (tot_earn - tot_ded)
    net_box_data = [
        [
            Paragraph("<b>NET TAKE-HOME SALARY</b>", ParagraphStyle(
                'NetTitle',
                parent=styles['Normal'],
                fontName='Helvetica-Bold',
                fontSize=11,
                textColor=colors.HexColor('#065f46')
            )),
            Paragraph(f"<b>Rs. {net_val:,.2f}</b>", ParagraphStyle(
                'NetAmount',
                parent=styles['Normal'],
                fontName='Helvetica-Bold',
                fontSize=16,
                leading=19,
                textColor=colors.HexColor('#047857'),
                alignment=TA_RIGHT
            ))
        ],
        [
            Paragraph("Total Earnings minus Total Statutory & Voluntary Deductions", ParagraphStyle(
                'NetSub',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=8.5,
                textColor=colors.HexColor('#047857')
            )),
            Paragraph(f"Status: <b>{status_str}</b>", ParagraphStyle(
                'NetStatus',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=8.5,
                textColor=colors.HexColor('#047857'),
                alignment=TA_RIGHT
            ))
        ]
    ]

    net_table = Table(net_box_data, colWidths=[340, 200])
    net_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), highlight_bg),
        ('BOX', (0, 0), (-1, -1), 1.5, primary_color),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('LEFTPADDING', (0, 0), (-1, -1), 12),
        ('RIGHTPADDING', (0, 0), (-1, -1), 12),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    story.append(net_table)
    story.append(Spacer(1, 30))

    # 5. Sign-off / Confidentiality Footer
    story.append(HRFlowable(width="100%", thickness=0.5, color=border_color, spaceBefore=8, spaceAfter=8))
    story.append(Paragraph(
        "<i>This is a computer-generated salary slip and does not require a physical signature. "
        "Generated via WorkSphere HRMS Platform. Confidential & Proprietary.</i>",
        footer_style
    ))

    doc.build(story)
    buffer.seek(0)
    return buffer
