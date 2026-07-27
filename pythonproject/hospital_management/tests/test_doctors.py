"""
Tests for Doctor endpoints
"""
import pytest
from datetime import date


class TestDoctorCreate:
    """Test creating doctors"""
    
    def test_create_doctor_success(self, client, hospital_data, department_data, user_data, role_data):
        """Test successfully creating a doctor"""
        response = client.post("/doctors/", json={
            "hospital_id": hospital_data.id,
            "department_id": department_data["Cardiology"].id,
            "user_id": user_data["doctor_john"].id,
            "role_id": role_data["Doctor"].id,
            "name": "Dr. New Doctor",
            "doctor_code": "DOC_NEW001",
            "gender": "Female",
            "date_of_birth": "1985-03-20",
            "mobile": "9876543225",
            "email": "newdoc@test.com",
            "qualification": "MBBS",
            "specialization": "Cardiology",
            "experience_years": 10,
            "consultation_fee": 600.0,
            "joining_date": "2015-01-01",
            "status": "ACTIVE"
        })
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Dr. New Doctor"
        assert data["consultation_fee"] == 600.0
    
    def test_create_doctor_invalid_dob_too_young(self, client, hospital_data, department_data, user_data, role_data):
        """Test creating doctor with DOB too recent (< 18 years)"""
        response = client.post("/doctors/", json={
            "hospital_id": hospital_data.id,
            "department_id": department_data["Cardiology"].id,
            "user_id": user_data["doctor_john"].id,
            "role_id": role_data["Doctor"].id,
            "name": "Too Young",
            "date_of_birth": "2010-01-01"  # Too young
        })
        assert response.status_code == 422
    
    def test_create_doctor_invalid_dob_too_old(self, client, hospital_data, department_data, user_data, role_data):
        """Test creating doctor with DOB too old (> 100 years)"""
        response = client.post("/doctors/", json={
            "hospital_id": hospital_data.id,
            "department_id": department_data["Cardiology"].id,
            "user_id": user_data["doctor_john"].id,
            "role_id": role_data["Doctor"].id,
            "name": "Too Old",
            "date_of_birth": "1900-01-01"  # Too old
        })
        assert response.status_code == 422
    
    def test_create_doctor_future_joining_date(self, client, hospital_data, department_data, user_data, role_data):
        """Test creating doctor with future joining date"""
        response = client.post("/doctors/", json={
            "hospital_id": hospital_data.id,
            "department_id": department_data["Cardiology"].id,
            "user_id": user_data["doctor_john"].id,
            "role_id": role_data["Doctor"].id,
            "name": "Future Join",
            "joining_date": "2030-01-01"
        })
        assert response.status_code == 422
    
    def test_create_doctor_invalid_experience(self, client, hospital_data, department_data, user_data, role_data):
        """Test creating doctor with invalid experience years"""
        response = client.post("/doctors/", json={
            "hospital_id": hospital_data.id,
            "department_id": department_data["Cardiology"].id,
            "user_id": user_data["doctor_john"].id,
            "role_id": role_data["Doctor"].id,
            "name": "Invalid Exp",
            "experience_years": 100  # Out of range
        })
        assert response.status_code == 422


class TestDoctorRead:
    """Test reading doctors"""
    
    def test_read_all_doctors(self, client, doctor_data):
        """Test reading all doctors"""
        response = client.get("/doctors/")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 1
    
    def test_read_doctor_by_id(self, client, doctor_data):
        """Test reading a specific doctor"""
        doctor = doctor_data["DOC001"]
        response = client.get(f"/doctors/{doctor.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["doctor_code"] == "DOC001"
        assert data["name"] == "Dr. John"


class TestDoctorUpdate:
    """Test updating doctors"""
    
    def test_update_doctor_success(self, client, doctor_data):
        """Test successfully updating a doctor"""
        doctor = doctor_data["DOC001"]
        response = client.put(f"/doctors/{doctor.id}", json={
            "hospital_id": doctor.hospital_id,
            "department_id": doctor.department_id,
            "name": "Dr. John Updated",
            "consultation_fee": 700.0,
            "status": "ACTIVE"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["consultation_fee"] == 700.0


class TestDoctorDelete:
    """Test deleting doctors"""
    
    def test_delete_doctor_success(self, client, doctor_data):
        """Test successfully deleting a doctor"""
        doctor = doctor_data["DOC001"]
        response = client.delete(f"/doctors/{doctor.id}")
        assert response.status_code == 200
