"""Update admissions table schema to match database requirements

Revision ID: 005_update_admissions_schema
Revises: 004_add_patient_number
Create Date: 2026-07-16 15:35:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '005_update_admissions_schema'
down_revision = '004_add_patient_number'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Update admissions table to new schema."""
    # Add new columns
    op.add_column('admissions', sa.Column('ward_id', sa.Integer(), nullable=True))
    op.add_column('admissions', sa.Column('room_id', sa.Integer(), nullable=True))
    op.add_column('admissions', sa.Column('reason_for_admission', sa.Text(), nullable=True))
    
    # Rename admission_status to status (via drop and recreate since PostgreSQL doesn't have direct rename for columns with constraints)
    # First, copy data from admission_status to status column (create new column first)
    op.add_column('admissions', sa.Column('status_new', sa.String(), nullable=True))
    
    # Copy existing data
    op.execute('UPDATE admissions SET status_new = admission_status')
    
    # Drop old column and rename new one
    op.drop_column('admissions', 'admission_status')
    op.execute('ALTER TABLE admissions RENAME COLUMN status_new TO status')
    
    # Set default value for status
    op.alter_column('admissions', 'status', existing_type=sa.String(), server_default='ADMITTED')
    
    # Create foreign key constraints for ward_id and room_id
    op.create_foreign_key(
        'fk_admissions_ward_id',
        'admissions',
        'wards',
        ['ward_id'],
        ['ward_id'],
        ondelete='SET NULL'
    )
    
    op.create_foreign_key(
        'fk_admissions_room_id',
        'admissions',
        'rooms',
        ['room_id'],
        ['room_id'],
        ondelete='SET NULL'
    )
    
    # Remove old columns that are no longer needed
    op.drop_column('admissions', 'ward')
    op.drop_column('admissions', 'room_number')
    op.drop_column('admissions', 'remarks')
    op.drop_column('admissions', 'created_by')
    op.drop_column('admissions', 'updated_by')


def downgrade() -> None:
    """Revert admissions table to old schema."""
    # Add back removed columns
    op.add_column('admissions', sa.Column('ward', sa.String(), nullable=True))
    op.add_column('admissions', sa.Column('room_number', sa.String(), nullable=True))
    op.add_column('admissions', sa.Column('remarks', sa.Text(), nullable=True))
    op.add_column('admissions', sa.Column('created_by', sa.Integer(), nullable=True))
    op.add_column('admissions', sa.Column('updated_by', sa.Integer(), nullable=True))
    
    # Rename status back to admission_status
    op.add_column('admissions', sa.Column('admission_status_old', sa.String(), nullable=True))
    op.execute('UPDATE admissions SET admission_status_old = status')
    op.drop_column('admissions', 'status')
    op.execute('ALTER TABLE admissions RENAME COLUMN admission_status_old TO admission_status')
    
    # Drop new columns
    op.drop_constraint('fk_admissions_room_id', 'admissions', type_='foreignkey')
    op.drop_constraint('fk_admissions_ward_id', 'admissions', type_='foreignkey')
    op.drop_column('admissions', 'room_id')
    op.drop_column('admissions', 'ward_id')
    op.drop_column('admissions', 'reason_for_admission')
