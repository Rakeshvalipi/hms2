from datetime import date, datetime, timedelta
from typing import Optional
from pydantic import BaseModel, field_validator


class BillBase(BaseModel):
    hospital_id: Optional[int] = 1
    patient_id: Optional[int] = 1
    bill_number: Optional[str] = None
    receipt_id: Optional[str] = None
    uhid: Optional[str] = None
    visit_id: Optional[str] = None
    patient_name: Optional[str] = None
    bill_date: Optional[date] = None
    consultation_fee: Optional[float] = None
    room_charges: Optional[float] = None
    medicine_charges: Optional[float] = None
    other_charges: Optional[float] = None
    items: Optional[str] = None
    subtotal: Optional[float] = None
    discount_percent: Optional[float] = None
    discount_amount: Optional[float] = None
    tax_percent: Optional[float] = None
    tax_amount: Optional[float] = None
    grand_total: Optional[float] = None
    payment_mode: Optional[str] = None
    total_amount: Optional[float] = 0
    payment_status: Optional[str] = "Paid"
    status: Optional[str] = "ACTIVE"
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    @field_validator('payment_status')
    @classmethod
    def validate_payment_status(cls, v):
        return v
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v):
        return v



class BillCreate(BillBase):
    pass


class Bill(BillBase):
    id: int

    model_config = {"from_attributes": True}
