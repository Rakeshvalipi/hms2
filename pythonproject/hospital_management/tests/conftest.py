"""
Test configuration and fixtures for Hospital Management API
"""
import os
import sys
import pytest
from pathlib import Path
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient
from datetime import date, time

# Add parent directory to path to import app
sys.path.insert(0, str(Path(__file__).parent.parent))

# Import all models to ensure they're registered
from app.database.base import Base
from app.database.session import get_db
from app.main import app
from app.models import (
    appointment, bill, department, doctor, hospital, medicine, 
    patient, payment, prescription, role, room, setting, user, ward
)


# Use in-memory SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    """Override database dependency for testing"""
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


@pytest.fixture(scope="function")
def db():
    """Create a fresh database for each test"""
    Base.metadata.create_all(bind=engine)
    yield TestingSessionLocal()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db):
    """Create a test client with overridden database dependency"""
    app.dependency_overrides[get_db] = override_get_db
    
    yield TestClient(app)
    
    app.dependency_overrides.clear()


# ============= FIXTURE FACTORIES =============

@pytest.fixture
def hospital_data(db):
    """Create a test hospital"""
    from app.models.hospital import Hospital
    
    hospital = Hospital(
        name="Test Hospital",
        address="123 Hospital Street",
        phone="9876543210",
        email="hospital@test.com",
        status="ACTIVE"
    )
    db.add(hospital)
    db.commit()
    db.refresh(hospital)
    return hospital


@pytest.fixture
def role_data(db):
    """Create test roles"""
    from app.models.role import Role
    
    roles = [
        Role(name="Admin", description="Administrator"),
        Role(name="Doctor", description="Doctor"),
        Role(name="Patient", description="Patient"),
        Role(name="Staff", description="Hospital Staff"),
    ]
    for role in roles:
        db.add(role)
    db.commit()
    
    # Refresh all roles
    for role in roles:
        db.refresh(role)
    return {role.name: role for role in roles}


@pytest.fixture
def user_data(db, hospital_data, role_data):
    """Create test users"""
    from app.models.user import User
    from app.utils.hash import hash_password
    
    users = [
        User(
            username="doctor_john",
            email="doctor@test.com",
            hashed_password=hash_password("Password@123"),
            hospital_id=hospital_data.id,
            role_id=role_data["Doctor"].id,
            status="ACTIVE"
        ),
        User(
            username="patient_jane",
            email="patient@test.com",
            hashed_password=hash_password("Password@123"),
            hospital_id=hospital_data.id,
            role_id=role_data["Patient"].id,
            status="ACTIVE"
        ),
    ]
    for user in users:
        db.add(user)
    db.commit()
    
    for user in users:
        db.refresh(user)
    return {user.username: user for user in users}


@pytest.fixture
def department_data(db, hospital_data):
    """Create test departments"""
    from app.models.department import Department
    
    departments = [
        Department(
            hospital_id=hospital_data.id,
            name="Cardiology",
            description="Cardiology department",
            status="ACTIVE"
        ),
        Department(
            hospital_id=hospital_data.id,
            name="Neurology",
            description="Neurology department",
            status="ACTIVE"
        ),
    ]
    for dept in departments:
        db.add(dept)
    db.commit()
    
    for dept in departments:
        db.refresh(dept)
    return {dept.name: dept for dept in departments}


@pytest.fixture
def patient_data(db, hospital_data, user_data):
    """Create test patients"""
    from app.models.patient import Patient
    
    patients = [
        Patient(
            id=1,
            patient_number="PAT00001",
            hospital_id=hospital_data.id,
            name="John",
            last_name="Doe",
            gender="Male",
            date_of_birth=date(1990, 1, 15),
            blood_group="O+",
            mobile="9876543210",
            email="john@test.com",
            address="123 Main St",
            emergency_contact_name="Jane Doe",
            emergency_contact_mobile="9876543211",
            status="ACTIVE"
        ),
        Patient(
            id=2,
            patient_number="PAT00002",
            hospital_id=hospital_data.id,
            name="Jane",
            last_name="Smith",
            gender="Female",
            date_of_birth=date(1992, 5, 20),
            blood_group="A+",
            mobile="9876543212",
            email="jane@test.com",
            address="456 Oak Ave",
            emergency_contact_name="John Smith",
            emergency_contact_mobile="9876543213",
            status="ACTIVE"
        ),
    ]
    for patient in patients:
        db.add(patient)
    db.commit()
    
    for patient in patients:
        db.refresh(patient)

    mapping = {}
    for patient in patients:
        mapping[patient.id] = patient
        mapping[patient.patient_number] = patient
        mapping[f"PAT{patient.id:03d}"] = patient
    return mapping


