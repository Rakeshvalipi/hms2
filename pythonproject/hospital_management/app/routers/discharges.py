from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.discharge import Discharge
from app.models.admission import Admission
from app.models.patient import Patient
from app.schemas.discharge import Discharge as DischargeSchema, DischargeCreate

router = APIRouter(prefix="/discharges", tags=["discharges"])


def _generate_next_discharge_id(db: Session) -> str:
    max_id = db.query(func.max(Discharge.id)).scalar()
    next_id = (max_id or 0) + 1
    return f"DIS{next_id:06d}"


@router.get("/", response_model=List[DischargeSchema])
def list_discharges(patient_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Discharge)
    if patient_id:
        query = query.filter(Discharge.patient_id == patient_id)
    return query.order_by(Discharge.id.desc()).all()


@router.get("/patient/{patient_id}", response_model=List[DischargeSchema])
def get_patient_discharges(patient_id: int, db: Session = Depends(get_db)):
    return db.query(Discharge).filter(Discharge.patient_id == patient_id).order_by(Discharge.id.desc()).all()


@router.post("/", response_model=DischargeSchema, status_code=status.HTTP_201_CREATED)
def create_discharge(payload: DischargeCreate, db: Session = Depends(get_db)):
    discharge_number = _generate_next_discharge_id(db)

    patient = db.get(Patient, payload.patient_id)
    patient_name = payload.patient_name or (f"{patient.name} {patient.last_name or ''}".strip() if patient else "Patient")
    uhid = payload.uhid or (patient.uhid if patient else None)

    discharge = Discharge(
        discharge_number=discharge_number,
        admission_id=payload.admission_id or "IP000001",
        visit_id=payload.visit_id or "OP000001",
        patient_id=payload.patient_id,
        uhid=uhid,
        patient_name=patient_name,
        summary=payload.summary or "Discharged in stable condition.",
        follow_up_date=payload.follow_up_date or "",
    )

    db.add(discharge)

    # Update active admissions to Discharged
    admissions = db.query(Admission).filter(Admission.patient_id == payload.patient_id, Admission.status == "Admitted").all()
    for adm in admissions:
        adm.status = "Discharged"

    # Update patient status to Discharged
    if patient:
        patient.status = "Discharged"

    try:
        db.commit()
        db.refresh(discharge)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

    return discharge
