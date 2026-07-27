from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.hospital import Hospital
from app.schemas.hospital import Hospital as HospitalSchema, HospitalCreate

router = APIRouter(prefix="/hospitals", tags=["hospitals"])

@router.get("/", response_model=List[HospitalSchema])
def read_hospitals(db: Session = Depends(get_db)):
    return db.query(Hospital).all()

@router.get("/{hospital_id}", response_model=HospitalSchema)
def read_hospital(hospital_id: int, db: Session = Depends(get_db)):
    hospital = db.get(Hospital, hospital_id)
    if not hospital:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital not found")
    return hospital

@router.post("/", response_model=HospitalSchema, status_code=status.HTTP_201_CREATED)
def create_hospital(hospital_in: HospitalCreate, db: Session = Depends(get_db)):
    hospital = Hospital(
        name=hospital_in.name,
        address=hospital_in.address,
        phone=getattr(hospital_in, 'phone', None),
        email=getattr(hospital_in, 'email', None),
        status=getattr(hospital_in, 'status', None),
    )
    try:
        db.add(hospital)
        db.commit()
        db.refresh(hospital)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    return hospital
