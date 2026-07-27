"""Fix column renaming - drop old TEXT columns and rename BIGINT columns"""
import os
import sys
from sqlalchemy import text, create_engine

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import Settings

settings = Settings()
engine = create_engine(settings.database_url)

tables = ["appointments", "prescriptions", "bills", "admissions"]

print("Fixing column renaming...")
print("=" * 80)

try:
    with engine.connect() as conn:
        for table in tables:
            try:
                # Drop old TEXT column
                conn.execute(text(f"ALTER TABLE {table} DROP COLUMN IF EXISTS patient_id"))
                conn.commit()
                print(f"✓ Dropped old patient_id from {table}")
            except Exception as e:
                print(f"⚠ Error dropping patient_id from {table}: {str(e)}")
                conn.rollback()
            
            try:
                # Rename BIGINT column to patient_id
                conn.execute(text(f"ALTER TABLE {table} RENAME COLUMN patient_id_bigint TO patient_id"))
                conn.commit()
                print(f"✓ Renamed patient_id_bigint to patient_id in {table}")
            except Exception as e:
                print(f"⚠ Error renaming column in {table}: {str(e)}")
                conn.rollback()
        
        print("\n" + "=" * 80)
        print("✓ Column renaming completed!")
        
except Exception as e:
    print(f"\n✗ Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
