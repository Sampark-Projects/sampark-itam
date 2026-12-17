from typing import List, Optional
from datetime import datetime
import uuid

from sqlalchemy import and_, func
from sqlalchemy.orm import Session, joinedload

from app.models.area import Area
from app.models.asset import Asset
from app.models.line import Line
from app.models.site import Site
from app.schemas.line import LineCreate, LineUpdate


class LineError(Exception):
    """A line cannot be saved: carries a short code the router turns into a 4xx."""

    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code
        self.message = message


def _check_parents(db: Session, tenant_id: uuid.UUID, site_id, area_id) -> None:
    site = db.query(Site).filter(Site.id == site_id, Site.tenant_id == tenant_id, Site.deleted_at == None).first()
    if not site:
        raise LineError("site_not_found", "Site not found")
    if area_id:
        area = db.query(Area).filter(Area.id == area_id, Area.tenant_id == tenant_id, Area.deleted_at == None).first()
        if not area:
            raise LineError("area_not_found", "Area not found")
        if area.site_id != site_id:
            raise LineError("area_site_mismatch", "The area does not belong to the selected site")


def _check_code_free(db: Session, tenant_id: uuid.UUID, code: str, ignore_id: Optional[uuid.UUID] = None) -> None:
    q = db.query(Line.id).filter(Line.tenant_id == tenant_id, func.lower(Line.code) == code.strip().lower())
    if ignore_id:
        q = q.filter(Line.id != ignore_id)
    if q.first():
        raise LineError("code_exists", f"A line with code '{code}' already exists")


def create_line(db: Session, line_in: LineCreate, tenant_id: uuid.UUID) -> Line:
    data = line_in.model_dump()
    data["name"] = data["name"].strip()
    data["code"] = data["code"].strip()
    _check_parents(db, tenant_id, data["site_id"], data.get("area_id"))
    _check_code_free(db, tenant_id, data["code"])
    db_line = Line(**data, tenant_id=tenant_id)
    db.add(db_line)
    db.commit()
    db.refresh(db_line)
    return db_line


def get_line(db: Session, line_id: uuid.UUID, tenant_id: uuid.UUID, include_deleted: bool = False) -> Optional[Line]:
    q = db.query(Line).filter(Line.id == line_id, Line.tenant_id == tenant_id)
    if not include_deleted:
        q = q.filter(Line.deleted_at == None)
    return q.first()


def _list_query(db: Session, tenant_id: uuid.UUID, deleted: bool):
    q = db.query(Line).options(joinedload(Line.site), joinedload(Line.area)).filter(Line.tenant_id == tenant_id)
    return q.filter(Line.deleted_at != None) if deleted else q.filter(Line.deleted_at == None)


def get_lines(
    db: Session, tenant_id: uuid.UUID, skip: int = 0, limit: int = 1000,
    site_id: Optional[uuid.UUID] = None, area_id: Optional[uuid.UUID] = None, deleted: bool = False,
) -> List[Line]:
    q = _list_query(db, tenant_id, deleted)
    if site_id:
        q = q.filter(Line.site_id == site_id)
    if area_id:
        q = q.filter(Line.area_id == area_id)
    return q.order_by(func.lower(Line.name)).offset(skip).limit(limit).all()


def asset_counts(db: Session, tenant_id: uuid.UUID) -> dict:
    rows = (
        db.query(Asset.line_id, func.count(Asset.id))
        .filter(Asset.tenant_id == tenant_id, Asset.deleted_at == None, Asset.line_id != None)
        .group_by(Asset.line_id)
        .all()
    )
    return {line_id: n for line_id, n in rows}


def update_line(db: Session, line_id: uuid.UUID, line_update: LineUpdate, tenant_id: uuid.UUID) -> Optional[Line]:
    db_line = get_line(db, line_id, tenant_id)
    if not db_line:
        return None
    data = line_update.model_dump(exclude_unset=True)
    for key in ("name", "code"):
        if key in data and data[key] is not None:
            data[key] = data[key].strip()
        if key in data and not data[key]:
            raise LineError("required", f"{key} cannot be empty")
    site_id = data.get("site_id", db_line.site_id) or db_line.site_id
    area_id = data["area_id"] if "area_id" in data else db_line.area_id
    # moving a line to another site without naming a new area must not leave it in the old site's area
    if "site_id" in data and "area_id" not in data and site_id != db_line.site_id:
        area_id = None
        data["area_id"] = None
    _check_parents(db, tenant_id, site_id, area_id)
    if "code" in data:
        _check_code_free(db, tenant_id, data["code"], ignore_id=line_id)
    for key, value in data.items():
        setattr(db_line, key, value)
    db.commit()
    db.refresh(db_line)
    return db_line


def delete_line(db: Session, line_id: uuid.UUID, tenant_id: uuid.UUID) -> bool:
    """Soft delete. The assets keep their line_id, so restoring the line brings them back."""
    db_line = get_line(db, line_id, tenant_id)
    if not db_line:
        return False
    db_line.deleted_at = datetime.utcnow()
    db.commit()
    return True


def restore_line(db: Session, line_id: uuid.UUID, tenant_id: uuid.UUID) -> bool:
    db_line = get_line(db, line_id, tenant_id, include_deleted=True)
    if not db_line or db_line.deleted_at is None:
        return False
    # the code must still be free: a new line may have taken it while this one was in the trash
    _check_code_free(db, tenant_id, db_line.code, ignore_id=line_id)
    db_line.deleted_at = None
    db.commit()
    return True


def hard_delete_line(db: Session, line_id: uuid.UUID, tenant_id: uuid.UUID) -> bool:
    """Permanent delete (from the trash only): the assets are kept and simply lose their line."""
    db_line = get_line(db, line_id, tenant_id, include_deleted=True)
    if not db_line or db_line.deleted_at is None:
        return False
    db.query(Asset).filter(Asset.line_id == line_id).update({Asset.line_id: None}, synchronize_session=False)
    db.delete(db_line)
    db.commit()
    return True
