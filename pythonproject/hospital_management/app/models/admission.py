from datetime import datetime

from sqlalchemy import BigInteger, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database.base import Base


class Admission(Base):
    __tablename__ = "admissions"

    admission_id = Column(
        Integer,
        primary_key=True,
        autoincrement=True,
        index=True,
    )
    admission_number = Column(String, nullable=False, unique=True, index=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.hospital_id"), nullable=False)
    patient_id = Column(BigInteger, ForeignKey("patients.patient_id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.doctor_id"), nullable=False)

    admission_date = Column(DateTime, nullable=False, default=datetime.utcnow)
    discharge_date = Column(DateTime, nullable=True)

    admission_type = Column(String, nullable=True)
    ward_id = Column(Integer, ForeignKey("wards.ward_id"), nullable=True)
    room_id = Column(Integer, ForeignKey("rooms.room_id"), nullable=True)
    bed_number = Column(String, nullable=True)
    phone_number = Column(String(10), nullable=True)

    reason_for_admission = Column(Text, nullable=True)
    diagnosis = Column(Text, nullable=True)
    status = Column(String, nullable=True, default="ADMITTED")

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    hospital = relationship("Hospital")
    patient = relationship("Patient")
    doctor = relationship("Doctor")
    ward = relationship("Ward")
    room = relationship("Room")
