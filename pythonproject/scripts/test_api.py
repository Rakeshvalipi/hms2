"""Simple test script to seed basic data and verify key endpoints.

Run from project root with:

    .venv\Scripts\python.exe scripts\test_api.py

It will:
- list roles
- ensure a hospital exists (create if none)
- register an admin via /auth/register-admin
- create a sample user via /users/
- print status codes and responses
"""

import requests
import sys

BASE = "http://127.0.0.1:8000"


def safe_post(path, payload):
    url = BASE + path
    try:
        r = requests.post(url, json=payload, timeout=10)
        print(f"POST {path} -> {r.status_code}")
        try:
            print(r.json())
        except Exception:
            print(r.text)
        return r
    except Exception as e:
        print(f"POST {path} error:", e)
        return None


def safe_get(path):
    url = BASE + path
    try:
        r = requests.get(url, timeout=10)
        print(f"GET {path} -> {r.status_code}")
        try:
            print(r.json())
        except Exception:
            print(r.text)
        return r
    except Exception as e:
        print(f"GET {path} error:", e)
        return None


if __name__ == '__main__':
    print('Checking roles...')
    safe_get('/roles/')

    # Ensure a hospital exists
    h = safe_get('/hospitals/')
    hospital_id = None
    if h and h.status_code == 200:
        data = h.json()
        if isinstance(data, list) and len(data) > 0:
            hospital_id = data[0].get('id')
            print('Using existing hospital id', hospital_id)
    if not hospital_id:
        print('Creating test hospital...')
        resp = safe_post('/hospitals/', {'name':'Test Hospital','address':'','phone':'0000000000','email':'test@example.com'})
        if resp and resp.status_code in (200,201):
            hospital_id = resp.json().get('id')
            print('Created hospital id', hospital_id)

    if not hospital_id:
        print('No hospital available; aborting user creation tests.')
        sys.exit(1)

    # Register admin
    print('\nRegistering admin...')
    admin_payload = {
        'username':'admin_test',
        'email':'admin_test@example.com',
        'password':'AdminPass123!',
        'hospital_id': hospital_id,
        'mobile':'1234567890',
        'status':'ACTIVE'
    }
    safe_post('/auth/register-admin', admin_payload)

    # Create a normal user
    print('\nCreating sample user...')
    user_payload = {
        'username':'user_test',
        'email':'user_test@example.com',
        'password':'UserPass123!',
        'hospital_id': hospital_id,
        'mobile':'0987654321',
        'status':'ACTIVE'
    }
    safe_post('/users/', user_payload)

    print('\nFinal checks...')
    safe_get('/users/')
    safe_get('/hospitals/')
    safe_get('/roles/')
