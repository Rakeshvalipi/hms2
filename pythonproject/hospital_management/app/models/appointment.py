from sqlalchemy import BigInteger, Column, Date, DateTime, ForeignKey, Integer, String, Time
from sqlalchemy.orm import relationship
from app.database.base import Base


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column("appointment_id", Integer, primary_key=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    patient_id = Column("patient_id", BigInteger, ForeignKey("patients.patient_id"), nullable=True)
    patient_name = Column("patient_name", String, nullable=True)
    mobile = Column("mobile", String, nullable=True)
    address = Column("address", String, nullable=True)
    doctor_id = Column("doctor_id", Integer, ForeignKey("doctors.doctor_id"), nullable=False)
    appointment_number = Column("appointment_number", String, nullable=False)
    appointment_date = Column("appointment_date", Date, nullable=False)
    appointment_time = Column("appointment_time", Time, nullable=False)
    symptoms = Column("symptoms", String, nullable=True)
    notes = Column("notes", String, nullable=True)
    appointment_status = Column("appointment_status", String, nullable=True)
    status = Column("status", String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    patient = relationship("Patient")
    doctor = relationship("Doctor")
