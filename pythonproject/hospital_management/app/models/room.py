from sqlalchemy import Column, DateTime, Float, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database.base import Base


class Room(Base):
    __tablename__ = "rooms"

    id = Column("room_id", Integer, primary_key=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    ward_id = Column("ward_id", Integer, ForeignKey("wards.ward_id"), nullable=False)
    number = Column("room_number", String, index=True, nullable=False)
    room_type = Column("room_type", String, nullable=True)
    room_charge = Column("room_charge", Float, nullable=True)
    status = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    ward = relationship("Ward")
