from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.ward import Ward
from app.schemas.ward import Ward as WardSchema, WardCreate

router = APIRouter(prefix="/wards", tags=["wards"])

@router.get("/", response_model=List[WardSchema])
def read_wards(db: Session = Depends(get_db)):
    return db.query(Ward).all()

@router.get("/{ward_id}", response_model=WardSchema)
def read_ward(ward_id: int, db: Session = Depends(get_db)):
    ward = db.get(Ward, ward_id)
    if not ward:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ward not found")
    return ward

@router.post("/", response_model=WardSchema, status_code=status.HTTP_201_CREATED)
def create_ward(ward_in: WardCreate, db: Session = Depends(get_db)):
    ward = Ward(
        hospital_id=ward_in.hospital_id,
        name=ward_in.name,
        ward_type=ward_in.ward_type,
        total_rooms=ward_in.total_rooms,
        status=ward_in.status,
    )
    db.add(ward)
    db.commit()
    db.refresh(ward)
    return ward
