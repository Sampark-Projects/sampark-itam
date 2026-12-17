"""Plant-based account permissions: the plants (sites) a user is assigned to.

`user_sites` links a user to the sites they may work with. A user with no rows keeps seeing every plant, so
existing accounts are not changed; a user with rows sees only those plants, the units below them and the assets
of those sites.

Safe to run again: the table is created only when it does not exist.

Revision ID: user_sites
Revises: dcim_hidden
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "user_sites"
down_revision: Union[str, None] = "dcim_hidden"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    if sa.inspect(op.get_bind()).has_table("user_sites"):
        return
    op.create_table(
        "user_sites",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("site_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("sites.id", ondelete="CASCADE"), primary_key=True),
    )
    op.create_index("ix_user_sites_site_id", "user_sites", ["site_id"])


def downgrade() -> None:
    op.drop_table("user_sites")
