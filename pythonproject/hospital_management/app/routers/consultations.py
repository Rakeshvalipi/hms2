from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.consultation import Consultation
from app.models.patient import Patient
from app.schemas.consultation import Consultation as ConsultationSchema, ConsultationCreate

router = APIRouter(prefix="/consultations", tags=["consultations"])


def _generate_next_consultation_id(db: Session) -> str:
    max_id = db.query(func.max(Consultation.id)).scalar()
    next_id = (max_id or 0) + 1
    return f"CON{next_id:06d}"


@router.get("/", response_model=List[ConsultationSchema])
def list_consultations(patient_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Consultation)
    if patient_id:
        query = query.filter(Consultation.patient_id == patient_id)
    return query.order_by(Consultation.id.desc()).all()


@router.get("/patient/{patient_id}", response_model=List[ConsultationSchema])
def get_patient_consultations(patient_id: int, db: Session = Depends(get_db)):
    return db.query(Consultation).filter(Consultation.patient_id == patient_id).order_by(Consultation.id.desc()).all()


@router.post("/", response_model=ConsultationSchema, status_code=status.HTTP_201_CREATED)
def create_consultation(payload: ConsultationCreate, db: Session = Depends(get_db)):
    consultation_number = _generate_next_consultation_id(db)

    # Get patient details to auto fill if missing
    patient = db.get(Patient, payload.patient_id)
    patient_name = payload.patient_name or (f"{patient.name} {patient.last_name or ''}".trim() if patient else "Patient")
    uhid = payload.uhid or (patient.uhid if patient else None)

    consultation = Consultation(
        consultation_number=consultation_number,
        visit_id=payload.visit_id or "OP000001",
        patient_id=payload.patient_id,
        uhid=uhid,
        patient_name=patient_name,
        doctor_name=payload.doctor_name or "Dr. Sarah Jenkins",
        department=payload.department or "General",
        temperature=payload.temperature,
        blood_pressure=payload.blood_pressure,
        pulse=payload.pulse,
        weight=payload.weight,
        symptoms=payload.symptoms,
        diagnosis=payload.diagnosis,
        prescription=payload.prescription,
        notes=payload.notes,
    )

    db.add(consultation)

    # Update patient status to Consultation Completed
    if patient:
        patient.status = "Consultation Completed"

    try:
        db.commit()
        db.refresh(consultation)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

    return consultation
