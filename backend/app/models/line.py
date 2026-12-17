from sqlalchemy import Column, String, DateTime, Text, ForeignKey, UniqueConstraint, func
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
import uuid

from app.database import Base


class Line(Base):
    """A production / process line: a logical grouping of assets that work together.

    A line is not a physical place (that is what areas and locations are). It sits under a site,
    optionally under an area, and assets point to it through assets.line_id. Every link is
    optional, so tenants that have no lines never have to touch this table.
    """

    __tablename__ = "lines"
    __table_args__ = (
        UniqueConstraint("tenant_id", "code", name="uq_lines_tenant_code"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    tenant_id = Column(UUID(as_uuid=True), ForeignKey("tenants.id"), nullable=False, index=True)
    site_id = Column(UUID(as_uuid=True), ForeignKey("sites.id"), nullable=False, index=True)
    area_id = Column(UUID(as_uuid=True), ForeignKey("areas.id"), nullable=True, index=True)

    name = Column(String(255), nullable=False)
    code = Column(String(50), nullable=False)
    line_type = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    deleted_at = Column(DateTime, nullable=True)

    site = relationship("Site")
    area = relationship("Area")
    assets = relationship("Asset", back_populates="line")

    def __repr__(self):
        return f"<Line(id={self.id}, name='{self.name}', code='{self.code}')>"
