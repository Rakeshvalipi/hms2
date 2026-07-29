import json
import urllib.request

BASE_URL = "http://127.0.0.1:8000"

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
            return {"status_code": response.status, "data": json.loads(res_body)}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode('utf-8')
        try:
            return {"status_code": e.code, "error": json.loads(err_body)}
        except Exception:
            return {"status_code": e.code, "error": err_body}

def put_json(endpoint, data):
    url = f"{BASE_URL}{endpoint}"
    json_data = json.dumps(data).encode('utf-8')
    req = urllib.request.Request(
        url,
        data=json_data,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="PUT"
    )
    try:
        with urllib.request.urlopen(req) as response:
            res_body = response.read().decode('utf-8')
            return {"status_code": response.status, "data": json.loads(res_body)}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode('utf-8')
        try:
            return {"status_code": e.code, "error": json.loads(err_body)}
        except Exception:
            return {"status_code": e.code, "error": err_body}

if __name__ == "__main__":
    test_bed = "Bed #999"

    print(f"--- Step 1: Allocate {test_bed} to Patient 1 ---")
    payload1 = {
        "hospital_id": 1,
        "patient_id": 1,
        "doctor_id": 1,
        "bed_number": test_bed,
        "admission_type": "Emergency",
        "status": "ADMITTED"
    }
    res1 = post_json("/api/admissions/", payload1)
    print(f"Status Code: {res1['status_code']}")
    print(json.dumps(res1, indent=2))

    adm_id = res1.get("data", {}).get("admission_id") or res1.get("data", {}).get("admissionId")

    print(f"\n--- Step 2: Attempt to Allocate {test_bed} to Patient 2 (Should be BLOCKED) ---")
    payload2 = {
        "hospital_id": 1,
        "patient_id": 2,
        "doctor_id": 1,
        "bed_number": test_bed,
        "admission_type": "Routine",
        "status": "ADMITTED"
    }
    res2 = post_json("/api/admissions/", payload2)
    print(f"Status Code: {res2['status_code']}")
    print(json.dumps(res2, indent=2))

    if adm_id:
        print(f"\n--- Step 3: Discharge Patient 1 (Release {test_bed}) ---")
        res3 = put_json(f"/api/admissions/{adm_id}", {"status": "DISCHARGED"})
        print(f"Status Code: {res3['status_code']}")
        print(json.dumps(res3, indent=2))

        print(f"\n--- Step 4: Re-Attempt to Allocate {test_bed} to Patient 2 (Should NOW SUCCEED) ---")
        res4 = post_json("/api/admissions/", payload2)
        print(f"Status Code: {res4['status_code']}")
        print(json.dumps(res4, indent=2))
