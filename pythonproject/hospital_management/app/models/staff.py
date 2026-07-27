from sqlalchemy import Column, BigInteger, String, DateTime, Float, func
from app.database.base import Base


class Staff(Base):
    __tablename__ = "staff"

    id = Column(BigInteger, primary_key=True, autoincrement=True, index=True)
    staff_number = Column(String, nullable=False, unique=True, index=True)
    name = Column(String, nullable=False)
    profession = Column(String, nullable=False)  # Doctor, Nurse, Receptionist, Pharmacist, Lab Tech, Admin
    department = Column(String, nullable=True)
    mobile = Column(String, nullable=True)
    email = Column(String, nullable=True)
    qualification = Column(String, nullable=True)
    consultation_fee = Column(Float, nullable=True, default=500.0)
    shift = Column(String, nullable=True, default="Morning")
    status = Column(String, nullable=True, default="Active")
    created_at = Column(DateTime, default=func.now())
