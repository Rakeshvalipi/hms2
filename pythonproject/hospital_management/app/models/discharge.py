from sqlalchemy import Column, BigInteger, String, DateTime, Text, func
from app.database.base import Base


class Discharge(Base):
    __tablename__ = "discharges"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    discharge_number = Column(String, nullable=False, unique=True, index=True)
    admission_id = Column(String, nullable=True)
    visit_id = Column(String, nullable=True)
    patient_id = Column(BigInteger, nullable=False, index=True)
    uhid = Column(String, nullable=True, index=True)
    patient_name = Column(String, nullable=True)
    discharge_date = Column(DateTime, default=func.now())
    summary = Column(Text, nullable=True)
    follow_up_date = Column(String, nullable=True)
    created_at = Column(DateTime, default=func.now())
