"""
Tests for Bill endpoints
"""
import pytest
from datetime import date


class TestBillCreate:
    """Test creating bills"""
    
    def test_create_bill_success(self, client, hospital_data, patient_data):
        """Test successfully creating a bill"""
        response = client.post("/bills/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "bill_number": "BILL_NEW001",
            "bill_date": "2026-07-08",
            "consultation_fee": 500.0,
            "room_charges": 2000.0,
            "medicine_charges": 500.0,
            "other_charges": 100.0,
            "total_amount": 3100.0,
            "payment_status": "PENDING",
            "status": "ACTIVE"
        })
        assert response.status_code == 201
        data = response.json()
        assert data["bill_number"] == "BILL_NEW001"
        assert data["total_amount"] == 3100.0
    
    def test_create_bill_future_date(self, client, hospital_data, patient_data):
        """Test creating bill with future date"""
        response = client.post("/bills/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "bill_number": "BILL_NEW002",
            "bill_date": "2030-07-08",
            "total_amount": 1000.0
        })
        assert response.status_code == 422
    
    def test_create_bill_negative_amount(self, client, hospital_data, patient_data):
        """Test creating bill with negative amount"""
        response = client.post("/bills/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "bill_number": "BILL_NEW003",
            "total_amount": -1000.0
        })
        assert response.status_code == 422
    
    def test_create_bill_invalid_payment_status(self, client, hospital_data, patient_data):
        """Test creating bill with invalid payment status"""
        response = client.post("/bills/", json={
            "hospital_id": hospital_data.id,
            "patient_id": patient_data["PAT001"].id,
            "bill_number": "BILL_NEW004",
            "payment_status": "INVALID"
        })
        assert response.status_code == 422


class TestBillRead:
    """Test reading bills"""
    
    def test_read_all_bills(self, client, bill_data):
        """Test reading all bills"""
        response = client.get("/bills/")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 1
    
    def test_read_bill_by_id(self, client, bill_data):
        """Test reading a specific bill"""
        bill = bill_data[0]
        response = client.get(f"/bills/{bill.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["bill_number"] == "BILL001"


class TestBillUpdate:
    """Test updating bills"""
    
    def test_update_bill_success(self, client, bill_data):
        """Test successfully updating a bill"""
        bill = bill_data[0]
        response = client.put(f"/bills/{bill.id}", json={
            "hospital_id": bill.hospital_id,
            "patient_id": bill.patient_id,
            "bill_number": "BILL001",
            "total_amount": 4000.0,
            "status": "ACTIVE"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["total_amount"] == 4000.0


class TestBillDelete:
    """Test deleting bills"""
    
    def test_delete_bill_success(self, client, bill_data):
        """Test successfully deleting a bill"""
        bill = bill_data[0]
        response = client.delete(f"/bills/{bill.id}")
        assert response.status_code == 200
