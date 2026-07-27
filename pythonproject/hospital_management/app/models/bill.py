from sqlalchemy import BigInteger, Column, Date, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.database.base import Base


class Bill(Base):
    __tablename__ = "bills"

    id = Column("bill_id", Integer, primary_key=True, index=True)
    hospital_id = Column("hospital_id", Integer, nullable=False)
    patient_id = Column("patient_id", BigInteger, ForeignKey("patients.patient_id"), nullable=False)
    bill_number = Column("bill_number", String, nullable=False)
    receipt_id = Column("receipt_id", String, nullable=True)
    uhid = Column("uhid", String, nullable=True)
    visit_id = Column("visit_id", String, nullable=True)
    patient_name = Column("patient_name", String, nullable=True)
    bill_date = Column("bill_date", Date, nullable=True)
    consultation_fee = Column("consultation_fee", Float, nullable=True)
    room_charges = Column("room_charges", Float, nullable=True)
    medicine_charges = Column("medicine_charges", Float, nullable=True)
    other_charges = Column("other_charges", Float, nullable=True)
    items = Column("items", String, nullable=True)  # JSON serialized list of bill items
    subtotal = Column("subtotal", Float, nullable=True)
    discount_percent = Column("discount_percent", Float, nullable=True)
    discount_amount = Column("discount_amount", Float, nullable=True)
    tax_percent = Column("tax_percent", Float, nullable=True)
    tax_amount = Column("tax_amount", Float, nullable=True)
    grand_total = Column("grand_total", Float, nullable=True)
    payment_mode = Column("payment_mode", String, nullable=True)
    total_amount = Column("total_amount", Float, nullable=False)
    payment_status = Column("payment_status", String, nullable=True)

    status = Column("status", String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    patient = relationship("Patient")
