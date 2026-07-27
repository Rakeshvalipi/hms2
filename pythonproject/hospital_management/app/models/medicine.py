from sqlalchemy import Column, Date, DateTime, Float, Integer, String
from app.database.base import Base


class Medicine(Base):
    __tablename__ = "medicines"

    id = Column("medicine_id", Integer, primary_key=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    name = Column("medicine_name", String, unique=True, index=True, nullable=False)
    medicine_code = Column("medicine_code", String, nullable=True)
    manufacturer = Column("manufacturer", String, nullable=True)
    unit_price = Column("unit_price", Float, nullable=True)
    stock_quantity = Column("stock_quantity", Integer, nullable=True)
    expiry_date = Column("expiry_date", Date, nullable=True)
    status = Column("status", String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
