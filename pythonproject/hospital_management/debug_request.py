from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
try:
    r = client.get('/users/')
    print('STATUS', r.status_code)
    print('BODY', r.text)
except Exception as e:
    import traceback
    traceback.print_exc()
    print('EXC', e)
