"""Placeholder: keeps the migration history in step with databases that already ran `dcim_hidden`.

An earlier version of this migration set `dcim` to 0 in every stored role. DCIM is now managed on the roles screen only,
so it changes nothing; it exists so databases that recorded this revision still find it. It sits beside
`location_code_per_tenant` as a second head, which the startup upgrade (`alembic upgrade heads`) handles. Safe to run any time.

Revision ID: dcim_hidden
Revises: dcim_admin_only
"""
from typing import Sequence, Union

revision: str = "dcim_hidden"
down_revision: Union[str, None] = "dcim_admin_only"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
