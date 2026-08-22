from datetime import datetime

from models import db


class AdminSecurity(db.Model):
    """Persist the admin-selected secret key as a password hash."""
    __tablename__ = 'admin_security'

    id = db.Column(db.Integer, primary_key=True)
    secret_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)