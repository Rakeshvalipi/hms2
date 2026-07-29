from datetime import datetime, date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status, Body
from pydantic import ValidationError
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import func

from app.database.session import get_db
from app.models.admission import Admission
from app.models.patient import Patient
from app.models.doctor import Doctor
from app.models.hospital import Hospital
from app.models.ward import Ward
from app.models.room import Room
from app.schemas.admission import AdmissionCreate, AdmissionResponse, AdmissionUpdate

router = APIRouter(prefix="/admissions", tags=["admissions"])


@router.get("/static-data/form")
def get_admission_form_data(db: Session = Depends(get_db)):
    """
    Get all static data required to populate the admission form.
    Returns hospitals, patients, doctors, wards, rooms, and admission types.
    """
    try:
        hospitals = db.query(Hospital).all()
        patients = db.query(Patient).all()
        doctors = db.query(Doctor).all()
        wards = db.query(Ward).all()
        rooms = db.query(Room).all()
        
        # Admission types and statuses
        admission_types = ["Emergency", "Scheduled", "Routine", "Urgent"]
        admission_statuses = ["ADMITTED", "DISCHARGED", "PENDING", "CANCELLED"]
        
        return {
            "hospitals": [
                {
                    "id": h.id,
                    "name": h.name,
                    "address": h.address,
                    "phone": h.phone,
                    "email": h.email,
                    "status": h.status
                }
                for h in hospitals
            ],
            "patients": [
                {
                    "id": p.id,
                    "patientNumber": p.patient_number,
                    "name": f"{p.name} {p.last_name or ''}".strip(),
                    "firstName": p.name,
                    "lastName": p.last_name,
                    "gender": p.gender,
                    "dateOfBirth": p.date_of_birth.isoformat() if p.date_of_birth else None,
                    "bloodGroup": p.blood_group,
                    "mobile": p.mobile,
                    "email": p.email,
                    "address": p.address,
                    "hospitalId": p.hospital_id,
                    "status": p.status
                }
                for p in patients
            ],
            "doctors": [
                {
                    "id": d.id,
                    "name": f"{d.name} {d.last_name or ''}".strip(),
                    "firstName": d.name,
                    "lastName": d.last_name,
                    "gender": d.gender,
                    "specialization": d.specialization,
                    "qualification": d.qualification,
                    "mobile": d.mobile,
                    "email": d.email,
                    "consultationFee": d.consultation_fee,
                    "hospitalId": d.hospital_id,
                    "departmentId": d.department_id,
                    "status": d.status
                }
                for d in doctors
            ],
            "wards": [
                {
                    "id": w.id,
                    "name": w.name,
                    "wardType": w.ward_type,
                    "totalRooms": w.total_rooms,
                    "hospitalId": w.hospital_id,
                    "status": w.status
                }
                for w in wards
            ],
            "rooms": [
                {
                    "id": r.id,
                    "number": r.number,
                    "roomType": r.room_type,
                    "roomCharge": r.room_charge,
                    "wardId": r.ward_id,
                    "wardName": r.ward.name if r.ward else None,
                    "ward_name": r.ward.name if r.ward else None,
                    "hospitalId": r.hospital_id,
                    "status": r.status
                }
                for r in rooms
            ],
            "admissionTypes": admission_types,
            "admissionStatuses": admission_statuses
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching form data: {str(e)}"
        )


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_admission(payload: AdmissionCreate = Body(...), db: Session = Depends(get_db)):
    try:
        _validate_admission_references(
            db,
            payload.hospital_id,
            payload.patient_id,
            payload.doctor_id,
        )

        next_id, next_number = _generate_next_admission_id(db)

        matching_room = None
        if payload.bed_number:
            # Check if bed/room is already occupied by another active patient
            existing_occupied = (
                db.query(Admission)
                .filter(
                    Admission.bed_number == payload.bed_number,
                    func.upper(Admission.status) == "ADMITTED",
                    Admission.patient_id != payload.patient_id
                )
                .first()
            )
            if existing_occupied:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Bed '{payload.bed_number}' is currently occupied by another patient and cannot be allocated until discharge."
                )
            matching_room = db.query(Room).filter(Room.number == payload.bed_number).first()

        resolved_room_id = payload.room_id or (matching_room.id if matching_room else None)
        resolved_ward_id = payload.ward_id or (matching_room.ward_id if matching_room else None)

        if matching_room:
            matching_room.status = "OCCUPIED"

        admission = Admission(
            admission_id=next_id,
            admission_number=next_number,
            hospital_id=payload.hospital_id,
            patient_id=payload.patient_id,
            doctor_id=payload.doctor_id,
            admission_date=to_datetime(payload.admission_date) or datetime.utcnow(),
            discharge_date=to_datetime(payload.discharge_date),
            admission_type=payload.admission_type,
            phone_number=payload.phone_number,
            ward_id=resolved_ward_id,
            room_id=resolved_room_id,
            bed_number=payload.bed_number,
            reason_for_admission=payload.reason_for_admission,
            diagnosis=payload.diagnosis,
            status=payload.status or "ADMITTED",
        )

        db.add(admission)
        db.commit()
        db.refresh(admission)

        patient = db.get(Patient, admission.patient_id)
        doctor = db.get(Doctor, admission.doctor_id)

        patient_name = payload.patient_name or (f"{patient.name} {patient.last_name}".strip() if patient else None)
        doctor_name = payload.doctor_name or (doctor.name if doctor else None)

        return _serialize_admission_camel(admission, patient_name, doctor_name)
    except IntegrityError as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)) from e
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)) from e

