"""
Tests for Medicine endpoints
"""
import pytest
from datetime import date


class TestMedicineCreate:
    """Test creating medicines"""
    
    def test_create_medicine_success(self, client, hospital_data):
        """Test successfully creating a medicine"""
        response = client.post("/medicines/", json={
            "hospital_id": hospital_data.id,
            "name": "Ibuprofen 400mg",
            "medicine_code": "MED_NEW001",
            "manufacturer": "Test Pharma",
            "unit_price": 35.0,
            "stock_quantity": 200,
            "expiry_date": "2028-12-31",
            "status": "AVAILABLE"
        })
        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Ibuprofen 400mg"
        assert data["unit_price"] == 35.0
    
    def test_create_medicine_invalid_price(self, client, hospital_data):
        """Test creating medicine with invalid price"""
        response = client.post("/medicines/", json={
            "hospital_id": hospital_data.id,
            "name": "Invalid Price",
            "unit_price": 0  # Must be > 0
        })
        assert response.status_code == 422
    
    def test_create_medicine_past_expiry(self, client, hospital_data):
        """Test creating medicine with past expiry date"""
        response = client.post("/medicines/", json={
            "hospital_id": hospital_data.id,
            "name": "Expired Medicine",
            "expiry_date": "2020-01-01"  # Past date
        })
        assert response.status_code == 422
    
    def test_create_medicine_negative_stock(self, client, hospital_data):
        """Test creating medicine with negative stock"""
        response = client.post("/medicines/", json={
            "hospital_id": hospital_data.id,
            "name": "Negative Stock",
            "stock_quantity": -10
        })
        assert response.status_code == 422
    
    def test_create_medicine_short_name(self, client, hospital_data):
        """Test creating medicine with name too short"""
        response = client.post("/medicines/", json={
            "hospital_id": hospital_data.id,
            "name": "X"  # Too short
        })
        assert response.status_code == 422


class TestMedicineRead:
    """Test reading medicines"""
    
    def test_read_all_medicines(self, client, medicine_data):
        """Test reading all medicines"""
        response = client.get("/medicines/")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 2
    
    def test_read_medicine_by_id(self, client, medicine_data):
        """Test reading a specific medicine"""
        medicine = medicine_data["MED001"]
        response = client.get(f"/medicines/{medicine.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["medicine_code"] == "MED001"


class TestMedicineUpdate:
    """Test updating medicines"""
    
    def test_update_medicine_success(self, client, medicine_data):
        """Test successfully updating a medicine"""
        medicine = medicine_data["MED001"]
        response = client.put(f"/medicines/{medicine.id}", json={
            "hospital_id": medicine.hospital_id,
            "name": "Paracetamol 1000mg",
            "unit_price": 75.0,
            "status": "AVAILABLE"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["unit_price"] == 75.0


class TestMedicineDelete:
    """Test deleting medicines"""
    
    def test_delete_medicine_success(self, client, medicine_data):
        """Test successfully deleting a medicine"""
        medicine = medicine_data["MED001"]
        response = client.delete(f"/medicines/{medicine.id}")
        assert response.status_code == 200
