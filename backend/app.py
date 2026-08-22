import os
from flask import Flask, abort, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from config import config
from models import db


def create_app(config_name=None):
    """Application factory."""
    if config_name is None:
        config_name = os.getenv('FLASK_ENV', 'development')

    app = Flask(__name__)
    app.config.from_object(config[config_name])

    # Initialize extensions
    db.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    JWTManager(app)
    Migrate(app, db)

    # Import all models so they are registered with SQLAlchemy
    with app.app_context():
        from models.user import User
        from models.employee import Employee, Department
        from models.attendance import Attendance
        from models.attendance_session import AttendanceSession
        from models.admin_security import AdminSecurity
        from models.leave import LeaveType, LeaveRequest
        from models.payroll import Payroll

    # Register blueprints
    from routes.auth import auth_bp
    from routes.employees import employees_bp
    from routes.attendance import attendance_bp
    from routes.leave import leave_bp
    from routes.payroll import payroll_bp
    from routes.analytics import analytics_bp
    from routes.ai import ai_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(employees_bp)
    app.register_blueprint(attendance_bp)
    app.register_blueprint(leave_bp)
    app.register_blueprint(payroll_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(ai_bp)

    # Health check
    @app.route('/api/health')
    def health():
        return {'status': 'healthy', 'app': 'Dayflow HRMS'}, 200

    frontend_dist = os.path.abspath(os.path.join(app.root_path, '..', 'frontend', 'dist'))

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve_frontend(path):
        if path.startswith('api/'):
            abort(404)

        requested_file = os.path.join(frontend_dist, path)
        if path and os.path.isfile(requested_file):
            return send_from_directory(frontend_dist, path)
        return send_from_directory(frontend_dist, 'index.html')

    return app


def seed_data(app):
    """Seed initial data for development."""
    with app.app_context():
        from models.user import User
        from models.employee import Department
        from models.leave import LeaveType

        # Create tables
        db.create_all()

        # Seed departments
        if Department.query.count() == 0:
            departments = [
                Department(name='Engineering', description='Software development and IT'),
                Department(name='Human Resources', description='People and culture'),
                Department(name='Finance', description='Accounting and financial management'),
                Department(name='Marketing', description='Brand and growth'),
                Department(name='Operations', description='Business operations'),
                Department(name='Sales', description='Sales and business development'),
            ]
            db.session.add_all(departments)

        # Seed leave types
        if LeaveType.query.count() == 0:
            leave_types = [
                LeaveType(name='Sick Leave', description='For health-related absences', max_days_per_year=12, is_paid=True),
                LeaveType(name='Casual Leave', description='Personal or family matters', max_days_per_year=10, is_paid=True),
                LeaveType(name='Earned Leave', description='Accrued leave based on tenure', max_days_per_year=15, is_paid=True),
                LeaveType(name='Maternity Leave', description='For expecting mothers', max_days_per_year=180, is_paid=True),
                LeaveType(name='Unpaid Leave', description='Leave without pay', max_days_per_year=30, is_paid=False),
            ]
            db.session.add_all(leave_types)

        # Create admin user if not exists
        if User.query.filter_by(email='admin@dayflow.com').first() is None:
            admin = User(email='admin@dayflow.com', role='admin')
            admin.set_password('admin123')
            db.session.add(admin)
            db.session.flush()

            from models.employee import Employee
            admin_emp = Employee(
                user_id=admin.id,
                employee_id='EMP-001',
                first_name='Admin',
                last_name='User',
                email='admin@dayflow.com',
                designation='System Administrator',
                department_id=1,
                date_of_joining=db.func.current_date(),
                base_salary=100000,
            )
            db.session.add(admin_emp)

        db.session.commit()
        print("Success: Database seeded successfully!")


app = create_app()

if __name__ == '__main__':
    seed_data(app)
    app.run(debug=True, port=5000)
