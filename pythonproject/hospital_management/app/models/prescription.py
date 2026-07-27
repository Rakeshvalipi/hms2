from sqlalchemy import BigInteger, Column, Date, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.database.base import Base


class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column("prescription_id", Integer, primary_key=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    patient_id = Column("patient_id", BigInteger, ForeignKey("patients.patient_id"), nullable=False)
    doctor_id = Column("doctor_id", Integer, nullable=False)
    medicine_id = Column("medicine_id", Integer, ForeignKey("medicines.medicine_id"), nullable=False)
    prescription_date = Column("prescription_date", Date, nullable=False)
    dosage = Column("dosage", String, nullable=False)
    frequency = Column("frequency", String, nullable=True)
    duration = Column("duration", String, nullable=True)
    instructions = Column("instructions", String, nullable=True)
    status = Column("status", String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    patient = relationship("Patient")
    medicine = relationship("Medicine")
