import sys
from pathlib import Path
from fastapi.testclient import TestClient

# Ensure workspace root is on sys.path so `hospital_management` imports work
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# Also add the internal package dir so `from app...` imports inside main.py work
HM = ROOT / "hospital_management"
if str(HM) not in sys.path:
    sys.path.insert(0, str(HM))

from hospital_management.app.main import app


def run_checks():
    client = TestClient(app)
    results = []

    # Create a hospital
    hospital_payload = {"name": "Test Hospital", "address": "123 Test St"}
    r = client.post("/hospitals/", json=hospital_payload)
    results.append(("create_hospital", r.status_code, r.json() if r.status_code < 500 else r.text))
    if r.status_code != 201:
        print("Hospital creation failed:", r.status_code, r.text)
        return
    hospital = r.json()

    # Create a user tied to the hospital
    import time
    unique = str(int(time.time()))[-6:]
    username = f"frontend_user_{unique}"
    user_payload = {
        "username": username,
        "email": f"{username}@example.com",
        "password": "Testpass1",
        "hospital_id": hospital["id"] if "id" in hospital else hospital.get("id") or hospital.get("hospital_id")
    }
    r = client.post("/users/", json=user_payload)
    results.append(("create_user", r.status_code, r.json() if r.status_code < 500 else r.text))
    if r.status_code in (200, 201):
        user = r.json()
    else:
        # If user already exists, fetch it
        if r.status_code == 400 and isinstance(r.json(), dict) and r.json().get("detail") == "Username or email already registered":
            r2 = client.get(f"/users/{user_payload['username']}")
            results.append(("get_existing_user", r2.status_code, r2.json() if r2.status_code < 500 else r2.text))
            if r2.status_code != 200:
                print("Failed to fetch existing user:", r2.status_code, r2.text)
                return
            user = r2.json()
        else:
            print("User creation failed:", r.status_code, r.text)
            return

    # Test login via POST using the same password we set
    login_payload = {"username": user_payload["username"], "password": user_payload["password"]}
    r = client.post("/users/login", json=login_payload)
    results.append(("login_post", r.status_code, r.json() if r.status_code < 500 else r.text))

    # Fetch user by username and by id
    r = client.get(f"/users/{user['username']}")
    results.append(("get_user_by_username", r.status_code, r.json() if r.status_code < 500 else r.text))
    r = client.get(f"/users/id/{user['id']}")
    results.append(("get_user_by_id", r.status_code, r.json() if r.status_code < 500 else r.text))

    # Check patient next-id and create a patient using static data from frontend
    r = client.get("/patients/next-id")
    results.append(("patients_next_id", r.status_code, r.json() if r.status_code < 500 else r.text))
    next_id = r.json().get("next_id") if r.status_code == 200 else None

    patient_payload = {
        "hospital_id": hospital.get("id") or hospital.get("hospital_id"),
        "name": "Frontend Patient",
        "gender": "Female",
        "date_of_birth": "1990-01-01",
        "blood_group": "A+",
        "mobile": "9000000000",
        "email": "patient@example.com",
        "address": "1 Frontend Ave",
        "emergency_contact_name": "EC",
        "emergency_contact_mobile": "9000000001",
        "status": "ACTIVE",
    }
    r = client.post("/patients/", json=patient_payload)
    results.append(("create_patient", r.status_code, r.json() if r.status_code < 500 else r.text))

    # Send static form data (departments, roles, rooms, wards) as frontend would
    static_payload = {
        "_default_hospital_id": hospital.get("id") or hospital.get("hospital_id"),
        "departments": [
            {"name": "Cardiology"},
            {"name": "Neurology"}
        ],
        "roles": [
            {"name": "doctor"},
            {"name": "nurse"}
        ],
        "rooms": [
            {"name": "Room 101", "capacity": 2},
            {"name": "Room 102", "capacity": 1}
        ],
        "wards": [
            {"name": "Ward A"},
            {"name": "Ward B"}
        ]
    }
    r = client.post("/static-data/import", json=static_payload)
    results.append(("static_import", r.status_code, r.json() if r.status_code < 500 else r.text))

    # Print a concise report
    print("API connectivity report:")
    for name, code, body in results:
        print(f"- {name}: status={code} body={body}")


if __name__ == "__main__":
    run_checks()