def _extract_id(value):
    if isinstance(value, dict):
        for key in ("id", "value", "patient_id", "patientId", "doctor_id", "doctorId", "hospital_id", "hospitalId"):
            if value.get(key) not in (None, ""):
                return value.get(key)
        return None
    return value


def _generate_next_admission_id(db: Session) -> tuple[int, str]:
    max_id = db.query(func.max(Admission.admission_id)).scalar()
    try:
        max_id_int = int(max_id) if max_id is not None else 0
    except (TypeError, ValueError):
        max_id_int = 0
    next_id = max_id_int + 1
    return next_id, f"ADM{next_id:05d}"


def _get_payload_value(payload: dict, *names, default=None):
    for name in names:
        if payload.get(name) not in (None, ""):
            return payload.get(name)
    return default


def _normalize_payload(payload: dict) -> dict:
    mapping = {
        "hospitalId": "hospital_id",
        "patientId": "patient_id",
        "doctorId": "doctor_id",
        "admissionDate": "admission_date",
        "dischargeDate": "discharge_date",
        "admissionType": "admission_type",
        "wardId": "ward_id",
        "roomId": "room_id",
        "bedNumber": "bed_number",
        "reasonForAdmission": "reason_for_admission",
        "admissionStatus": "status",
        "status": "status",
        "diagnosisText": "diagnosis",
        "patientName": "patient_name",
        "doctorName": "doctor_name",
        "phoneNumber": "phone_number",
    }
    normalized = {}
    for key, value in payload.items():
        normalized[mapping.get(key, key)] = value
    return normalized


def to_datetime(value):
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    if isinstance(value, date):
        return datetime.combine(value, datetime.min.time())
    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value)
        except ValueError:
            try:
                return datetime.combine(date.fromisoformat(value), datetime.min.time())
            except ValueError:
                return None
    return value


def _validate_admission_references(db: Session, hospital_id: int, patient_id: int, doctor_id: int):
    if db.get(Patient, patient_id) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Patient with id {patient_id} does not exist.",
        )
    if db.get(Doctor, doctor_id) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Doctor with id {doctor_id} does not exist.",
        )


def _serialize_admission(item: Admission) -> dict:
    patient = getattr(item, "patient", None)
    doctor = getattr(item, "doctor", None)
    room = getattr(item, "room", None)
    ward = getattr(item, "ward", None)
    
    patient_name = f"{patient.name} {patient.last_name or ''}".strip() if patient else None
    doctor_name = f"{doctor.name} {doctor.last_name or ''}".strip() if doctor else None

    return {
        "admission_id": item.admission_id,
        "admission_number": item.admission_number,
        "hospital_id": item.hospital_id,
        "patient_id": item.patient_id,
        "patient_name": patient_name,
        "patient_number": patient.patient_number if patient else None,
        "doctor_id": item.doctor_id,
        "doctor_name": doctor_name,
        "admission_date": item.admission_date,
        "discharge_date": item.discharge_date,
        "admission_type": item.admission_type,
        "ward_id": item.ward_id,
        "ward_name": ward.name if ward else (item.bed_number if item.bed_number else "General Ward"),
        "room_id": item.room_id,
        "room_number": room.number if room else item.bed_number,
        "room_charge": room.room_charge if room else (5000.0 if "ICU" in str(item.bed_number) else 1500.0),
        "bed_number": item.bed_number,
        "reason_for_admission": item.reason_for_admission,
        "diagnosis": item.diagnosis,
        "status": item.status,
        "phone_number": item.phone_number,
        "created_at": item.created_at,
        "updated_at": item.updated_at,
    }


