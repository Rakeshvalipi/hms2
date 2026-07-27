"""Add foreign key constraints for ward_id and room_id"""
import os
import sys
from sqlalchemy import text, create_engine

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import Settings

settings = Settings()
engine = create_engine(settings.database_url)

try:
    with engine.connect() as conn:
        # Check if constraints exist, and add if they don't
        
        # Check and add fk_admissions_ward_id
        result = conn.execute(text("""
            SELECT constraint_name FROM information_schema.table_constraints 
            WHERE table_name = 'admissions' AND constraint_name = 'fk_admissions_ward_id'
        """))
        
        if not result.fetchone():
            conn.execute(text("""
                ALTER TABLE admissions 
                ADD CONSTRAINT fk_admissions_ward_id 
                FOREIGN KEY (ward_id) REFERENCES wards(ward_id) ON DELETE SET NULL
            """))
            conn.commit()
            print("✓ Added foreign key constraint: fk_admissions_ward_id")
        else:
            print("ℹ Foreign key constraint fk_admissions_ward_id already exists")
        
        # Check and add fk_admissions_room_id
        result = conn.execute(text("""
            SELECT constraint_name FROM information_schema.table_constraints 
            WHERE table_name = 'admissions' AND constraint_name = 'fk_admissions_room_id'
        """))
        
        if not result.fetchone():
            conn.execute(text("""
                ALTER TABLE admissions 
                ADD CONSTRAINT fk_admissions_room_id 
                FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE SET NULL
            """))
            conn.commit()
            print("✓ Added foreign key constraint: fk_admissions_room_id")
        else:
            print("ℹ Foreign key constraint fk_admissions_room_id already exists")
            
        print("\n✓ All foreign key constraints are in place")
        
except Exception as e:
    print(f"✗ Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
