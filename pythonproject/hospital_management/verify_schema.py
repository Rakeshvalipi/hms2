"""Verify final schema after migration"""
import os
import sys
from sqlalchemy import text, create_engine

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import Settings

settings = Settings()
engine = create_engine(settings.database_url)

tables_to_check = {
    'patients': 'patient_id',
    'doctors': 'doctor_id',
    'medicines': 'medicine_id',
    'appointments': 'patient_id',
    'prescriptions': 'patient_id',
    'bills': 'patient_id',
    'admissions': 'patient_id',
    'payments': 'payment_id',
}

print("Final Schema Verification:")
print("=" * 80)

with engine.connect() as conn:
    for table, col in tables_to_check.items():
        result = conn.execute(text(f"""
            SELECT data_type
            FROM information_schema.columns 
            WHERE table_name = '{table}' AND column_name = '{col}'
        """))
        row = result.fetchone()
        if row:
            dtype = row[0]
            status = "✓" if "bigint" in dtype.lower() or "integer" in dtype.lower() else "⚠"
            print(f"{status} {table:<20} {col:<20} {dtype}")
        else:
            print(f"✗ {table:<20} {col:<20} NOT FOUND")
