from sqlalchemy import Column, Date, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.database.base import Base


class Payment(Base):
    __tablename__ = "payments"

    id = Column("payment_id", Integer, primary_key=True, index=True)
    bill_id = Column("bill_id", Integer, ForeignKey("bills.bill_id"), nullable=False)
    payment_date = Column("payment_date", Date, nullable=False)
    amount = Column("amount", Float, nullable=False)
    payment_method = Column("payment_method", String, nullable=True)
    transaction_reference = Column("transaction_reference", String, nullable=True)
    remarks = Column("remarks", String, nullable=True)
    status = Column("status", String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    bill = relationship("Bill")
