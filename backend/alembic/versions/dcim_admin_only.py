"""DCIM is for the admin role only.

Sets `dcim` to 0 in the stored permissions of every role that is not named "admin". The code also forces this when a
role is created, edited or read, so it cannot come back through the roles screen. Safe to run again. Downgrade does
nothing: the previous levels are not kept.

Revision ID: dcim_admin_only
Revises: user_delete_fk_rules
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "dcim_admin_only"
down_revision: Union[str, None] = "user_delete_fk_rules"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(sa.text(
        "UPDATE roles SET permissions = jsonb_set(permissions::jsonb, '{dcim}', '0'::jsonb)::json "
        "WHERE name <> 'admin' AND permissions IS NOT NULL AND COALESCE(permissions::jsonb ->> 'dcim', '0') <> '0'"))


def downgrade() -> None:
    pass
