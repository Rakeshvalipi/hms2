from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import ValidationError
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.appointment import Appointment
from app.models.patient import Patient
from app.schemas.appointment import Appointment as AppointmentSchema, AppointmentCreate

router = APIRouter(prefix="/appointments", tags=["appointments"])

@router.get("/")
def read_appointments(search: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Appointment).outerjoin(Patient)
    if search:
        search_term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Appointment.patient_name.ilike(search_term),
                Appointment.mobile.ilike(search_term),
                Patient.name.ilike(search_term),
                Patient.last_name.ilike(search_term),
                Patient.mobile.ilike(search_term),
            )
        )

    appointments = query.all()
    result = []
    for apt in appointments:
        patient = apt.patient
        doctor = apt.doctor
        result.append({
            "id": apt.id,
            "appointment_id": apt.id,
            "hospital_id": apt.hospital_id,
            "patient_id": apt.patient_id,
            "doctor_id": apt.doctor_id,
            "appointment_number": apt.appointment_number,
            "appointment_date": apt.appointment_date,
            "appointment_time": apt.appointment_time,
            "symptoms": apt.symptoms,
            "notes": apt.notes,
            "appointment_status": apt.appointment_status,
            "status": apt.status,
            "patient_name": apt.patient_name or (f"{patient.name if patient else ''} {patient.last_name if patient and patient.last_name else ''}".strip() if patient else ""),
            "mobile": apt.mobile or (patient.mobile if patient else ""),
            "address": apt.address or (patient.address if patient else ""),
            "doctor_name": f"{doctor.name if doctor else ''} {doctor.last_name if doctor and doctor.last_name else ''}".strip() if doctor else "",
            "patient_type": "RETURNING" if apt.patient_id else ("NEW" if apt.patient_name else "UNKNOWN"),
        })
    return result

@router.get("/{appointment_id}")
def read_appointment(appointment_id: int, db: Session = Depends(get_db)):
    appointment = db.get(Appointment, appointment_id)
    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")
    patient = appointment.patient
    doctor = appointment.doctor
    return {
        "id": appointment.id,
        "appointment_id": appointment.id,
        "hospital_id": appointment.hospital_id,
        "patient_id": appointment.patient_id,
        "doctor_id": appointment.doctor_id,
        "appointment_number": appointment.appointment_number,
        "appointment_date": appointment.appointment_date,
        "appointment_time": appointment.appointment_time,
        "symptoms": appointment.symptoms,
        "notes": appointment.notes,
        "appointment_status": appointment.appointment_status,
        "status": appointment.status,
        "created_at": appointment.created_at,
        "updated_at": appointment.updated_at,
        "patient_name": appointment.patient_name or (f"{patient.name if patient else ''} {patient.last_name if patient and patient.last_name else ''}".strip() if patient else ""),
        "mobile": appointment.mobile or (patient.mobile if patient else ""),
        "address": appointment.address or (patient.address if patient else ""),
        "doctor_name": f"{doctor.name if doctor else ''} {doctor.last_name if doctor and doctor.last_name else ''}".strip() if doctor else "",
        "patient_type": "RETURNING" if appointment.patient_id else ("NEW" if appointment.patient_name else "UNKNOWN"),
    }

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_appointment(appointment_in: AppointmentCreate, db: Session = Depends(get_db)):
    try:
        appointment = Appointment(
            hospital_id=appointment_in.hospital_id,
            patient_id=appointment_in.patient_id,
            patient_name=appointment_in.patient_name,
            mobile=appointment_in.mobile,
            address=appointment_in.address,
            doctor_id=appointment_in.doctor_id,
            appointment_number=appointment_in.appointment_number,
            appointment_date=appointment_in.appointment_date,
            appointment_time=appointment_in.appointment_time,
            symptoms=appointment_in.symptoms,
            notes=appointment_in.notes,
            appointment_status=appointment_in.appointment_status,
            status=appointment_in.status,
        )
        db.add(appointment)
        db.commit()
        db.refresh(appointment)
        
        patient = appointment.patient
        doctor = appointment.doctor
        return {
            "id": appointment.id,
            "appointment_id": appointment.id,
            "hospital_id": appointment.hospital_id,
            "patient_id": appointment.patient_id,
            "doctor_id": appointment.doctor_id,
            "appointment_number": appointment.appointment_number,
            "appointment_date": appointment.appointment_date,
            "appointment_time": appointment.appointment_time,
            "symptoms": appointment.symptoms,
            "notes": appointment.notes,
            "appointment_status": appointment.appointment_status,
            "status": appointment.status,
            "patient_name": appointment.patient_name or (f"{patient.name if patient else ''} {patient.last_name if patient and patient.last_name else ''}".strip() if patient else ""),
            "mobile": appointment.mobile or (patient.mobile if patient else ""),
            "address": appointment.address or (patient.address if patient else ""),
            "doctor_name": f"{doctor.name if doctor else ''} {doctor.last_name if doctor and doctor.last_name else ''}".strip() if doctor else "",
            "patient_type": "RETURNING" if appointment.patient_id else ("NEW" if appointment.patient_name else "UNKNOWN"),
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)) from e

@router.put("/{appointment_id}")
def update_appointment(appointment_id: int, payload: dict, db: Session = Depends(get_db)):
    appointment = db.get(Appointment, appointment_id)
    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    update_data = {key: value for key, value in appointment.__dict__.items() if not key.startswith("_")}
    update_data.update(payload)

    try:
        validated = AppointmentCreate.model_validate(update_data)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=exc.errors()) from exc

    for key, value in validated.model_dump().items():
        if hasattr(appointment, key):
            setattr(appointment, key, value)

    db.commit()
    db.refresh(appointment)
    
    patient = appointment.patient
    doctor = appointment.doctor
    return {
        "id": appointment.id,
        "appointment_id": appointment.id,
        "hospital_id": appointment.hospital_id,
        "patient_id": appointment.patient_id,
        "doctor_id": appointment.doctor_id,
        "appointment_number": appointment.appointment_number,
        "appointment_date": appointment.appointment_date,
        "appointment_time": appointment.appointment_time,
        "symptoms": appointment.symptoms,
        "notes": appointment.notes,
        "appointment_status": appointment.appointment_status,
        "status": appointment.status,
        "created_at": appointment.created_at,
        "updated_at": appointment.updated_at,
        "patient_name": appointment.patient_name or (f"{patient.name if patient else ''} {patient.last_name if patient and patient.last_name else ''}".strip() if patient else ""),
        "mobile": appointment.mobile or (patient.mobile if patient else ""),
        "address": appointment.address or (patient.address if patient else ""),
        "doctor_name": f"Dr. {doctor.name if doctor else ''} {doctor.last_name if doctor and doctor.last_name else ''}".strip() if doctor else "",
        "patient_type": "RETURNING" if appointment.patient_id else ("NEW" if appointment.patient_name else "UNKNOWN"),
    }

@router.delete("/{appointment_id}", status_code=status.HTTP_200_OK)
def delete_appointment(appointment_id: int, db: Session = Depends(get_db)):
    appointment = db.get(Appointment, appointment_id)
    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found")

    db.delete(appointment)
    db.commit()
    return {"message": "Appointment deleted successfully"}
