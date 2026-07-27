from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import ValidationError
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.medicine import Medicine
from app.schemas.medicine import Medicine as MedicineSchema, MedicineCreate

router = APIRouter(prefix="/medicines", tags=["medicines"])

@router.get("/", response_model=List[MedicineSchema])
def read_medicines(db: Session = Depends(get_db)):
    return db.query(Medicine).all()

@router.get("/{medicine_id}", response_model=MedicineSchema)
def read_medicine(medicine_id: int, db: Session = Depends(get_db)):
    medicine = db.get(Medicine, medicine_id)
    if not medicine:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medicine not found")
    return medicine

@router.post("/", response_model=MedicineSchema, status_code=status.HTTP_201_CREATED)
def create_medicine(medicine_in: MedicineCreate, db: Session = Depends(get_db)):
    medicine = Medicine(
        hospital_id=medicine_in.hospital_id,
        name=medicine_in.name,
        medicine_code=medicine_in.medicine_code,
        manufacturer=medicine_in.manufacturer,
        unit_price=medicine_in.unit_price,
        stock_quantity=medicine_in.stock_quantity,
        expiry_date=medicine_in.expiry_date,
        status=medicine_in.status,
    )
    db.add(medicine)
    try:
        db.commit()
        db.refresh(medicine)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    return medicine

@router.put("/{medicine_id}", response_model=MedicineSchema)
def update_medicine(medicine_id: int, payload: dict, db: Session = Depends(get_db)):
    medicine = db.get(Medicine, medicine_id)
    if not medicine:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medicine not found")

    update_data = {key: value for key, value in medicine.__dict__.items() if not key.startswith("_")}
    update_data.update(payload)

    try:
        validated = MedicineCreate.model_validate(update_data)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=exc.errors()) from exc

    for key, value in validated.model_dump().items():
        if hasattr(medicine, key):
            setattr(medicine, key, value)

    db.commit()
    db.refresh(medicine)
    return medicine

@router.delete("/{medicine_id}", status_code=status.HTTP_200_OK)
def delete_medicine(medicine_id: int, db: Session = Depends(get_db)):
    medicine = db.get(Medicine, medicine_id)
    if not medicine:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medicine not found")

    db.delete(medicine)
    db.commit()
    return {"message": "Medicine deleted successfully"}
