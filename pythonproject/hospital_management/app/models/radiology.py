from sqlalchemy import Column, BigInteger, String, DateTime, Text, Float, func
from app.database.base import Base


class RadiologyReport(Base):
    __tablename__ = "radiology_reports"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    patient_id = Column(BigInteger, nullable=True, index=True)
    uhid = Column(String, nullable=True, index=True)
    patient_name = Column(String, nullable=True)
    modality = Column(String, nullable=True)
    test_name = Column(String, nullable=True)
    clinical_history = Column(Text, nullable=True)
    technique = Column(Text, nullable=True)
    findings = Column(Text, nullable=True)
    impression = Column(Text, nullable=True)
    radiologist_name = Column(String, nullable=True)
    status = Column(String, nullable=True, default="Approved & Signed")
    amount = Column(Float, nullable=True, default=2500.0)
    created_at = Column(DateTime, default=func.now())
