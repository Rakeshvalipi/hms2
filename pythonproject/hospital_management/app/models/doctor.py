from sqlalchemy import Column, Date, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.database.base import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column("doctor_id", Integer, primary_key=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    department_id = Column("department_id", Integer, ForeignKey("departments.department_id"), nullable=False)
    user_id = Column("user_id", Integer, nullable=False)
    role_id = Column("role_id", Integer, ForeignKey("roles.role_id"), nullable=False)
    name = Column("first_name", String, index=True, nullable=False)
    last_name = Column("last_name", String, nullable=True)
    gender = Column("gender", String, nullable=True)
    date_of_birth = Column("date_of_birth", Date, nullable=True)
    mobile = Column("mobile", String, nullable=True)
    email = Column("email", String, nullable=True)
    qualification = Column("qualification", String, nullable=True)
    specialization = Column("specialization", String, nullable=True)
    experience_years = Column("experience_years", Integer, nullable=True)
    consultation_fee = Column("consultation_fee", Float, nullable=True)
    joining_date = Column("joining_date", Date, nullable=True)
    doctor_code = Column("doctor_code", String, nullable=False)
    status = Column("status", String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    department = relationship("Department")
