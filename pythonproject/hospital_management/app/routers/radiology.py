from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.radiology import RadiologyReport
from app.models.patient import Patient
from app.schemas.radiology import (
    RadiologyReportResponse,
    RadiologyReportCreate,
    RadiologyReportUpdate,
)

router = APIRouter(prefix="/radiology", tags=["radiology"])


@router.get("/", response_model=List[RadiologyReportResponse])
def list_radiology_reports(patient_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(RadiologyReport)
    if patient_id:
        query = query.filter(RadiologyReport.patient_id == patient_id)
    return query.order_by(RadiologyReport.id.desc()).all()


@router.get("/{report_id}", response_model=RadiologyReportResponse)
def get_radiology_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(RadiologyReport).filter(RadiologyReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Radiology report not found")
    return report


@router.post("/", response_model=RadiologyReportResponse, status_code=status.HTTP_201_CREATED)
def create_radiology_report(payload: RadiologyReportCreate, db: Session = Depends(get_db)):
    patient = None
    if payload.patient_id:
        patient = db.get(Patient, payload.patient_id)

    patient_name = payload.patient_name or (
        f"{patient.name if hasattr(patient, 'name') else getattr(patient, 'first_name', '')} {getattr(patient, 'last_name', '')}".strip()
        if patient
        else "Admitted Patient"
    )
    uhid = payload.uhid or (getattr(patient, "uhid", None) if patient else None)

    report = RadiologyReport(
        patient_id=payload.patient_id,
        uhid=uhid,
        patient_name=patient_name,
        modality=payload.modality,
        test_name=payload.test_name,
        clinical_history=payload.clinical_history,
        technique=payload.technique,
        findings=payload.findings,
        impression=payload.impression,
        radiologist_name=payload.radiologist_name,
        status=payload.status or "Approved & Signed",
        amount=payload.amount or 2500.0,
    )

    db.add(report)

    if patient and hasattr(patient, "status"):
        patient.status = "Radiology Report Ready"

    try:
        db.commit()
        db.refresh(report)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

    return report


@router.put("/{report_id}", response_model=RadiologyReportResponse)
def update_radiology_report(
    report_id: int, payload: RadiologyReportUpdate, db: Session = Depends(get_db)
):
    report = db.query(RadiologyReport).filter(RadiologyReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Radiology report not found")

    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(report, key, value)

    try:
        db.commit()
        db.refresh(report)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

    return report
