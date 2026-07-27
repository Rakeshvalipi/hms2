from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import ValidationError
from sqlalchemy.orm import Session
from sqlalchemy import exc
import logging
from app.database.session import get_db
from app.models.prescription import Prescription
from app.schemas.prescription import Prescription as PrescriptionSchema, PrescriptionCreate
from datetime import date

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/prescriptions", tags=["prescriptions"])

@router.get("/", response_model=List[PrescriptionSchema])
def read_prescriptions(db: Session = Depends(get_db)):
    return db.query(Prescription).all()

@router.get("/{prescription_id}", response_model=PrescriptionSchema)
def read_prescription(prescription_id: int, db: Session = Depends(get_db)):
    prescription = db.get(Prescription, prescription_id)
    if not prescription:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found")
    return prescription

@router.post("/", response_model=PrescriptionSchema, status_code=status.HTTP_201_CREATED)
def create_prescription(prescription_in: PrescriptionCreate, db: Session = Depends(get_db)):
    try:
        prescription = Prescription(
            hospital_id=prescription_in.hospital_id,
            patient_id=prescription_in.patient_id,
            doctor_id=prescription_in.doctor_id,
            medicine_id=prescription_in.medicine_id,
            prescription_date=prescription_in.prescription_date or date.today(),
            dosage=prescription_in.dosage or "As directed",
            frequency=prescription_in.frequency,
            duration=prescription_in.duration,
            instructions=prescription_in.instructions,
            status=prescription_in.status,
        )
        db.add(prescription)
        db.commit()
        db.refresh(prescription)
        return prescription
    except exc.IntegrityError as e:
        db.rollback()
        logger.error(f"Database integrity error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Database error: {str(e.orig)}"
        )
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating prescription: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating prescription: {str(e)}"
        )

@router.put("/{prescription_id}", response_model=PrescriptionSchema)
def update_prescription(prescription_id: int, payload: dict, db: Session = Depends(get_db)):
    prescription = db.get(Prescription, prescription_id)
    if not prescription:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found")

    update_data = {key: value for key, value in prescription.__dict__.items() if not key.startswith("_")}
    update_data.update(payload)

    try:
        validated = PrescriptionCreate.model_validate(update_data)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=exc.errors()) from exc

    for key, value in validated.model_dump().items():
        if hasattr(prescription, key):
            setattr(prescription, key, value)

    db.commit()
    db.refresh(prescription)
    return prescription

@router.delete("/{prescription_id}", status_code=status.HTTP_200_OK)
def delete_prescription(prescription_id: int, db: Session = Depends(get_db)):
    prescription = db.get(Prescription, prescription_id)
    if not prescription:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prescription not found")

    db.delete(prescription)
    db.commit()
    return {"message": "Prescription deleted successfully"}
