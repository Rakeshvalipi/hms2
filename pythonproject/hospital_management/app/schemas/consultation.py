from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class ConsultationBase(BaseModel):
    visit_id: Optional[str] = None
    patient_id: int
    uhid: Optional[str] = None
    patient_name: Optional[str] = None
    doctor_name: Optional[str] = None
    department: Optional[str] = None
    temperature: Optional[str] = None
    blood_pressure: Optional[str] = None
    pulse: Optional[str] = None
    weight: Optional[str] = None
    symptoms: Optional[str] = None
    diagnosis: Optional[str] = None
    prescription: Optional[str] = None
    notes: Optional[str] = None


class ConsultationCreate(ConsultationBase):
    pass


class Consultation(ConsultationBase):
    id: int
    consultation_number: str
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
