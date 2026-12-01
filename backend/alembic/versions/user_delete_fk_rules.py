"""A user can be deleted even when they have history.

Until now a user with an audit entry or a queued notification could not be deleted: the delete failed with a foreign
key error and the screen only said "Unknown error". The rules are now:

* `audit_logs.user_id` keeps the user's id but no longer has a foreign key, so the history stays after the user is gone.
* the user's own notification queue, log and preferences are deleted with the user (ON DELETE CASCADE).
* "who did it" columns that may be empty (`created_by`, `patched_by`, `assessed_by`, `assessor_id`, `generated_by`) are
  emptied (ON DELETE SET NULL).
* `api_keys.created_by` is not touched: a user who created API keys is not deleted until the keys are moved or removed,
  and the API says so instead of breaking an integration silently.

Safe to run again: each key is looked up first. Downgrade puts back the plain foreign keys (the audit one is added as
NOT VALID, so history of already deleted users does not stop it).

Revision ID: user_delete_fk_rules
Revises: application_vapt_sync
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "user_delete_fk_rules"
down_revision: Union[str, None] = "application_vapt_sync"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# (table, column, rule) - rule None means "no foreign key at all"
RULES = [
    ("audit_logs", "user_id", None),
    ("notification_queue", "user_id", "CASCADE"),
    ("notification_logs", "user_id", "CASCADE"),
    ("notification_preferences", "user_id", "CASCADE"),
    ("asset_dependencies", "created_by", "SET NULL"),
    ("asset_vulnerabilities", "patched_by", "SET NULL"),
    ("evidence", "created_by", "SET NULL"),
    ("print_history", "generated_by", "SET NULL"),
    ("security_requirement_compliance", "assessed_by", "SET NULL"),
    ("sr_assessments", "assessor_id", "SET NULL"),
    ("tenant_sso_config", "created_by", "SET NULL"),
]


def _tables() -> set:
    return set(sa.inspect(op.get_bind()).get_table_names())


def _user_fk(table: str, column: str):
    """The foreign key of `table.column` to users, or None."""
    for fk in sa.inspect(op.get_bind()).get_foreign_keys(table):
        if fk["referred_table"] == "users" and fk["constrained_columns"] == [column]:
            return fk
    return None


def _replace(table: str, column: str, ondelete, not_valid: bool = False) -> None:
    fk = _user_fk(table, column)
    if fk is not None:
        op.drop_constraint(fk["name"], table, type_="foreignkey")
    if ondelete is False:  # drop only
        return
    name = fk["name"] if fk is not None else f"{table}_{column}_fkey"
    clause = f" ON DELETE {ondelete}" if ondelete else ""
    suffix = " NOT VALID" if not_valid else ""
    op.execute(sa.text(f'ALTER TABLE "{table}" ADD CONSTRAINT "{name}" FOREIGN KEY ("{column}") REFERENCES users (id){clause}{suffix}'))


def upgrade() -> None:
    present = _tables()
    for table, column, rule in RULES:
        if table not in present:
            continue
        if rule is None:
            _replace(table, column, False)
        else:
            _replace(table, column, rule)


def downgrade() -> None:
    present = _tables()
    for table, column, rule in RULES:
        if table not in present:
            continue
        # NOT VALID: rows of users deleted in the meantime must not stop the downgrade
        _replace(table, column, "NO ACTION", not_valid=True)
