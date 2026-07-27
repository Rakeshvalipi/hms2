"""Create sequence for PAT-prefixed patient IDs and set default

Revision ID: 003_patient_id_sequence
Revises: 002_normalize_status
Create Date: 2026-07-15 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '003_patient_id_sequence'
down_revision = '002_normalize_status'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Compute next sequence start based on existing patient_id values.
    # Handles existing PATxxxxx format or plain numeric ids.
    op.execute("""
    DO $$
    DECLARE
        start_val bigint := 1;
        max_val bigint := 0;
    BEGIN
        -- Extract numeric part from PAT00001 or numeric ids
        SELECT COALESCE(MAX(
            CASE
                WHEN patient_id ~ '^PAT\\d+$' THEN (substring(patient_id from 4))::bigint
                WHEN patient_id ~ '^\\d+$' THEN patient_id::bigint
                ELSE 0
            END
        ), 0) INTO max_val FROM patients;
        start_val := max_val + 1;
        -- Create sequence starting at computed value
        EXECUTE format('CREATE SEQUENCE IF NOT EXISTS patient_id_seq START WITH %s;', start_val);
        -- Ensure column type is text
        BEGIN
            EXECUTE 'ALTER TABLE patients ALTER COLUMN patient_id TYPE varchar';
        EXCEPTION WHEN undefined_column THEN
            NULL;
        END;
        -- Set default to PAT + zero-padded sequence
        EXECUTE "ALTER TABLE patients ALTER COLUMN patient_id SET DEFAULT ( 'PAT' || lpad(nextval('patient_id_seq')::text,5,'0') );";
    END$$;
    """)


def downgrade() -> None:
    # Remove default and drop sequence
    op.execute("ALTER TABLE patients ALTER COLUMN patient_id DROP DEFAULT;")
    op.execute("DROP SEQUENCE IF EXISTS patient_id_seq;")
