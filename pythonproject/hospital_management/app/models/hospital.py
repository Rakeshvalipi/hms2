from sqlalchemy import Column, DateTime, Integer, String
from app.database.base import Base


class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column("hospital_id", Integer, primary_key=True, index=True)
    name = Column("hospital_name", String, index=True, nullable=False)
    address = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    status = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
