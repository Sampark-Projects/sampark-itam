"""DCIM is for the admin role only: no other role sees it, however it is set."""
import uuid

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.database import get_db
from app.models import Role
from app.models.role import without_admin_only
from app.routers import roles as roles_router
from app.services.auth import get_current_user
from app.services.rbac import check_permission
from app.services.rbac_permissions import (ADMIN_DEFAULT_PERMISSIONS, EDITOR_DEFAULT_PERMISSIONS,
                                           VIEWER_DEFAULT_PERMISSIONS)

from tests.test_api_ot_modules import World, db  # noqa: F401  (db is the fixture)


def test_defaults_and_the_clamp():
    assert ADMIN_DEFAULT_PERMISSIONS["dcim"] > 0
    assert EDITOR_DEFAULT_PERMISSIONS["dcim"] == 0 and VIEWER_DEFAULT_PERMISSIONS["dcim"] == 0
    assert without_admin_only("admin", {"dcim": 3, "assets": 2}) == {"dcim": 3, "assets": 2}
    assert without_admin_only("Power users", {"dcim": 4, "assets": 2}) == {"dcim": 0, "assets": 2}
    assert without_admin_only("editor", None) == {"dcim": 0}


def test_the_roles_api_stores_zero_dcim_for_other_roles_and_refuses_them_access(db):
    w = World(db)
    admin = w.user(ADMIN_DEFAULT_PERMISSIONS, "admin")  # World names a role with DCIM access "admin"
    api = FastAPI()
    api.include_router(roles_router.router)
    api.dependency_overrides[get_db] = lambda: db
    api.dependency_overrides[get_current_user] = lambda: admin
    c = TestClient(api)

    made = c.post("/roles", json={"name": "Writers", "permissions": {"assets": 2, "dcim": 4}})
    assert made.status_code in (200, 201), made.text
    role = db.query(Role).filter(Role.name == "Writers").one()
    assert role.permissions["dcim"] == 0 and role.permissions["assets"] == 2

    c.put(f"/roles/{role.id}", json={"permissions": {"assets": 2, "dcim": 3}})
    db.expire_all()
    assert db.query(Role).filter(Role.name == "Writers").one().permissions["dcim"] == 0

    writer = w.user({"assets": 2}, "writer")
    writer.role.permissions = {"assets": 2, "dcim": 4}  # even a role stored with DCIM gets nothing
    assert not check_permission(writer, "dcim", 1) and check_permission(admin, "dcim", 1)


def test_a_role_with_a_child_still_works_and_the_child_inherits_but_never_dcim(db):
    """A child role used to make its parent crash (parent_role was a list), so every page of the parent's users answered 500."""
    w = World(db)
    parent = Role(id=uuid.uuid4(), tenant_id=w.tenant.id, name="admin", permissions={"dcim": 4, "assets": 4, "sites": 4})
    db.add(parent)
    db.flush()
    child = Role(id=uuid.uuid4(), tenant_id=w.tenant.id, name="Tester", permissions={"assets": 1}, parent_role_id=parent.id)
    db.add(child)
    db.commit()
    db.refresh(parent)
    assert [r.name for r in parent.child_roles] == ["Tester"] and child.parent_role.id == parent.id
    assert parent.get_effective_permissions() == {"dcim": 4, "assets": 4, "sites": 4}  # the parent works with a child
    inherited = child.get_effective_permissions()
    assert inherited["assets"] == 4 and inherited["sites"] == 4 and inherited["dcim"] == 0
