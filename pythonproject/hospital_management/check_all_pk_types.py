"""Check all table primary key types"""
import os
import sys
from sqlalchemy import text, create_engine

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import Settings

settings = Settings()
engine = create_engine(settings.database_url)

# List of tables and their expected primary key columns
tables_to_check = {
    'patients': 'patient_id',
    'doctors': 'doctor_id',
    'medicines': 'medicine_id',
    'appointments': 'appointment_id',
    'prescriptions': 'prescription_id',
    'bills': 'bill_id',
    'admissions': 'admission_id',
    'payments': 'payment_id',
}

print("Primary Key Column Types:")
print("=" * 80)

with engine.connect() as conn:
    for table, pk_col in tables_to_check.items():
        try:
            result = conn.execute(text(f"""
                SELECT data_type
                FROM information_schema.columns 
                WHERE table_name = '{table}' AND column_name = '{pk_col}'
            """))
            row = result.fetchone()
            if row:
                print(f"{table:<20} {pk_col:<20} {row[0]}")
        except Exception as e:
            print(f"{table:<20} {pk_col:<20} ERROR: {str(e)}")
