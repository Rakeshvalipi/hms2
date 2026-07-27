"""Normalize user status and add constraint

Revision ID: 002_normalize_status
Revises: 001_initial
Create Date: 2026-07-07 15:30:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '002_normalize_status'
down_revision = '001_initial'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Normalize existing data to uppercase (trim whitespace too)
    op.execute("""
    UPDATE users
    SET status = UPPER(TRIM(status))
    WHERE status IS NOT NULL
    """)

    # Add a CHECK constraint to enforce allowed values
    op.create_check_constraint(
        constraint_name='users_status_check',
        table_name='users',
        condition="status IN ('ACTIVE', 'INACTIVE', 'DELETED')",
    )


def downgrade() -> None:
    # Remove the constraint on downgrade
    op.drop_constraint('users_status_check', 'users', type_='check')
