from sqlalchemy import Column, DateTime, Integer, String
from app.database.base import Base


class Setting(Base):
    __tablename__ = "settings"

    id = Column("setting_id", Integer, primary_key=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    key = Column("setting_key", String, unique=True, index=True, nullable=False)
    value = Column("setting_value", String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
