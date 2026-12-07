# routers/tenants.py

from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app import schemas
from app.database import get_db
from app.services.audit_decorator import audit_log_action
from app.models import Tenant
from app.crud import tenants as crud_tenants
from app.services.rbac import require_section_access
from app.services.auth import get_current_user

router = APIRouter(
    prefix="/tenants",
    tags=["tenants"],
    dependencies=[Depends(require_section_access("roles"))],
)


@router.post("", response_model=schemas.Tenant)
def create_tenant(
    tenant: schemas.Tenant, request: Request, db: Session = Depends(get_db)
):
    # A tenant made here would have no roles, admin user or default data. Tenants are created with the
    # provisioning script (python -m app.init_tenant / make create-tenant), never by a tenant's own admin.
    raise HTTPException(
        status_code=403,
        detail="Tenants cannot be created from the API. Use the provisioning script.",
    )


@router.get("", response_model=List[schemas.Tenant])
@audit_log_action("list", "Tenant", model_class=Tenant)
def list_tenants(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    # Only the caller's own tenant: listing every tenant exposed other customers' names to any tenant admin.
    tenant = crud_tenants.get_tenant(db, current_user.tenant_id)
    return [tenant] if tenant else []
