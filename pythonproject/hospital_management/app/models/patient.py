from sqlalchemy import BigInteger, Column, Date, DateTime, Integer, String, text
from app.database.base import Base


class Patient(Base):
    __tablename__ = "patients"

    id = Column(
        "patient_id",
        BigInteger,
        primary_key=True,
        autoincrement=True,
        index=True
    )
    patient_number = Column("patient_number", String, nullable=False, unique=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    name = Column("first_name", String, index=True, nullable=False)
    last_name = Column("last_name", String, nullable=True)
    gender = Column("gender", String, nullable=True)
    date_of_birth = Column("date_of_birth", Date, nullable=True)
    blood_group = Column("blood_group", String, nullable=True)
    mobile = Column("mobile", String, nullable=True)
    email = Column("email", String, nullable=True)
    address = Column("address", String, nullable=True)
    emergency_contact_name = Column("emergency_contact_name", String, nullable=True)
    emergency_contact_mobile = Column("emergency_contact_mobile", String, nullable=True)
    uhid = Column("uhid", String, nullable=True, unique=True, index=True)
    age = Column("age", Integer, nullable=True)
    aadhaar = Column("aadhaar", String, nullable=True)
    insurance = Column("insurance", String, nullable=True)
    allergies = Column("allergies", String, nullable=True)
    existing_diseases = Column("existing_diseases", String, nullable=True)
    photo = Column("photo", String, nullable=True)
    department = Column("department", String, nullable=True)
    assigned_doctor = Column("assigned_doctor", String, nullable=True)
    token_number = Column("token_number", String, nullable=True)
    status = Column("status", String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
