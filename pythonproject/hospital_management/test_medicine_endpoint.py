from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

payload = {
    "hospital_id": 1,
    "name": "Paracetamol 425mg",
    "medicine_code": "PCM-653",
    "manufacturer": "ABC Pharma",
    "unit_price": 15.50,
    "stock_quantity": 100,
    "expiry_date": "2026-12-31",
    "status": "AVAILABLE"
}

response = client.post('/medicines/', json=payload)
print('status_code', response.status_code)
print('headers', response.headers)
print('text', response.text)
try:
    print('json', response.json())
except Exception as e:
    print('json error', e)
