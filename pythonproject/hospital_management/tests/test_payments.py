"""
Tests for Payment endpoints
"""
import pytest
from datetime import date


class TestPaymentCreate:
    """Test creating payments"""
    
    def test_create_payment_success(self, client, bill_data):
        """Test successfully creating a payment"""
        response = client.post("/payments/", json={
            "bill_id": bill_data[0].id,
            "payment_date": "2026-07-10",
            "amount": 1500.0,
            "payment_method": "CREDIT_CARD",
            "transaction_reference": "CC20260710001",
            "remarks": "Payment received",
            "status": "SUCCESS"
        })
        assert response.status_code == 201
        data = response.json()
        assert data["amount"] == 1500.0
    
    def test_create_payment_negative_amount(self, client, bill_data):
        """Test creating payment with negative amount"""
        response = client.post("/payments/", json={
            "bill_id": bill_data[0].id,
            "amount": -100.0
        })
        assert response.status_code == 422
    
    def test_create_payment_future_date(self, client, bill_data):
        """Test creating payment with future date"""
        response = client.post("/payments/", json={
            "bill_id": bill_data[0].id,
            "payment_date": "2030-01-01",
            "amount": 1000.0
        })
        assert response.status_code == 422
    
    def test_create_payment_invalid_method(self, client, bill_data):
        """Test creating payment with invalid payment method"""
        response = client.post("/payments/", json={
            "bill_id": bill_data[0].id,
            "amount": 1000.0,
            "payment_method": "INVALID"
        })
        assert response.status_code == 422
    
    def test_create_payment_long_reference(self, client, bill_data):
        """Test creating payment with reference too long"""
        response = client.post("/payments/", json={
            "bill_id": bill_data[0].id,
            "amount": 1000.0,
            "transaction_reference": "x" * 101  # Too long
        })
        assert response.status_code == 422


class TestPaymentRead:
    """Test reading payments"""
    
    def test_read_all_payments(self, client, payment_data):
        """Test reading all payments"""
        response = client.get("/payments/")
        assert response.status_code == 200
        data = response.json()
        assert len(data) >= 1
    
    def test_read_payment_by_id(self, client, payment_data):
        """Test reading a specific payment"""
        payment = payment_data[0]
        response = client.get(f"/payments/{payment.id}")
        assert response.status_code == 200
        data = response.json()
        assert data["amount"] == 2000.0


class TestPaymentUpdate:
    """Test updating payments"""
    
    def test_update_payment_success(self, client, payment_data):
        """Test successfully updating a payment"""
        payment = payment_data[0]
        response = client.put(f"/payments/{payment.id}", json={
            "bill_id": payment.bill_id,
            "amount": 2500.0,
            "payment_method": "BANK_TRANSFER",
            "status": "SUCCESS"
        })
        assert response.status_code == 200
        data = response.json()
        assert data["amount"] == 2500.0


class TestPaymentDelete:
    """Test deleting payments"""
    
    def test_delete_payment_success(self, client, payment_data):
        """Test successfully deleting a payment"""
        payment = payment_data[0]
        response = client.delete(f"/payments/{payment.id}")
        assert response.status_code == 200
