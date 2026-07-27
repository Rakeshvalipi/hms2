from datetime import date
from typing import Optional
from pydantic import BaseModel, field_validator
from datetime import datetime


class PrescriptionBase(BaseModel):
    hospital_id: int
    patient_id: int
    doctor_id: int
    medicine_id: int
    prescription_date: Optional[date] = None
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    duration: Optional[str] = None
    instructions: Optional[str] = None
    status: Optional[str] = None
    
    @field_validator('prescription_date')
    @classmethod
    def validate_prescription_date(cls, v):
        if v is None:
            return v
        if v > datetime.now().date():
            raise ValueError('Prescription date cannot be in the future')
        return v
    
    @field_validator('dosage')
    @classmethod
    def validate_dosage(cls, v):
        if v is None:
            return v
        if not v or len(v) < 2 or len(v) > 100:
            raise ValueError('Dosage must be between 2 and 100 characters')
        return v
    
    @field_validator('frequency')
    @classmethod
    def validate_frequency(cls, v):
        valid_frequencies = ['Once a day', 'Twice a day', 'Thrice a day', 'Every 4 hours', 'Every 6 hours', 'Every 8 hours', 'Every 12 hours']
        if v is not None and v not in valid_frequencies:
            raise ValueError(f'Frequency must be one of: {", ".join(valid_frequencies)}')
        return v
    
    @field_validator('duration')
    @classmethod
    def validate_duration(cls, v):
        if v is not None and (len(v) < 2 or len(v) > 50):
            raise ValueError('Duration must be between 2 and 50 characters')
        return v
    
    @field_validator('instructions')
    @classmethod
    def validate_instructions(cls, v):
        if v is not None and len(v) > 500:
            raise ValueError('Instructions must be at most 500 characters')
        return v
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v):
        if v is not None and v not in ['ACTIVE', 'COMPLETED', 'CANCELLED']:
            raise ValueError('Status must be ACTIVE, COMPLETED, or CANCELLED')
        return v


class PrescriptionCreate(PrescriptionBase):
    pass


class Prescription(PrescriptionBase):
    id: int

    model_config = {"from_attributes": True}
