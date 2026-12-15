# backend/models/user.py
import uuid
from sqlalchemy import Column, String, DateTime, Boolean, ForeignKey, Integer, Table
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.sql import func
from app.database import Base
from sqlalchemy.orm import relationship


# Plants (sites) a user is assigned to. A user without rows sees every plant; with rows, only those
# plants and the units below them (see app/services/plant_scope.py).
user_sites = Table(
    "user_sites",
    Base.metadata,
    Column("user_id", UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("site_id", UUID(as_uuid=True), ForeignKey("sites.id", ondelete="CASCADE"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id = Column(UUID(as_uuid=True), ForeignKey("tenants.id"), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=True)  # ⬅️ Diventa nullable per SSO-only users
    name = Column(String(255), nullable=False)
    role_id = Column(UUID(as_uuid=True), ForeignKey("roles.id"), nullable=True)
    created_at = Column(DateTime, default=func.now())
    last_login = Column(DateTime)
    is_active = Column(Boolean, default=True)
    deleted_at = Column(DateTime, nullable=True)
    
    # Notification preferences
    notifications_enabled = Column(Boolean, default=True)  # Global setting to enable/disable all notifications
    
    # SSO fields
    auth_provider = Column(String(50), nullable=True, index=True)  # 'local', 'azure_ad', 'google', 'okta'
    external_id = Column(String(255), nullable=True, index=True)  # ID utente nel provider esterno
    sso_email = Column(String(255), nullable=True)  # Email dal provider (può differire)
    last_sso_login = Column(DateTime, nullable=True)
    sso_metadata = Column(JSONB, nullable=True)  # Dati aggiuntivi dal provider
    
    # Account lockout fields
    failed_login_attempts = Column(Integer, default=0)  # Number of consecutive failed login attempts
    locked_until = Column(DateTime, nullable=True)  # Timestamp when account lockout expires
    
    # Password change required flag
    password_change_required = Column(Boolean, default=False)  # Force password change on next login

    # MFA / TOTP
    totp_secret_encrypted = Column(String(500), nullable=True)
    totp_enabled = Column(Boolean, default=False, nullable=False)
    totp_verified_at = Column(DateTime, nullable=True)
    totp_enrolled_at = Column(DateTime, nullable=True)
    failed_mfa_attempts = Column(Integer, default=0)
    mfa_locked_until = Column(DateTime, nullable=True)
    
    role = relationship("Role", back_populates="users", lazy="joined")
    # plants the user is assigned to (empty = every plant)
    assigned_sites = relationship("Site", secondary=user_sites, lazy="selectin")
    tenant = relationship("Tenant", lazy="joined")
    backup_codes = relationship(
        "UserBackupCode", back_populates="user", cascade="all, delete-orphan"
    )

    @property
    def site_ids(self):
        """Ids of the assigned plants, as the API returns them."""
        return [s.id for s in self.assigned_sites]