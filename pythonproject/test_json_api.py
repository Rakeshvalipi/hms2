import json
import urllib.request

BASE_URL = "http://127.0.0.1:8000"

def get_json(endpoint):
    url = f"{BASE_URL}{endpoint}"
    req = urllib.request.Request(url, headers={"Accept": "application/json"})
    try:
        with urllib.request.urlopen(req) as response:
            res_body = response.read().decode('utf-8')
            return json.loads(res_body)
    except Exception as e:
        return {"error": str(e)}

def post_json(endpoint, data):
    url = f"{BASE_URL}{endpoint}"
    json_data = json.dumps(data).encode('utf-8')
    req = urllib.request.Request(
        url,
        data=json_data,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST"
    )
    try:
        with urllib.request.urlopen(req) as response:
            res_body = response.read().decode('utf-8')
            return json.loads(res_body)
    except Exception as e:
        return {"error": str(e)}

if __name__ == "__main__":
    print("--- 1. Testing POST /api/radiology/ (Create Report) ---")
    sample_payload = {
        "patient_id": 1,
        "uhid": "UHID-2026-0001",
        "patient_name": "John Doe",
        "modality": "Digital X-Ray",
        "test_name": "Chest X-Ray PA View",
        "clinical_history": "Persistent cough and dyspnea.",
        "technique": "Digital radiography PA projection.",
        "findings": "Bilateral lung fields clear. Cardiac size normal.",
        "impression": "Normal chest radiograph.",
        "radiologist_name": "Dr. Robert Vance, MD Radiology",
        "status": "Approved & Signed",
        "amount": 2500.0
    }
    create_res = post_json("/api/radiology/", sample_payload)
    print(json.dumps(create_res, indent=2))

    print("\n--- 2. Testing GET /api/radiology/ (List Radiology Reports) ---")
    list_res = get_json("/api/radiology/")
    print(json.dumps(list_res, indent=2))

    print("\n--- 3. Testing GET /api/radiology/?patient_id=1 (Filtered Query) ---")
    filter_res = get_json("/api/radiology/?patient_id=1")
    print(json.dumps(filter_res, indent=2))
