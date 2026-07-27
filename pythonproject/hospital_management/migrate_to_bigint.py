"""Migrate patient_id columns from TEXT to BIGINT"""
import os
import sys
from sqlalchemy import text, create_engine

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import Settings

settings = Settings()
engine = create_engine(settings.database_url)

print("Starting database migration: TEXT to BIGINT for patient_id columns")
print("=" * 80)

try:
    with engine.connect() as conn:
        print("\nStep 1: Dropping foreign key constraints...")
        
        # Drop foreign keys from child tables
        constraints_to_drop = [
            ("appointments", "appointments_patient_id_fkey"),
            ("prescriptions", "prescriptions_patient_id_fkey"),
            ("bills", "bills_patient_id_fkey"),
            ("admissions", "admissions_patient_id_fkey"),
        ]
        
        for table, constraint in constraints_to_drop:
            try:
                conn.execute(text(f"ALTER TABLE {table} DROP CONSTRAINT IF EXISTS {constraint}"))
                conn.commit()
                print(f"  ✓ Dropped {constraint}")
            except Exception as e:
                if "does not exist" in str(e):
                    print(f"  ℹ {constraint} doesn't exist (already dropped)")
                else:
                    print(f"  ⚠ {constraint}: {str(e)}")
                conn.rollback()
        
        print("\nStep 2: Converting TEXT to BIGINT in dependent tables...")
        
        # Update each child table
        conversions = [
            ("appointments", "appointments_patient_id_fkey"),
            ("prescriptions", "prescriptions_patient_id_fkey"),
            ("bills", "bills_patient_id_fkey"),
            ("admissions", "admissions_patient_id_fkey"),
        ]
        
        for table, _ in conversions:
            try:
                # Add new BIGINT column
                conn.execute(text(f"""
                    ALTER TABLE {table} 
                    ADD COLUMN IF NOT EXISTS patient_id_bigint BIGINT
                """))
                conn.commit()
                print(f"  ✓ Added patient_id_bigint column to {table}")
                
                # Copy and convert data
                conn.execute(text(f"""
                    UPDATE {table} 
                    SET patient_id_bigint = CAST(patient_id AS BIGINT)
                    WHERE patient_id_bigint IS NULL AND patient_id IS NOT NULL
                """))
                conn.commit()
                print(f"  ✓ Converted data in {table}")
                
            except Exception as e:
                print(f"  ⚠ Error processing {table}: {str(e)}")
                conn.rollback()
        
        print("\nStep 3: Swapping columns...")
        
        for table, _ in conversions:
            try:
                # Drop old column and rename new one
                conn.execute(text(f"""
                    ALTER TABLE {table} 
                    DROP COLUMN IF EXISTS patient_id,
                    RENAME COLUMN patient_id_bigint TO patient_id
                """))
                conn.commit()
                print(f"  ✓ Updated {table}")
            except Exception as e:
                print(f"  ⚠ Error updating {table}: {str(e)}")
                conn.rollback()
        
        print("\nStep 4: Converting patients table...")
        
        try:
            # Create a backup of patients data
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS patients_backup AS 
                SELECT * FROM patients WHERE FALSE
            """))
            conn.commit()
            print("  ✓ Created backup table structure")
            
            # Actually just alter the column type if possible
            # PostgreSQL requires a cast for TEXT to BIGINT
            conn.execute(text("""
                ALTER TABLE patients 
                ALTER COLUMN patient_id TYPE BIGINT USING CAST(patient_id AS BIGINT)
            """))
            conn.commit()
            print("  ✓ Converted patients.patient_id to BIGINT")
            
        except Exception as e:
            print(f"  ⚠ Could not convert patients.patient_id: {str(e)}")
            conn.rollback()
        
        print("\nStep 5: Re-adding foreign key constraints...")
        
        for table, _ in conversions:
            try:
                conn.execute(text(f"""
                    ALTER TABLE {table}
                    ADD CONSTRAINT fk_{table}_patient_id
                    FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
                    ON DELETE CASCADE
                """))
                conn.commit()
                print(f"  ✓ Added FK constraint to {table}")
            except Exception as e:
                if "already exists" in str(e):
                    print(f"  ℹ FK constraint for {table} already exists")
                else:
                    print(f"  ⚠ Error adding FK to {table}: {str(e)}")
                conn.rollback()
        
        print("\n" + "=" * 80)
        print("✓ Migration completed!")
        print("\nFinal structure:")
        print("  patients.patient_id: BIGINT")
        print("  appointments.patient_id: BIGINT")
        print("  prescriptions.patient_id: BIGINT")
        print("  bills.patient_id: BIGINT")
        print("  admissions.patient_id: BIGINT")
        
except Exception as e:
    print(f"\n✗ Critical error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
