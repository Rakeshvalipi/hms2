from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.database.base import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column("department_id", Integer, primary_key=True, index=True)
    name = Column("department_name", String, index=True, nullable=False)
    hospital_id = Column("hospital_id", Integer, ForeignKey("hospitals.hospital_id"), nullable=False)
    description = Column(String, nullable=True)
    status = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    hospital = relationship("Hospital")
