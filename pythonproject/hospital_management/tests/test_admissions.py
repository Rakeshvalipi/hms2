def test_read_admissions_returns_ok(client):
    response = client.get("/admissions/")
    assert response.status_code == 200
    assert response.json() == []


def test_create_admission_returns_created(client, hospital_data, patient_data, doctor_data):
    payload = {
        "hospitalId": hospital_data.id,
        "patientId": patient_data["PAT001"].id,
        "doctorId": doctor_data["DOC001"].id,
        "admissionDate": "2026-07-11",
        "admissionStatus": "admitted",
        "patientName": "John Doe",
        "doctorName": "Dr. Smith",
    }

    response = client.post("/admissions/", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert data["patient_name"] == payload["patientName"]
    assert data["doctor_name"] == payload["doctorName"]
    assert data["admission_status"] == payload["admissionStatus"].upper()
    assert data["admission_id"] == 1


def test_update_admission_returns_updated_data(client, hospital_data, patient_data, doctor_data):
    create_response = client.post(
        "/admissions/",
        json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "admission_status": "ADMITTED",
        },
    )

    admission_id = create_response.json()["admission_id"]
    response = client.put(
        f"/admissions/{admission_id}",
        json={"admission_status": "DISCHARGED", "remarks": "Recovered"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["admission_status"] == "DISCHARGED"
    assert data["remarks"] == "Recovered"


def test_delete_admission_returns_success(client, hospital_data, patient_data, doctor_data):
    create_response = client.post(
        "/admissions/",
        json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "admission_status": "ADMITTED",
        },
    )

    admission_id = create_response.json()["admission_id"]
    response = client.delete(f"/admissions/{admission_id}")

    assert response.status_code == 200
    assert response.json()["message"] == "Admission deleted successfully"


def test_create_admission_returns_integer_id_and_admission_number(client, hospital_data, patient_data, doctor_data):
    response = client.post(
        "/admissions/",
        json={
            "hospitalId": hospital_data.id,
            "patientId": patient_data["PAT001"].id,
            "doctorId": doctor_data["DOC001"].id,
            "admissionDate": "2026-07-11",
            "admissionStatus": "ADMITTED",
            "patientName": "John Doe",
            "doctorName": "Dr. Smith",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["admission_id"], int)
    assert isinstance(data["admission_number"], str)
    assert data["admission_number"].startswith("ADM")
