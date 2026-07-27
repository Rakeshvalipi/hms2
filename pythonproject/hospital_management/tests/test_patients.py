"""
Tests for Patient endpoints
"""
import pytest
from datetime import date


class TestPatientCreate:
    """Test creating patients"""
    
    def test_create_patient_success(self, client, hospital_data):
        """Test successfully creating a patient"""
        response = client.post("/patients/", json={
            "hospital_id": hospital_data.id,
            "name": "Test Patient",
            "gender": "Male",
            "date_of_birth": "1995-05-15",
            "blood_group": "O+",
            "mobile": "9876543214",
            "email": "test@test.com",
            "address": "789 Test Lane",
            "emergency_contact_name": "Emergency Contact",
            "emergency_contact_mobile": "9876543215",
            "status": "ACTIVE"
        })
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Test Patient"
        assert data["mobile"] == "9876543214"
    
    def test_create_patient_invalid_mobile(self, client, hospital_data):
        """Test creating patient with invalid mobile"""
        response = client.post("/patients/", json={
            "hospital_id": hospital_data.id,
            "name": "Invalid Mobile",
            "mobile": "12345"  # Only 5 digits
        })
        assert response.status_code == 422
    
    def test_create_patient_invalid_blood_group(self, client, hospital_data):
        """Test creating patient with invalid blood group"""
        response = client.post("/patients/", json={
            "hospital_id": hospital_data.id,
            "name": "Invalid Blood",
            "blood_group": "XX+"  # Invalid
        })
        assert response.status_code == 422
    
    def test_create_patient_invalid_gender(self, client, hospital_data):
        """Test creating patient with invalid gender"""
        response = client.post("/patients/", json={
            "hospital_id": hospital_data.id,
            "name": "Invalid Gender",
            "gender": "Unknown"  # Invalid
        })
        assert response.status_code == 422
    
    def test_create_patient_future_dob(self, client, hospital_data):
        """Test creating patient with future date of birth"""
        response = client.post("/patients/", json={
            "hospital_id": hospital_data.id,
            "name": "Future DOB",
            "date_of_birth": "2030-01-01"
        })
        assert response.status_code == 422
    
    def test_create_patient_short_name(self, client, hospital_data):
        """Test creating patient with name too short"""
        response = client.post("/patients/", json={
            "hospital_id": hospital_data.id,
            "name": "A"  # Too short
        })
        assert response.status_code == 422
    
    def test_create_patient_invalid_email(self, client, hospital_data):
        """Test creating patient with invalid email"""
        response = client.post("/patients/", json={
            "hospital_id": hospital_data.id,
            "name": "Invalid Email",
            "email": "not-an-email"
        })
        assert response.status_code == 422


class TestPatientRead:
    """Test reading patients"""
    
    def test_read_all_patients(self, client, patient_data):
        """Test reading all patients"""
        response = client.get("/patients/")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 2
        assert any(p["patient_number"] == "PAT00001" for p in data)
    
    def test_read_patient_by_id(self, client, patient_data):
        """Test reading a specific patient"""
        patient = patient_data["PAT001"]
        response = client.get(f"/patients/{patient.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == patient.id
        assert data["patient_number"] == "PAT00001"
        assert data["name"] == "John"
    
    def test_read_patient_not_found(self, client):
        """Test reading non-existent patient"""
        response = client.get("/patients/99999")
        assert response.status_code == 404


class TestPatientUpdate:
    """Test updating patients"""
    
    def test_update_patient_success(self, client, patient_data):
        """Test successfully updating a patient"""
        patient = patient_data["PAT001"]
        response = client.put(f"/patients/{patient.id}", json={
            "hospital_id": patient.hospital_id,
            "name": "John Updated",
            "status": "ACTIVE"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "John Updated"
    
    def test_update_patient_invalid_mobile(self, client, patient_data):
        """Test updating patient with invalid mobile"""
        patient = patient_data["PAT001"]
        response = client.put(f"/patients/{patient.id}", json={
            "hospital_id": patient.hospital_id,
            "name": "John",
            "mobile": "123"  # Invalid
        })
        assert response.status_code == 422


class TestPatientDelete:
    """Test deleting patients"""
    
    def test_delete_patient_success(self, client, patient_data):
        """Test successfully deleting a patient"""
        patient = patient_data["PAT001"]
        response = client.delete(f"/patients/{patient.id}")
        assert response.status_code == 200
        
        # Verify patient is deleted
        response = client.get(f"/patients/{patient.id}")
        assert response.status_code == 404
    
    def test_delete_patient_not_found(self, client):
        """Test deleting non-existent patient"""
        response = client.delete("/patients/99999")
        assert response.status_code == 404


def test_create_patient_returns_integer_id_and_patient_number(client, hospital_data):
    response = client.post("/patients/", json={
        "hospital_id": hospital_data.id,
        "name": "Auto Numbered Patient",
        "gender": "Male",
        "date_of_birth": "1990-01-01",
        "blood_group": "A+",
        "mobile": "9876543210",
        "email": "autonumber@test.com",
        "address": "123 Test Street",
        "emergency_contact_name": "Emergency",
        "emergency_contact_mobile": "9876543211",
        "status": "ACTIVE"
    })

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], int)
    assert isinstance(data["patient_number"], str)
    assert data["patient_number"].startswith("PAT")
