from sqlalchemy import create_engine, text
from app.core.config import Settings

s = Settings()
engine = create_engine(s.database_url)

with engine.connect() as conn:
    print('Before sample:')
    res = conn.execute(text("SELECT user_id, username, status FROM users ORDER BY user_id LIMIT 10"))
    for row in res:
        print(row)

    print('\nUpdating statuses to uppercase...')
    conn.execute(text("UPDATE users SET status = UPPER(TRIM(status)) WHERE status IS NOT NULL"))
    conn.commit()

    print('\nAfter sample:')
    res = conn.execute(text("SELECT user_id, username, status FROM users ORDER BY user_id LIMIT 10"))
    for row in res:
        print(row)

print('\nDone')
