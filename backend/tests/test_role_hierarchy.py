"""Roles with a parent: a role that has a child works, a child inherits its parent's permissions, and the admin names."""
import uuid

from app.models import Role
from app.models.role import is_admin_role, is_super_admin

from tests.test_api_ot_modules import World, db  # noqa: F401  (db is the fixture)


def test_a_role_with_a_child_still_works_and_the_child_inherits(db):
    """A child role used to make its parent crash (parent_role was a list), so every page of the parent's users answered 500."""
    w = World(db)
    parent = Role(id=uuid.uuid4(), tenant_id=w.tenant.id, name="super_admin", permissions={"dcim": 4, "assets": 4, "sites": 4})
    db.add(parent)
    db.flush()
    child = Role(id=uuid.uuid4(), tenant_id=w.tenant.id, name="Tester", permissions={"assets": 1}, parent_role_id=parent.id)
    db.add(child)
    db.commit()
    db.refresh(parent)
    assert [r.name for r in parent.child_roles] == ["Tester"] and child.parent_role.id == parent.id
    assert parent.get_effective_permissions() == {"dcim": 4, "assets": 4, "sites": 4}  # the parent works with a child
    assert child.get_effective_permissions() == {"dcim": 4, "assets": 4, "sites": 4}  # the child inherits the higher levels


def test_the_role_name_may_be_spelled_in_any_form():
    """The role was renamed "Super Admin" on screen: that is still the super admin."""
    for name in ("super_admin", "Super Admin", " super-admin ", "SUPER_ADMIN"):
        assert is_super_admin(name) and is_admin_role(name)
    for name in ("admin", "Admin"):
        assert is_admin_role(name) and not is_super_admin(name)
    assert not is_admin_role("Tester") and not is_admin_role(None)


def test_the_roles_screen_saves_every_level_it_is_given(db):
    """Nothing in the code overrides a level set on the roles screen (DCIM included)."""
    from app.crud.roles import create_role, update_role
    from app.schemas.role import RoleUpdate
    w = World(db)
    role = create_role(db, {"tenant_id": w.tenant.id, "name": "Writers", "permissions": {"assets": 2, "dcim": 3}})
    assert role.permissions["dcim"] == 3 and role.get_effective_permissions()["dcim"] == 3
    update_role(db, role, RoleUpdate(permissions={"assets": 2, "dcim": 1}))
    db.refresh(role)
    assert role.permissions["dcim"] == 1 and role.get_effective_permissions()["dcim"] == 1
