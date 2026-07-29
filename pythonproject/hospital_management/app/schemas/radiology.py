from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class RadiologyReportBase(BaseModel):
    patient_id: Optional[int] = None
    uhid: Optional[str] = None
    patient_name: Optional[str] = None
    modality: Optional[str] = "X-Ray"
    test_name: Optional[str] = "Chest X-Ray PA View"
    clinical_history: Optional[str] = None
    technique: Optional[str] = None
    findings: Optional[str] = None
    impression: Optional[str] = None
    radiologist_name: Optional[str] = "Dr. Robert Vance, MD Radiology"
    status: Optional[str] = "Approved & Signed"
    amount: Optional[float] = 2500.0


class RadiologyReportCreate(RadiologyReportBase):
    pass


class RadiologyReportUpdate(BaseModel):
    clinical_history: Optional[str] = None
    technique: Optional[str] = None
    findings: Optional[str] = None
    impression: Optional[str] = None
    radiologist_name: Optional[str] = None
    status: Optional[str] = None
    amount: Optional[float] = None


class RadiologyReportResponse(RadiologyReportBase):
    id: int
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
