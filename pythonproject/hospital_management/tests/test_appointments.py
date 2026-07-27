"""
Tests for Appointment endpoints
"""
import pytest
from datetime import date, time


class TestAppointmentCreate:
    """Test creating appointments"""
    
    def test_create_appointment_success(self, client, hospital_data, patient_data, doctor_data):
        """Test successfully creating an appointment"""
        response = client.post("/appointments/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "appointment_number": "APT_NEW001",
            "appointment_date": "2026-08-15",
            "appointment_time": "14:00",
            "symptoms": "Migraine",
            "status": "ACTIVE"
        })
        assert response.status_code == 201
        data = response.json()
        assert data["appointment_number"] == "APT_NEW001"
    
    def test_create_appointment_past_date(self, client, hospital_data, patient_data, doctor_data):
        """Test creating appointment with past date"""
        response = client.post("/appointments/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "appointment_number": "APT_NEW002",
            "appointment_date": "2020-01-01"  # Past date
        })
        assert response.status_code == 422
    
    def test_create_appointment_outside_hours(self, client, hospital_data, patient_data, doctor_data):
        """Test creating appointment outside hospital hours"""
        response = client.post("/appointments/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "appointment_number": "APT_NEW003",
            "appointment_date": "2026-08-15",
            "appointment_time": "20:00"  # Outside 9-6 hours
        })
        assert response.status_code == 422
    
    def test_create_appointment_long_symptoms(self, client, hospital_data, patient_data, doctor_data):
        """Test creating appointment with symptoms too long"""
        response = client.post("/appointments/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "appointment_number": "APT_NEW004",
            "symptoms": "x" * 501  # Too long
        })
        assert response.status_code == 422


class TestAppointmentRead:
    """Test reading appointments"""
    
    def test_read_all_appointments(self, client, appointment_data):
        """Test reading all appointments"""
        response = client.get("/appointments/")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 1
    
    def test_read_appointment_by_id(self, client, appointment_data):
        """Test reading a specific appointment"""
        appointment = appointment_data[0]
        response = client.get(f"/appointments/{appointment.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["appointment_number"] == "APT001"


class TestAppointmentUpdate:
    """Test updating appointments"""
    
    def test_update_appointment_success(self, client, appointment_data):
        """Test successfully updating an appointment"""
        appointment = appointment_data[0]
        response = client.put(f"/appointments/{appointment.id}", json={
            "hospital_id": appointment.hospital_id,
            "patient_id": appointment.patient_id,
            "doctor_id": appointment.doctor_id,
            "appointment_number": "APT001",
            "appointment_date": "2026-08-20",
            "status": "ACTIVE"
        })
        assert response.status_code == 200


class TestAppointmentDelete:
    """Test deleting appointments"""
    
    def test_delete_appointment_success(self, client, appointment_data):
        """Test successfully deleting an appointment"""
        appointment = appointment_data[0]
        response = client.delete(f"/appointments/{appointment.id}")
        assert response.status_code == 200
