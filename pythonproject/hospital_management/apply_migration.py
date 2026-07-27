"""Apply database migration to update admissions table schema"""
import os
import sys
from sqlalchemy import text, create_engine

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import Settings

settings = Settings()
engine = create_engine(settings.database_url)

migration_steps = [
    # Step 1: Add new columns
    ("ALTER TABLE admissions ADD COLUMN IF NOT EXISTS ward_id INTEGER", "Added ward_id column"),
    ("ALTER TABLE admissions ADD COLUMN IF NOT EXISTS room_id INTEGER", "Added room_id column"),
    ("ALTER TABLE admissions ADD COLUMN IF NOT EXISTS reason_for_admission TEXT", "Added reason_for_admission column"),
    ("ALTER TABLE admissions ADD COLUMN IF NOT EXISTS status VARCHAR DEFAULT 'ADMITTED'", "Added status column"),
    
    # Step 2: Migrate data from admission_status to status if it exists
    ("UPDATE admissions SET status = admission_status WHERE status IS NULL AND admission_status IS NOT NULL", "Migrated data from admission_status to status"),
    
    # Step 3: Drop old columns
    ("ALTER TABLE admissions DROP COLUMN IF EXISTS admission_status", "Dropped admission_status column"),
    ("ALTER TABLE admissions DROP COLUMN IF EXISTS ward", "Dropped ward column"),
    ("ALTER TABLE admissions DROP COLUMN IF EXISTS room_number", "Dropped room_number column"),
    ("ALTER TABLE admissions DROP COLUMN IF EXISTS remarks", "Dropped remarks column"),
    ("ALTER TABLE admissions DROP COLUMN IF EXISTS created_by", "Dropped created_by column"),
    ("ALTER TABLE admissions DROP COLUMN IF EXISTS updated_by", "Dropped updated_by column"),
]

try:
    with engine.connect() as conn:
        # Execute each migration step
        for sql, description in migration_steps:
            try:
                conn.execute(text(sql))
                conn.commit()
                print(f"  ✓ {description}")
            except Exception as e:
                # Ignore errors for idempotent operations (column already exists, etc.)
                if "already exists" in str(e) or "does not exist" in str(e):
                    print(f"  ℹ {description} (already done or doesn't apply)")
                else:
                    raise
        
        print("\n✓ Successfully applied database migration")
        print("  - Added ward_id, room_id, reason_for_admission, status columns")
        print("  - Migrated data from admission_status to status")
        print("  - Removed old columns (ward, room_number, remarks, created_by, updated_by)")
except Exception as e:
    print(f"✗ Error applying migration: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
