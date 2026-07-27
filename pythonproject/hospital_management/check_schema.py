"""Check patients table schema"""
import os
import sys
from sqlalchemy import text, create_engine

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import Settings

settings = Settings()
engine = create_engine(settings.database_url)

with engine.connect() as conn:
    # Get column information
    result = conn.execute(text("""
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'patients'
        ORDER BY ordinal_position
    """))
    
    print("Patients table columns:")
    print("-" * 60)
    for row in result:
        print(f"  {row[0]:<30} {row[1]:<20} nullable={row[2]}")
    
    # Try a simple query
    print("\n\nAttempting to query first patient:")
    print("-" * 60)
    try:
        result = conn.execute(text("SELECT * FROM patients LIMIT 1"))
        print(result.fetchone())
    except Exception as e:
        print(f"Error: {e}")
