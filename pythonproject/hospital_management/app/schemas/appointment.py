from datetime import date, time
from typing import Optional
from pydantic import BaseModel, field_validator, model_validator, ConfigDict
from datetime import datetime


class AppointmentBase(BaseModel):
    hospital_id: int
    patient_id: Optional[int] = None
    doctor_id: int
    appointment_number: str
    appointment_date: date
    appointment_time: time
    symptoms: Optional[str] = None
    notes: Optional[str] = None
    appointment_status: Optional[str] = None
    status: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    patient_name: Optional[str] = None
    mobile: Optional[str] = None
    address: Optional[str] = None
    doctor_name: Optional[str] = None
    patient_type: Optional[str] = None
    
    model_config = ConfigDict(extra='ignore')
    
    @field_validator('appointment_number')
    @classmethod
    def validate_appointment_number(cls, v):
        if not v or len(v) < 2:
            raise ValueError('Appointment number is required and must be at least 2 characters')
        return v
    
    @field_validator('appointment_date')
    @classmethod
    def validate_appointment_date(cls, v):
        # Allow today and future dates (use date comparison without time)
        today = datetime.now().date()
        if v < today:
            raise ValueError('Appointment date cannot be in the past')
        return v
    
    @field_validator('appointment_time')
    @classmethod
    def validate_appointment_time(cls, v):
        # Validate time is within hospital hours (e.g., 9 AM to 6 PM)
        min_time = time(9, 0)
        max_time = time(18, 0)
        if not (min_time <= v <= max_time):
            raise ValueError('Appointment time must be between 09:00 and 18:00')
        return v
    
    @field_validator('symptoms', 'notes')
    @classmethod
    def validate_text_fields(cls, v):
        if v is not None and len(v) > 500:
            raise ValueError('Text field must be at most 500 characters')
        return v
    
    @field_validator('appointment_status')
    @classmethod
    def validate_appointment_status(cls, v):
        if v is not None and v not in ['BOOKED', 'SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']:
            raise ValueError('Appointment status must be BOOKED, SCHEDULED, CONFIRMED, COMPLETED, CANCELLED, or NO_SHOW')
        return v

    @field_validator('patient_name', mode='before')
    @classmethod
    def validate_patient_name(cls, v):
        if v is not None and isinstance(v, str):
            return v.strip()
        return v

    @field_validator('doctor_id', mode='before')
    @classmethod
    def normalize_doctor_id(cls, v):
        if v is None or v == '':
            raise ValueError('doctor_id is required and must reference an existing doctor')
        if isinstance(v, str):
            v = v.strip()
            if not v or v.lower() == 'null':
                raise ValueError('doctor_id is required and must be a valid integer')
        try:
            return int(v)
        except (TypeError, ValueError):
            raise ValueError('doctor_id must be a valid integer')

    @field_validator('patient_id', mode='before')
    @classmethod
    def normalize_patient_id(cls, v):
        if v is None or v == '':
            return None
        return int(v)

    @model_validator(mode='after')
    @classmethod
    def validate_patient_entry(cls, model):
        if not model.patient_id and not model.patient_name:
            raise ValueError('Either patient_id or patient_name must be provided')
        return model
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v):
        if v is not None and v not in ['ACTIVE', 'CANCELLED', 'ARCHIVED']:
            raise ValueError('Status must be ACTIVE, CANCELLED, or ARCHIVED')
        return v


class AppointmentCreate(AppointmentBase):
    pass


class Appointment(AppointmentBase):
    id: int
    appointment_id: Optional[int] = None

    model_config = ConfigDict(from_attributes=True, extra='ignore')
