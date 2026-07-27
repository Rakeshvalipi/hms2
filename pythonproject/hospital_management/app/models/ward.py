from sqlalchemy import Column, DateTime, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database.base import Base


class Ward(Base):
    __tablename__ = "wards"

    id = Column("ward_id", Integer, primary_key=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    name = Column("ward_name", String, index=True, nullable=False)
    ward_type = Column("ward_type", String, nullable=True)
    total_rooms = Column("total_rooms", Integer, nullable=True)
    status = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
