from datetime import date, datetime, timedelta
from typing import Optional
from pydantic import BaseModel, field_validator


class PaymentBase(BaseModel):
    bill_id: int
    payment_date: date
    amount: float
    payment_method: Optional[str] = None
    transaction_reference: Optional[str] = None
    remarks: Optional[str] = None
    status: Optional[str] = None
    
    @field_validator('payment_date')
    @classmethod
    def validate_payment_date(cls, v):
        if v > datetime.now().date() + timedelta(days=30):
            raise ValueError('Payment date cannot be more than 30 days in the future')
        return v
    
    @field_validator('amount')
    @classmethod
    def validate_amount(cls, v):
        if v <= 0:
            raise ValueError('Payment amount must be greater than 0')
        if v > 10000000:
            raise ValueError('Payment amount seems too high')
        return v
    
    @field_validator('payment_method')
    @classmethod
    def validate_payment_method(cls, v):
        valid_methods = ['CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'BANK_TRANSFER', 'CHEQUE']
        if v is not None and v not in valid_methods:
            raise ValueError(f'Payment method must be one of: {", ".join(valid_methods)}')
        return v
    
    @field_validator('transaction_reference')
    @classmethod
    def validate_transaction_reference(cls, v):
        if v is not None and (len(v) < 2 or len(v) > 100):
            raise ValueError('Transaction reference must be between 2 and 100 characters')
        return v
    
    @field_validator('remarks')
    @classmethod
    def validate_remarks(cls, v):
        if v is not None and len(v) > 500:
            raise ValueError('Remarks must be at most 500 characters')
        return v
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v):
        if v is not None and v not in ['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED']:
            raise ValueError('Status must be PENDING, SUCCESS, FAILED, or CANCELLED')
        return v


class PaymentCreate(PaymentBase):
    pass


class Payment(PaymentBase):
    id: int

    model_config = {"from_attributes": True}
