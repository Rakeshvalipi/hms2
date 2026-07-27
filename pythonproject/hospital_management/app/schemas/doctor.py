from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator


class DoctorBase(BaseModel):
    hospital_id: int
    department_id: int
    user_id: int
    role_id: int
    name: str
    last_name: Optional[str] = None
    doctor_code: str
    gender: Optional[str] = None
    date_of_birth: Optional[date] = None
    mobile: Optional[str] = None
    email: Optional[EmailStr] = None
    qualification: Optional[str] = None
    specialization: Optional[str] = None
    experience_years: Optional[int] = None
    consultation_fee: Optional[float] = None
    joining_date: Optional[date] = None
    status: Optional[str] = None
    
    @field_validator('name', 'last_name')
    @classmethod
    def validate_name(cls, v):
        if v is not None and (len(v) < 2 or len(v) > 100):
            raise ValueError('Name must be between 2 and 100 characters')
        return v
    
    @field_validator('doctor_code')
    @classmethod
    def validate_doctor_code(cls, v):
        if not v or len(v) < 3:
            raise ValueError('Doctor code must be at least 3 characters')
        return v
    
    @field_validator('gender', mode='before')
    @classmethod
    def normalize_gender(cls, v):
        if isinstance(v, str):
            return v.strip().title()
        return v

    @field_validator('gender')
    @classmethod
    def validate_gender(cls, v):
        if v is not None and v not in ['Male', 'Female', 'Other']:
            raise ValueError('Gender must be Male, Female, or Other')
        return v
    
    @field_validator('date_of_birth')
    @classmethod
    def validate_dob(cls, v):
        if v is not None:
            age = (datetime.now().date() - v).days // 365
            if age < 18:
                raise ValueError('Doctor must be at least 18 years old')
            if age > 100:
                raise ValueError('Invalid age')
        return v
    
    @field_validator('mobile')
    @classmethod
    def validate_mobile(cls, v):
        if v is not None:
            if not v.isdigit() or len(v) != 10:
                raise ValueError('Mobile must be exactly 10 digits')
        return v
    
    @field_validator('experience_years')
    @classmethod
    def validate_experience(cls, v):
        if v is not None:
            if v < 0:
                raise ValueError('Experience years cannot be negative')
            if v > 70:
                raise ValueError('Invalid experience years')
        return v
    
    @field_validator('consultation_fee')
    @classmethod
    def validate_consultation_fee(cls, v):
        if v is not None:
            if v < 0:
                raise ValueError('Consultation fee cannot be negative')
            if v > 100000:
                raise ValueError('Consultation fee seems too high')
        return v
    
    @field_validator('joining_date')
    @classmethod
    def validate_joining_date(cls, v):
        if v is not None and v > datetime.now().date():
            raise ValueError('Joining date cannot be in the future')
        return v
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v):
        if v is not None and v not in ['ACTIVE', 'INACTIVE', 'ON_LEAVE']:
            raise ValueError('Status must be ACTIVE, INACTIVE, or ON_LEAVE')
        return v


class DoctorCreate(DoctorBase):
    pass


class Doctor(DoctorBase):
    id: int

    model_config = {"from_attributes": True}
