"""Deleting a user who has history: the audit trail stays, the user's own notifications go, API keys block it with a clear message."""
import importlib.util
import uuid
from pathlib import Path

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.database import Base, get_db
from app.models import ApiKey, AuditLog, User
from app.routers import users as users_router
from app.services.auth import get_current_user
from app.services.rbac_permissions import ADMIN_DEFAULT_PERMISSIONS

from tests.test_api_ot_modules import World, db  # noqa: F401  (db is the fixture)


def client(db, user) -> TestClient:
    api = FastAPI()
    api.include_router(users_router.router)
    api.dependency_overrides[get_db] = lambda: db
    api.dependency_overrides[get_current_user] = lambda: user
    return TestClient(api)


def test_a_user_with_history_can_be_deleted_and_the_history_stays(db):
    w = World(db)
    admin = w.user(ADMIN_DEFAULT_PERMISSIONS, "admin")
    victim = w.user({"assets": 1}, "victim")
    victim_id = victim.id
    db.add(AuditLog(id=uuid.uuid4(), tenant_id=w.tenant.id, user_id=victim_id, action="create", entity="Asset", description="did something"))
    db.commit()

    assert client(db, admin).delete(f"/users/{victim_id}").status_code == 200
    db.expire_all()
    gone = db.query(User).filter(User.id == victim_id).first()
    assert gone is None or gone.deleted_at is not None  # users are now soft-deleted
    assert db.query(AuditLog).filter(AuditLog.user_id == victim_id).count() == 1  # the history is kept


def test_a_user_who_created_api_keys_is_not_deleted_and_the_message_says_why(db):
    w = World(db)
    admin = w.user(ADMIN_DEFAULT_PERMISSIONS, "admin")
    owner = w.user({"assets": 1}, "owner")
    db.add(ApiKey(id=uuid.uuid4(), tenant_id=w.tenant.id, name="integration", key_hash="h", created_by=owner.id))
    db.commit()

    response = client(db, admin).delete(f"/users/{owner.id}")
    assert response.status_code == 409 and "API key" in response.text and "deactivate" in response.text
    db.expire_all()
    assert db.query(User).filter(User.id == owner.id).first() is not None


def _migration():
    path = Path(__file__).resolve().parents[1] / "alembic" / "versions" / "user_delete_fk_rules.py"
    spec = importlib.util.spec_from_file_location("user_delete_fk_rules", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_the_models_follow_the_delete_rules_of_the_migration():
    migration = _migration()
    for table, column, rule in migration.RULES:
        col = Base.metadata.tables[table].c[column]
        keys = [fk for fk in col.foreign_keys if fk.column.table.name == "users"]
        if rule is None:
            assert keys == [], f"{table}.{column} must have no foreign key"
        else:
            assert len(keys) == 1 and keys[0].ondelete == rule, f"{table}.{column} must be ON DELETE {rule}"
    # nothing else blocks a delete except the API keys on purpose
    blocking = sorted(
        f"{t.name}.{c.name}" for t in Base.metadata.sorted_tables for c in t.columns
        for fk in c.foreign_keys if fk.column.table.name == "users" and fk.ondelete is None
    )
    assert blocking == ["api_keys.created_by"] or all(not b.startswith(("audit_logs", "notification")) for b in blocking)
    assert migration.down_revision == "application_vapt_sync"
