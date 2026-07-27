from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class DischargeBase(BaseModel):
    admission_id: Optional[str] = None
    visit_id: Optional[str] = None
    patient_id: int
    uhid: Optional[str] = None
    patient_name: Optional[str] = None
    discharge_date: Optional[datetime] = None
    summary: Optional[str] = None
    follow_up_date: Optional[str] = None


class DischargeCreate(DischargeBase):
    pass


class Discharge(DischargeBase):
    id: int
    discharge_number: str
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
