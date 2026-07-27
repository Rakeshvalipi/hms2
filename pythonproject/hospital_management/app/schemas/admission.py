from datetime import datetime, date
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _to_camel(string: str) -> str:
    parts = string.split("_")
    return parts[0] + "".join(word.capitalize() for word in parts[1:])


def _extract_id(value):
    if isinstance(value, dict):
        for key in (
            "id",
            "value",
            "patient_id",
            "patientId",
            "doctor_id",
            "doctorId",
            "hospital_id",
            "hospitalId",
        ):
            if value.get(key) not in (None, ""):
                return value.get(key)
        return None
    return value


class AdmissionBase(BaseModel):
    hospital_id: Optional[int] = Field(None, alias="hospitalId")
    patient_id: Optional[int] = Field(None, alias="patientId")
    doctor_id: Optional[int] = Field(None, alias="doctorId")
    admission_date: Optional[date | datetime] = Field(None, alias="admissionDate")
    discharge_date: Optional[date | datetime] = Field(None, alias="dischargeDate")
    admission_type: Optional[str] = Field(None, alias="admissionType")
    phone_number: Optional[str] = Field(None, alias="phoneNumber")
    ward_id: Optional[int] = Field(None, alias="wardId")
    room_id: Optional[int] = Field(None, alias="roomId")
    bed_number: Optional[str] = Field(None, alias="bedNumber")
    reason_for_admission: Optional[str] = Field(None, alias="reasonForAdmission")
    diagnosis: Optional[str] = Field(None, alias="diagnosisText")
    status: Optional[str] = Field(None, alias="admissionStatus")
    patient_name: Optional[str] = Field(None, alias="patientName")
    doctor_name: Optional[str] = Field(None, alias="doctorName")

    model_config = ConfigDict(
        extra="ignore",
        alias_generator=_to_camel,
        populate_by_name=True,
    )

    @field_validator("hospital_id", "doctor_id", "patient_id", "ward_id", "room_id", mode="before")
    @classmethod
    def normalize_ids(cls, v):
        return _extract_id(v)

    @field_validator("status", mode="before")
    @classmethod
    def normalize_status(cls, v):
        if v is None:
            return None
        if isinstance(v, str):
            v = v.strip().upper()
        if v not in {"ADMITTED", "DISCHARGED", "CANCELLED"}:
            raise ValueError("status must be one of ADMITTED, DISCHARGED, CANCELLED")
        return v


class AdmissionCreate(AdmissionBase):
    hospital_id: int
    patient_id: int
    doctor_id: int


class AdmissionUpdate(AdmissionBase):
    pass


class AdmissionResponse(AdmissionBase):
    admission_id: int
    admission_number: Optional[str] = Field(None, alias="admissionNumber")
    patient_number: Optional[str] = Field(None, alias="patientNumber")
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    message: Optional[str] = None

    model_config = ConfigDict(
        from_attributes=True,
        extra="ignore",
        alias_generator=_to_camel,
        populate_by_name=True,
    )
