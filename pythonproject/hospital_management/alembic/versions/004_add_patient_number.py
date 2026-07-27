"""Add patient_number column to patients table

Revision ID: 004_add_patient_number
Revises: 003_patient_id_sequence
Create Date: 2026-07-16 15:30:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '004_add_patient_number'
down_revision = '003_patient_id_sequence'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add patient_number column to patients table."""
    op.add_column('patients', sa.Column('patient_number', sa.String(), nullable=True))
    
    # Create a unique index on patient_number
    op.create_unique_constraint('uq_patients_patient_number', 'patients', ['patient_number'])
    op.create_index('ix_patients_patient_number', 'patients', ['patient_number'])


def downgrade() -> None:
    """Remove patient_number column from patients table."""
    op.drop_index('ix_patients_patient_number', table_name='patients')
    op.drop_constraint('uq_patients_patient_number', 'patients', type_='unique')
    op.drop_column('patients', 'patient_number')
