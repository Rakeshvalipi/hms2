"""
Tests for Prescription endpoints
"""
import pytest
from datetime import date


class TestPrescriptionCreate:
    """Test creating prescriptions"""
    
    def test_create_prescription_success(self, client, hospital_data, patient_data, doctor_data, medicine_data):
        """Test successfully creating a prescription"""
        response = client.post("/prescriptions/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "medicine_id": medicine_data["MED001"].id,
            "prescription_date": "2026-07-07",
            "dosage": "250 mg",
            "frequency": "Twice a day",
            "duration": "7 days",
            "instructions": "Take with water",
            "status": "ACTIVE"
        })
        assert response.status_code == 201
        data = response.json()
        assert data["dosage"] == "250 mg"
    
    def test_create_prescription_invalid_dosage(self, client, hospital_data, patient_data, doctor_data, medicine_data):
        """Test creating prescription with invalid dosage"""
        response = client.post("/prescriptions/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "medicine_id": medicine_data["MED001"].id,
            "dosage": "x"  # Too short
        })
        assert response.status_code == 422
    
    def test_create_prescription_invalid_frequency(self, client, hospital_data, patient_data, doctor_data, medicine_data):
        """Test creating prescription with invalid frequency"""
        response = client.post("/prescriptions/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "medicine_id": medicine_data["MED001"].id,
            "frequency": "Invalid"
        })
        assert response.status_code == 422
    
    def test_create_prescription_long_instructions(self, client, hospital_data, patient_data, doctor_data, medicine_data):
        """Test creating prescription with instructions too long"""
        response = client.post("/prescriptions/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "doctor_id": doctor_data["DOC001"].id,
            "medicine_id": medicine_data["MED001"].id,
            "instructions": "x" * 501  # Too long
        })
        assert response.status_code == 422


class TestPrescriptionRead:
    """Test reading prescriptions"""
    
    def test_read_all_prescriptions(self, client, prescription_data):
        """Test reading all prescriptions"""
        response = client.get("/prescriptions/")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 1
    
    def test_read_prescription_by_id(self, client, prescription_data):
        """Test reading a specific prescription"""
        prescription = prescription_data[0]
        response = client.get(f"/prescriptions/{prescription.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["dosage"] == "500 mg"


class TestPrescriptionUpdate:
    """Test updating prescriptions"""
    
    def test_update_prescription_success(self, client, prescription_data):
        """Test successfully updating a prescription"""
        prescription = prescription_data[0]
        response = client.put(f"/prescriptions/{prescription.id}", json={
            "hospital_id": prescription.hospital_id,
            "patient_id": prescription.patient_id,
            "doctor_id": prescription.doctor_id,
            "medicine_id": prescription.medicine_id,
            "dosage": "1000 mg",
            "status": "ACTIVE"
        })
        assert response.status_code == 200


class TestPrescriptionDelete:
    """Test deleting prescriptions"""
    
    def test_delete_prescription_success(self, client, prescription_data):
        """Test successfully deleting a prescription"""
        prescription = prescription_data[0]
        response = client.delete(f"/prescriptions/{prescription.id}")
        assert response.status_code == 200
