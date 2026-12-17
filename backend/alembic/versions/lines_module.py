"""Lines: a production / process line, a logical grouping of assets (Registry module).

Adds the `lines` table and the nullable `assets.line_id`, and gives every existing role the new `lines`
section at the level it already has on `locations`, so nobody gains or loses access. The module is
optional: a tenant that creates no lines never sees any change in its assets.

This revision also merges the two migration heads that existed before it (location_code_per_tenant and
user_sites).

Safe to run again: the table, the column and the index are created only when they do not exist.

Revision ID: lines_module
Revises: location_code_per_tenant, user_sites
"""
import json
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "lines_module"
down_revision: Union[str, Sequence[str], None] = ("location_code_per_tenant", "user_sites")
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _load(value):
    if value is None:
        return {}
    if isinstance(value, dict):
        return dict(value)
    return json.loads(value)


def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)

    if not inspector.has_table("lines"):
        op.create_table(
            "lines",
            sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
            sa.Column("tenant_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tenants.id"), nullable=False),
            sa.Column("site_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("sites.id"), nullable=False),
            sa.Column("area_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("areas.id"), nullable=True),
            sa.Column("name", sa.String(255), nullable=False),
            sa.Column("code", sa.String(50), nullable=False),
            sa.Column("line_type", sa.String(100), nullable=True),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now()),
            sa.Column("deleted_at", sa.DateTime(), nullable=True),
            sa.UniqueConstraint("tenant_id", "code", name="uq_lines_tenant_code"),
        )
        op.create_index("ix_lines_tenant_id", "lines", ["tenant_id"])
        op.create_index("ix_lines_site_id", "lines", ["site_id"])
        op.create_index("ix_lines_area_id", "lines", ["area_id"])

    asset_columns = {c["name"] for c in inspector.get_columns("assets")}
    if "line_id" not in asset_columns:
        op.add_column("assets", sa.Column("line_id", postgresql.UUID(as_uuid=True), nullable=True))
        op.create_foreign_key("fk_assets_line_id", "assets", "lines", ["line_id"], ["id"])
        op.create_index("ix_assets_line_id", "assets", ["line_id"])

    # existing roles: lines gets the level the role already has on locations (0 when it has none)
    for role_id, permissions in conn.execute(sa.text("SELECT id, permissions FROM roles")).fetchall():
        perms = _load(permissions)
        if "lines" not in perms:
            perms["lines"] = int(perms.get("locations", 0) or 0)
            conn.execute(
                sa.text("UPDATE roles SET permissions = CAST(:p AS json) WHERE id = :id"),
                {"p": json.dumps(perms), "id": role_id},
            )


def downgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)

    if "line_id" in {c["name"] for c in inspector.get_columns("assets")}:
        op.drop_index("ix_assets_line_id", table_name="assets")
        op.drop_constraint("fk_assets_line_id", "assets", type_="foreignkey")
        op.drop_column("assets", "line_id")
    if inspector.has_table("lines"):
        op.drop_table("lines")

    for role_id, permissions in conn.execute(sa.text("SELECT id, permissions FROM roles")).fetchall():
        perms = _load(permissions)
        if "lines" in perms:
            perms.pop("lines")
            conn.execute(
                sa.text("UPDATE roles SET permissions = CAST(:p AS json) WHERE id = :id"),
                {"p": json.dumps(perms), "id": role_id},
            )
