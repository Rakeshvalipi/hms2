from datetime import datetime, date, time
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import ValidationError
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.patient import Patient
from app.models.appointment import Appointment
from app.models.consultation import Consultation
from app.models.admission import Admission
from app.models.bill import Bill
from app.models.discharge import Discharge
from app.schemas.patient import Patient as PatientSchema, PatientCreate

router = APIRouter(prefix="/patients", tags=["patients"])


def _generate_next_patient_id(db: Session) -> tuple[int, str, str]:
    max_id = db.query(func.max(Patient.id)).scalar()
    next_id = (max_id or 0) + 1
    patient_number = f"PAT{next_id:05d}"
    uhid = f"HSP{next_id:06d}"
    return next_id, patient_number, uhid


@router.get("/next-id")
def get_next_patient_id(db: Session = Depends(get_db)):
    """Return the next available patient id, patient number, and permanent UHID for prefill."""
    next_id, patient_number, uhid = _generate_next_patient_id(db)
    return {"next_id": next_id, "patient_number": patient_number, "uhid": uhid}


@router.get("/", response_model=List[PatientSchema])
def read_patients(search: Optional[str] = Query(None), db: Session = Depends(get_db)):
    query = db.query(Patient)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Patient.name.ilike(s),
                Patient.last_name.ilike(s),
                Patient.mobile.ilike(s),
                Patient.uhid.ilike(s),
                Patient.patient_number.ilike(s),
            )
        )
    return query.order_by(Patient.id.desc()).all()


@router.get("/{patient_id}", response_model=PatientSchema)
def read_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = None
    if patient_id.isdigit():
        patient = db.get(Patient, int(patient_id))
    if not patient:
        patient = db.query(Patient).filter(or_(Patient.uhid == patient_id, Patient.patient_number == patient_id)).first()
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")
    return patient


@router.get("/{patient_id}/history")
def get_patient_full_history(patient_id: str, db: Session = Depends(get_db)):
    """Get complete lifecycle history for a patient by ID or permanent UHID."""
    patient = None
    if patient_id.isdigit():
        patient = db.get(Patient, int(patient_id))
    if not patient:
        patient = db.query(Patient).filter(or_(Patient.uhid == patient_id, Patient.patient_number == patient_id)).first()
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    p_id = patient.id
    uhid = patient.uhid or patient.patient_number

    appointments = db.query(Appointment).filter(Appointment.patient_id == p_id).all()
    consultations = db.query(Consultation).filter(or_(Consultation.patient_id == p_id, Consultation.uhid == uhid)).all()
    admissions = db.query(Admission).filter(Admission.patient_id == p_id).all()
    bills = db.query(Bill).filter(Bill.patient_id == p_id).all()
    discharges = db.query(Discharge).filter(or_(Discharge.patient_id == p_id, Discharge.uhid == uhid)).all()

    return {
        "patient": patient,
        "uhid": uhid,
        "appointments": appointments,
        "consultations": consultations,
        "admissions": admissions,
        "bills": bills,
        "discharges": discharges,
    }


@router.post("/", response_model=PatientSchema, status_code=status.HTTP_201_CREATED)
def create_patient(patient_in: PatientCreate, db: Session = Depends(get_db)):
    next_id, patient_number, generated_uhid = _generate_next_patient_id(db)

    # Check for existing patient by mobile or UHID
    if patient_in.mobile:
        existing = db.query(Patient).filter(Patient.mobile == patient_in.mobile.strip()).first()
        if existing:
            return existing

    now = datetime.now()
    token_num = patient_in.token_number
    if not token_num:
        today_start = datetime.combine(now.date(), time.min)
        today_count = db.query(Patient).filter(Patient.created_at >= today_start).count()
        token_num = f"OP-{(today_count + 1):03d}"

    patient = Patient(
        id=next_id,
        patient_number=patient_number,
        uhid=patient_in.uhid or generated_uhid,
        hospital_id=patient_in.hospital_id,
        name=patient_in.name,
        last_name=patient_in.last_name,
        gender=patient_in.gender,
        date_of_birth=patient_in.date_of_birth,
        age=patient_in.age,
        blood_group=patient_in.blood_group,
        mobile=patient_in.mobile,
        email=patient_in.email,
        address=patient_in.address,
        aadhaar=patient_in.aadhaar,
        insurance=patient_in.insurance,
        allergies=patient_in.allergies,
        existing_diseases=patient_in.existing_diseases,
        photo=patient_in.photo,
        department=patient_in.department,
        assigned_doctor=patient_in.assigned_doctor,
        token_number=token_num,
        status=patient_in.status or "Active Visit",
        created_at=now,
        updated_at=now,
        created_by=patient_in.created_by,
        updated_by=patient_in.updated_by,
    )
    db.add(patient)
    try:
        db.commit()
        db.refresh(patient)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    return patient


@router.put("/{patient_id}", response_model=PatientSchema)
def update_patient(patient_id: str, payload: dict, db: Session = Depends(get_db)):
    patient = None
    if patient_id.isdigit():
        patient = db.get(Patient, int(patient_id))
    if not patient:
        patient = db.query(Patient).filter(or_(Patient.uhid == patient_id, Patient.patient_number == patient_id)).first()
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    for key, value in payload.items():
        if hasattr(patient, key) and value is not None:
            setattr(patient, key, value)

    db.commit()
    db.refresh(patient)
    return patient


@router.delete("/{patient_id}", status_code=status.HTTP_200_OK)
def delete_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = None
    if patient_id.isdigit():
        patient = db.get(Patient, int(patient_id))
    if not patient:
        patient = db.query(Patient).filter(or_(Patient.uhid == patient_id, Patient.patient_number == patient_id)).first()
    if not patient:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found")

    db.delete(patient)
    db.commit()
    return {"message": "Patient record deleted successfully"}
