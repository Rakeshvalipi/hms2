from datetime import date
from typing import Optional
from pydantic import BaseModel, field_validator
from datetime import datetime


class MedicineBase(BaseModel):
    hospital_id: int
    name: str
    medicine_code: Optional[str] = None
    manufacturer: Optional[str] = None
    unit_price: Optional[float] = None
    stock_quantity: Optional[int] = None
    expiry_date: Optional[date] = None
    status: Optional[str] = None
    
    @field_validator('name')
    @classmethod
    def validate_name(cls, v):
        if not v or len(v) < 2 or len(v) > 100:
            raise ValueError('Medicine name must be between 2 and 100 characters')
        return v
    
    @field_validator('medicine_code')
    @classmethod
    def validate_medicine_code(cls, v):
        if v is not None and (len(v) < 2 or len(v) > 20):
            raise ValueError('Medicine code must be between 2 and 20 characters')
        return v
    
    @field_validator('unit_price')
    @classmethod
    def validate_unit_price(cls, v):
        if v is not None:
            if v <= 0:
                raise ValueError('Unit price must be greater than 0')
            if v > 100000:
                raise ValueError('Unit price seems too high')
        return v
    
    @field_validator('stock_quantity')
    @classmethod
    def validate_stock_quantity(cls, v):
        if v is not None:
            if v < 0:
                raise ValueError('Stock quantity cannot be negative')
            if v > 1000000:
                raise ValueError('Stock quantity seems too high')
        return v
    
    @field_validator('expiry_date')
    @classmethod
    def validate_expiry_date(cls, v):
        if v is not None and v <= datetime.now().date():
            raise ValueError('Expiry date must be in the future')
        return v
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v):
        if v is not None and v not in ['ACTIVE', 'AVAILABLE', 'OUT_OF_STOCK', 'DISCONTINUED']:
            raise ValueError('Status must be ACTIVE, AVAILABLE, OUT_OF_STOCK, or DISCONTINUED')
        return v


class MedicineCreate(MedicineBase):
    pass


class Medicine(MedicineBase):
    id: int

    model_config = {"from_attributes": True}