def _serialize_admission_camel(item: Admission, patient_name: str | None = None, doctor_name: str | None = None) -> dict:
    result = _serialize_admission(item)
    room = getattr(item, "room", None)
    ward = getattr(item, "ward", None)
    
    camel_result = {
        "admissionId": item.admission_id,
        "hospitalId": item.hospital_id,
        "patientId": item.patient_id,
        "doctorId": item.doctor_id,
        "admissionDate": item.admission_date,
        "dischargeDate": item.discharge_date,
        "admissionType": item.admission_type,
        "wardId": item.ward_id,
        "wardName": ward.name if ward else None,
        "roomId": item.room_id,
        "roomNumber": room.number if room else item.bed_number,
        "roomCharge": room.room_charge if room else 1500.0,
        "bedNumber": item.bed_number,
        "reasonForAdmission": item.reason_for_admission,
        "diagnosisText": item.diagnosis,
        "admissionStatus": item.status,
        "createdAt": item.created_at,
        "updatedAt": item.updated_at,
        "patientName": patient_name or result.get("patient_name"),
        "doctorName": doctor_name or result.get("doctor_name"),
        "admissionNumber": item.admission_number,
        "patientNumber": getattr(getattr(item, "patient", None), "patient_number", None),
        "phoneNumber": item.phone_number,
        "message": "Admission created successfully",
    }
    result.update(camel_result)
    return result


@router.get("/")
def read_admissions(db: Session = Depends(get_db)):
    admissions = db.query(Admission).all()
    return [_serialize_admission(item) for item in admissions]


@router.get("/{admission_id}")
def read_admission(admission_id: int, db: Session = Depends(get_db)):
    admission = db.get(Admission, admission_id)
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")

    return _serialize_admission(admission)


@router.put("/{admission_id}")
def update_admission(admission_id: int, payload: AdmissionUpdate = Body(...), db: Session = Depends(get_db)):
    admission = db.get(Admission, admission_id)
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")

    validated_payload = payload

    if validated_payload.hospital_id is not None:
        admission.hospital_id = validated_payload.hospital_id
    if validated_payload.patient_id is not None:
        admission.patient_id = validated_payload.patient_id
    if validated_payload.doctor_id is not None:
        admission.doctor_id = validated_payload.doctor_id
    if validated_payload.admission_date is not None:
        admission.admission_date = to_datetime(validated_payload.admission_date) or admission.admission_date
    if validated_payload.discharge_date is not None:
        admission.discharge_date = to_datetime(validated_payload.discharge_date)
    if validated_payload.admission_type is not None:
        admission.admission_type = validated_payload.admission_type
    if validated_payload.ward_id is not None:
        admission.ward_id = validated_payload.ward_id
    if validated_payload.room_id is not None:
        admission.room_id = validated_payload.room_id
    if validated_payload.bed_number is not None:
        admission.bed_number = validated_payload.bed_number
    if validated_payload.reason_for_admission is not None:
        admission.reason_for_admission = validated_payload.reason_for_admission
    if validated_payload.diagnosis is not None:
        admission.diagnosis = validated_payload.diagnosis
    if validated_payload.phone_number is not None:
        admission.phone_number = validated_payload.phone_number
    if validated_payload.status is not None:
        admission.status = validated_payload.status
        if validated_payload.status == "DISCHARGED":
            if admission.room_id:
                room = db.get(Room, admission.room_id)
                if room:
                    room.status = "AVAILABLE"
            elif admission.bed_number:
                room = db.query(Room).filter(Room.number == admission.bed_number).first()
                if room:
                    room.status = "AVAILABLE"

    admission.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(admission)

    return _serialize_admission(admission)


@router.delete("/{admission_id}", status_code=status.HTTP_200_OK)
def delete_admission(admission_id: int, db: Session = Depends(get_db)):
    admission = db.get(Admission, admission_id)
    if not admission:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admission not found")

    db.delete(admission)
    db.commit()
    return {"message": "Admission deleted successfully"}
