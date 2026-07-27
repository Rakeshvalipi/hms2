"""Initial schema creation

Revision ID: 001_initial
Revises: 
Create Date: 2026-07-07 10:30:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '001_initial'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create all tables from current model definitions."""
    # All tables are already created by the app on startup
    # This is a placeholder for explicit schema management
    pass


def downgrade() -> None:
    """Drop all tables."""
    pass
