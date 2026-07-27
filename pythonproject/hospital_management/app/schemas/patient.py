from datetime import date
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator
from datetime import datetime


class PatientBase(BaseModel):
    hospital_id: Optional[int] = 1
    name: str
    last_name: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[date] = None
    blood_group: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_mobile: Optional[str] = None
    uhid: Optional[str] = None
    age: Optional[int] = None
    aadhaar: Optional[str] = None
    insurance: Optional[str] = None
    allergies: Optional[str] = None
    existing_diseases: Optional[str] = None
    photo: Optional[str] = None
    department: Optional[str] = None
    assigned_doctor: Optional[str] = None
    token_number: Optional[str] = None
    status: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    created_by: Optional[int] = None
    updated_by: Optional[int] = None
    
    @field_validator('name', 'last_name')
    @classmethod
    def validate_name(cls, v):
        if v is not None and (len(v) < 1 or len(v) > 100):
            raise ValueError('Name must be between 1 and 100 characters')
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
            if age < 0:
                raise ValueError('Date of birth cannot be in the future')
            if age > 150:
                raise ValueError('Invalid age')
        return v
    
    @field_validator('blood_group')
    @classmethod
    def validate_blood_group(cls, v):
        valid_groups = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']
        if v is not None and v not in valid_groups:
            raise ValueError(f'Blood group must be one of: {", ".join(valid_groups)}')
        return v
    
    @field_validator('mobile', 'emergency_contact_mobile')
    @classmethod
    def validate_mobile(cls, v):
        if v is not None and v != "":
            if not v.isdigit() or len(v) != 10:
                raise ValueError('Mobile must be exactly 10 digits')
        return v
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v):
        return v



class PatientCreate(PatientBase):
    pass


class Patient(PatientBase):
    id: int
    patient_number: str

    model_config = {"from_attributes": True}
