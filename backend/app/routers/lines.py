from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas.line import LineCreate, LineUpdate, LineRead, LineList
from app.crud import lines as crud_lines
from app.crud.lines import LineError
from app.services.auth import get_current_user
from app.services.rbac import require_section_access
from app.services.audit_decorator import audit_log_action
from app.errors.exceptions import ErrorCodeException
from app.errors.error_codes import ErrorCode

router = APIRouter(
    prefix="/lines",
    tags=["lines"],
    dependencies=[Depends(require_section_access("lines"))],
)

_CONFLICT = {"code_exists"}


def _http_error(err: LineError) -> HTTPException:
    status = 409 if err.code in _CONFLICT else 400
    return HTTPException(status_code=status, detail=err.message)


def _to_list(db: Session, tenant_id: uuid.UUID, lines) -> List[LineList]:
    counts = crud_lines.asset_counts(db, tenant_id)
    return [
        LineList(
            id=l.id, name=l.name, code=l.code, line_type=l.line_type,
            site_id=l.site_id, site_name=l.site.name if l.site else None,
            area_id=l.area_id, area_name=l.area.name if l.area else None,
            asset_count=counts.get(l.id, 0),
            created_at=l.created_at, updated_at=l.updated_at,
        )
        for l in lines
    ]


@router.post("", response_model=LineRead)
@audit_log_action("create", "Line")
def create_line(
    line_in: LineCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return crud_lines.create_line(db, line_in, current_user.tenant_id)
    except LineError as err:
        db.rollback()
        raise _http_error(err)


@router.get("", response_model=List[LineList])
def list_lines(
    skip: int = 0,
    limit: int = 1000,
    site_id: Optional[uuid.UUID] = None,
    area_id: Optional[uuid.UUID] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lines = crud_lines.get_lines(db, current_user.tenant_id, skip, limit, site_id, area_id)
    return _to_list(db, current_user.tenant_id, lines)


# NB: fixed paths such as /trash must be declared before /{line_id}, or "trash" is read as a line id
@router.get("/trash", response_model=List[LineList])
def list_lines_trash(
    skip: int = 0,
    limit: int = 1000,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    lines = crud_lines.get_lines(db, current_user.tenant_id, skip, limit, deleted=True)
    return _to_list(db, current_user.tenant_id, lines)


@router.get("/{line_id}", response_model=LineRead)
def get_line(
    line_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    line = crud_lines.get_line(db, line_id, current_user.tenant_id)
    if not line:
        raise ErrorCodeException(status_code=404, error_code=ErrorCode.LINE_NOT_FOUND)
    return line


@router.put("/{line_id}", response_model=LineRead)
@audit_log_action("update", "Line")
def update_line(
    line_id: uuid.UUID,
    line_update: LineUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        line = crud_lines.update_line(db, line_id, line_update, current_user.tenant_id)
    except LineError as err:
        db.rollback()
        raise _http_error(err)
    if not line:
        raise ErrorCodeException(status_code=404, error_code=ErrorCode.LINE_NOT_FOUND)
    return line


@router.delete("/{line_id}")
@audit_log_action("soft_delete", "Line")
def delete_line(
    line_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not crud_lines.delete_line(db, line_id, current_user.tenant_id):
        raise ErrorCodeException(status_code=404, error_code=ErrorCode.LINE_NOT_FOUND)
    return {"detail": "Line moved to trash"}


@router.patch("/{line_id}/restore")
@audit_log_action("restore", "Line")
def restore_line(
    line_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        ok = crud_lines.restore_line(db, line_id, current_user.tenant_id)
    except LineError as err:
        db.rollback()
        raise _http_error(err)
    if not ok:
        raise ErrorCodeException(status_code=404, error_code=ErrorCode.LINE_NOT_FOUND)
    return {"detail": "Line restored"}


@router.delete("/{line_id}/hard")
@audit_log_action("hard_delete", "Line")
def hard_delete_line(
    line_id: uuid.UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not crud_lines.hard_delete_line(db, line_id, current_user.tenant_id):
        raise ErrorCodeException(status_code=404, error_code=ErrorCode.LINE_NOT_FOUND)
    return {"detail": "Line permanently deleted"}
