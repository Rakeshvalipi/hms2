from sqlalchemy import Column, BigInteger, Integer, String, DateTime, Text, func
from app.database.base import Base


class Consultation(Base):
    __tablename__ = "consultations"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    consultation_number = Column(String, nullable=False, unique=True, index=True)
    visit_id = Column(String, nullable=True)
    patient_id = Column(BigInteger, nullable=False, index=True)
    uhid = Column(String, nullable=True, index=True)
    patient_name = Column(String, nullable=True)
    doctor_name = Column(String, nullable=True)
    department = Column(String, nullable=True)

    # Vitals
    temperature = Column(String, nullable=True)
    blood_pressure = Column(String, nullable=True)
    pulse = Column(String, nullable=True)
    weight = Column(String, nullable=True)

    # Clinical details
    symptoms = Column(Text, nullable=True)
    diagnosis = Column(Text, nullable=True)
    prescription = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=func.now())
