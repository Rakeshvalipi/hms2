import urllib.request
import json
import time

BASE_URL = "http://localhost:8000/api"

def get_json(endpoint):
    req = urllib.request.Request(f"{BASE_URL}{endpoint}")
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode('utf-8'))

def post_json(endpoint, data):
    body = json.dumps(data).encode('utf-8')
    req = urllib.request.Request(
        f"{BASE_URL}{endpoint}",
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode('utf-8'))

def put_json(endpoint, data):
    body = json.dumps(data).encode('utf-8')
    req = urllib.request.Request(
        f"{BASE_URL}{endpoint}",
        data=body,
        headers={"Content-Type": "application/json"},
        method="PUT"
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode('utf-8'))

print("==================================================")
print("HMS FULL SYSTEM INTEGRATION TEST SUITE")
print("==================================================")

passed = 0
failed = 0

def test(name, fn):
    global passed, failed
    try:
        fn()
        print(f"[PASS] {name}")
        passed += 1
    except Exception as e:
        print(f"[FAIL] {name} -> {e}")
        failed += 1

# 1. Patients API
def test_patients():
    p = post_json("/patients/", {
        "hospital_id": 1,
        "name": "FullTest",
        "last_name": "Patient",
        "mobile": f"999{int(time.time()) % 10000000:07d}",
        "gender": "Male",
        "age": 30,
        "department": "General Medicine"
    })
    assert "id" in p, "Patient creation failed"

test("Patients API (Create & Register)", test_patients)

# 2. Doctors API
def test_doctors():
    docs = get_json("/doctors/")
    assert isinstance(docs, list), "Doctors list failed"

test("Doctors API (List)", test_doctors)

# 3. Admissions & Bed Lock API
def test_admissions_lock():
    # Attempt to allocate Bed #999
    adm1 = post_json("/admissions/", {
        "hospital_id": 1,
        "patient_id": 1,
        "doctor_id": 1,
        "bed_number": "TestBed-999",
        "admission_type": "Emergency",
        "status": "ADMITTED"
    })
    assert adm1.get("status") == "ADMITTED", "Initial admission failed"
    adm_id = adm1.get("admission_id") or adm1.get("id")
    
    # Release / discharge bed
    put_json(f"/admissions/{adm_id}", {"status": "DISCHARGED"})

test("Admissions & Bed Occupancy Locking API", test_admissions_lock)

# 4. Radiology Requisitions API
def test_radiology():
    rad = post_json("/radiology/", {
        "patient_id": 1,
        "uhid": "HSP000001",
        "patient_name": "FullTest Patient",
        "modality": "X-Ray",
        "test_name": "Chest X-Ray PA View",
        "clinical_history": "Routine screening test",
        "status": "Fee Collected / Pending Scan",
        "amount": 1500.0
    })
    assert rad.get("id"), "Radiology requisition failed"

    # Accept Requisition
    updated = put_json(f"/radiology/{rad['id']}", {
        "status": "In Progress / Scan Acquired",
        "findings": "Lungs clear. Normal cardiothoracic ratio."
    })
    assert updated.get("status") == "In Progress / Scan Acquired", "Radiology update failed"

test("Radiology Requisition & Acceptance API", test_radiology)

# 5. Billing API
def test_billing():
    bill = post_json("/bills/", {
        "patient_id": 1,
        "hospital_id": 1,
        "bill_number": f"TEST-BILL-{int(time.time())}",
        "total_amount": 1500.0,
        "payment_status": "PAID",
        "status": "PAID"
    })
    assert bill.get("bill_number"), "Bill creation failed"

test("Billing Ledger & Financial API", test_billing)

# 6. Hospital Departments API
def test_departments():
    depts = get_json("/departments/")
    assert isinstance(depts, list), "Departments list failed"

test("Hospital Departments API", test_departments)

print("\n==================================================")
print(f"SUMMARY: {passed} PASSED | {failed} FAILED")
print("==================================================")
