from app.core.config import Settings
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError

s = Settings()
print('Using DATABASE_URL from settings builder:')
try:
    print(s.database_url)
except Exception as e:
    print('Error reading settings:', e)

url = s.database_url
print('Creating engine for:', url)
engine = create_engine(url)
try:
    conn = engine.connect()
    print('Connected successfully')
    conn.close()
except OperationalError as e:
    print('OperationalError:', e)
except Exception as e:
    print('Other error:', type(e).__name__, e)
