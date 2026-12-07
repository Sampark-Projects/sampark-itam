"""Location codes are unique per tenant, not across all tenants.

The application already checks a location code inside the tenant only, but the database kept a unique rule on
`code` alone. A second tenant using a code that another tenant already has (for example "SR-01") failed with a
server error. The rule becomes (tenant_id, code). Rows without a code are still allowed in any number.

Revision ID: location_code_per_tenant
Revises: dcim_admin_only
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "location_code_per_tenant"
down_revision: Union[str, None] = "dcim_admin_only"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(sa.text("ALTER TABLE locations DROP CONSTRAINT IF EXISTS locations_code_key"))
    op.execute(sa.text(
        "CREATE UNIQUE INDEX IF NOT EXISTS uq_locations_tenant_code ON locations (tenant_id, code)"))


def downgrade() -> None:
    # Restoring the global rule fails if two tenants now share a code; that is intended (nothing is deleted).
    op.execute(sa.text("DROP INDEX IF EXISTS uq_locations_tenant_code"))
    op.execute(sa.text("ALTER TABLE locations ADD CONSTRAINT locations_code_key UNIQUE (code)"))
