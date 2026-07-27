"""Check admissions table schema"""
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
        WHERE table_name = 'admissions'
        ORDER BY ordinal_position
    """))
    
    print("Admissions table columns:")
    print("-" * 70)
    for row in result:
        print(f"  {row[0]:<30} {row[1]:<25} nullable={row[2]}")
