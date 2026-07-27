"""Direct SQL script to add patient_number column"""
import os
import sys
from sqlalchemy import text, create_engine

# Add the parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import Settings

settings = Settings()
engine = create_engine(settings.database_url)

with engine.connect() as conn:
    try:
        # Check if column already exists
        result = conn.execute(text("""
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = 'patients' AND column_name = 'patient_number'
        """))
        
        if result.fetchone():
            print("✓ Column 'patient_number' already exists in patients table")
        else:
            print("Adding 'patient_number' column to patients table...")
            conn.execute(text("""
                ALTER TABLE patients 
                ADD COLUMN patient_number VARCHAR
            """))
            conn.execute(text("""
                CREATE UNIQUE INDEX IF NOT EXISTS uq_patients_patient_number 
                ON patients (patient_number)
            """))
            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS ix_patients_patient_number 
                ON patients (patient_number)
            """))
            conn.commit()
            print("✓ Successfully added 'patient_number' column to patients table")
            
    except Exception as e:
        print(f"✗ Error: {e}")
        conn.rollback()
        sys.exit(1)