@pytest.fixture
def doctor_data(db, hospital_data, user_data, department_data, role_data):
    """Create test doctors"""
    from app.models.doctor import Doctor
    
    doctors = [
        Doctor(
            hospital_id=hospital_data.id,
            department_id=department_data["Cardiology"].id,
            user_id=user_data["doctor_john"].id,
            role_id=role_data["Doctor"].id,
            name="Dr. John",
            doctor_code="DOC001",
            gender="Male",
            date_of_birth=date(1980, 3, 10),
            mobile="9876543220",
            email="drjohn@test.com",
            qualification="MBBS, MD",
            specialization="Cardiology",
            experience_years=15,
            consultation_fee=500.0,
            joining_date=date(2010, 1, 1),
            status="ACTIVE"
        ),
    ]
    for doctor in doctors:
        db.add(doctor)
    db.commit()
    
    for doctor in doctors:
        db.refresh(doctor)
    return {doctor.doctor_code: doctor for doctor in doctors}


@pytest.fixture
def medicine_data(db, hospital_data):
    """Create test medicines"""
    from app.models.medicine import Medicine
    
    medicines = [
        Medicine(
            hospital_id=hospital_data.id,
            name="Paracetamol 500mg",
            medicine_code="MED001",
            manufacturer="ABC Pharma",
            unit_price=50.0,
            stock_quantity=100,
            expiry_date=date(2027, 12, 31),
            status="AVAILABLE"
        ),
        Medicine(
            hospital_id=hospital_data.id,
            name="Amoxicillin 250mg",
            medicine_code="MED002",
            manufacturer="XYZ Pharma",
            unit_price=75.0,
            stock_quantity=50,
            expiry_date=date(2027, 6, 30),
            status="AVAILABLE"
        ),
    ]
    for med in medicines:
        db.add(med)
    db.commit()
    
    for med in medicines:
        db.refresh(med)
    return {med.medicine_code: med for med in medicines}


@pytest.fixture
def appointment_data(db, hospital_data, patient_data, doctor_data):
    """Create test appointments"""
    from app.models.appointment import Appointment
    
    appointments = [
        Appointment(
            hospital_id=hospital_data.id,
            patient_id=patient_data["PAT001"].id,
            doctor_id=doctor_data["DOC001"].id,
            appointment_number="APT001",
            appointment_date=date(2026, 7, 15),
            appointment_time=time(10, 0),
            symptoms="Chest pain",
            status="ACTIVE"
        ),
    ]
    for apt in appointments:
        db.add(apt)
    db.commit()
    
    for apt in appointments:
        db.refresh(apt)
    return appointments


@pytest.fixture
def bill_data(db, hospital_data, patient_data):
    """Create test bills"""
    from app.models.bill import Bill
    
    bills = [
        Bill(
            hospital_id=hospital_data.id,
            patient_id=patient_data["PAT001"].id,
            bill_number="BILL001",
            bill_date=date(2026, 7, 7),
            consultation_fee=500.0,
            room_charges=2000.0,
            medicine_charges=750.0,
            other_charges=250.0,
            total_amount=3500.0,
            payment_status="PENDING",
            status="ACTIVE"
        ),
    ]
    for bill in bills:
        db.add(bill)
    db.commit()
    
    for bill in bills:
        db.refresh(bill)
    return bills


@pytest.fixture
def prescription_data(db, hospital_data, patient_data, doctor_data, medicine_data):
    """Create test prescriptions"""
    from app.models.prescription import Prescription
    
    prescriptions = [
        Prescription(
            hospital_id=hospital_data.id,
            patient_id=patient_data["PAT001"].id,
            doctor_id=doctor_data["DOC001"].id,
            medicine_id=medicine_data["MED001"].id,
            prescription_date=date(2026, 7, 7),
            dosage="500 mg",
            frequency="Twice a day",
            duration="5 days",
            instructions="Take after food",
            status="ACTIVE"
        ),
    ]
    for rx in prescriptions:
        db.add(rx)
    db.commit()
    
    for rx in prescriptions:
        db.refresh(rx)
    return prescriptions


@pytest.fixture
def payment_data(db, bill_data):
    """Create test payments"""
    from app.models.payment import Payment
    
    payments = [
        Payment(
            bill_id=bill_data[0].id,
            payment_date=date(2026, 7, 7),
            amount=2000.0,
            payment_method="UPI",
            transaction_reference="UPI20260707001",
            remarks="Partial payment",
            status="SUCCESS"
        ),
    ]
    for payment in payments:
        db.add(payment)
    db.commit()
    
    for payment in payments:
        db.refresh(payment)
    return payments
