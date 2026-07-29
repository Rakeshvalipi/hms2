"""Auto-migrate radiology_reports table schema to PostgreSQL database"""
import os
import sys
from sqlalchemy import text, create_engine

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from app.core.config import Settings
    settings = Settings()
    db_url = settings.database_url
except Exception:
    db_url = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/hospital_db")

print(f"Connecting to database...")
engine = create_engine(db_url)

migration_steps = [
    (
        """
        CREATE TABLE IF NOT EXISTS radiology_reports (
            id BIGSERIAL PRIMARY KEY,
            patient_id BIGINT,
            uhid VARCHAR(100),
            patient_name VARCHAR(255),
            modality VARCHAR(100) DEFAULT 'Digital X-Ray',
            test_name VARCHAR(255) DEFAULT 'Chest X-Ray PA View',
            clinical_history TEXT,
            technique TEXT,
            findings TEXT,
            impression TEXT,
            radiologist_name VARCHAR(255) DEFAULT 'Dr. Robert Vance, MD Radiology',
            status VARCHAR(100) DEFAULT 'Approved & Signed',
            amount DOUBLE PRECISION DEFAULT 2500.0,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        """,
        "Created radiology_reports table"
    ),
    (
        "CREATE INDEX IF NOT EXISTS ix_radiology_reports_patient_id ON radiology_reports (patient_id);",
        "Created index on patient_id"
    ),
    (
        "CREATE INDEX IF NOT EXISTS ix_radiology_reports_uhid ON radiology_reports (uhid);",
        "Created index on uhid"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS modality VARCHAR(100);",
        "Ensured modality column"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS test_name VARCHAR(255);",
        "Ensured test_name column"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS clinical_history TEXT;",
        "Ensured clinical_history column"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS technique TEXT;",
        "Ensured technique column"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS findings TEXT;",
        "Ensured findings column"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS impression TEXT;",
        "Ensured impression column"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS radiologist_name VARCHAR(255);",
        "Ensured radiologist_name column"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS status VARCHAR(100);",
        "Ensured status column"
    ),
    (
        "ALTER TABLE radiology_reports ADD COLUMN IF NOT EXISTS amount DOUBLE PRECISION;",
        "Ensured amount column"
    )
]

try:
    with engine.connect() as conn:
        for sql, description in migration_steps:
            try:
                conn.execute(text(sql))
                conn.commit()
                print(f"  [OK] {description}")
            except Exception as e:
                print(f"  [INFO] {description} ({e})")
        print("\n[SUCCESS] Auto-migrated radiology_reports to PostgreSQL Database!")
except Exception as e:
    print(f"[ERROR] Database migration error: {e}")
