from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.staff import Staff
from app.schemas.staff import Staff as StaffSchema, StaffCreate

router = APIRouter(prefix="/staff", tags=["staff"])


def _generate_next_staff_number(db: Session) -> str:
    max_id = db.query(func.max(Staff.id)).scalar()
    next_id = (max_id or 0) + 1
    return f"STF{next_id:05d}"


@router.get("/", response_model=List[StaffSchema])
def list_staff(profession: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Staff)
    if profession:
        query = query.filter(Staff.profession == profession)
    return query.order_by(Staff.id.desc()).all()


@router.get("/{staff_id}", response_model=StaffSchema)
def get_staff(staff_id: int, db: Session = Depends(get_db)):
    staff = db.get(Staff, staff_id)
    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff member not found")
    return staff


@router.post("/", response_model=StaffSchema, status_code=status.HTTP_201_CREATED)
def create_staff(payload: StaffCreate, db: Session = Depends(get_db)):
    staff_number = _generate_next_staff_number(db)
    staff = Staff(
        staff_number=staff_number,
        name=payload.name,
        profession=payload.profession,
        department=payload.department or "General",
        mobile=payload.mobile,
        email=payload.email,
        qualification=payload.qualification,
        consultation_fee=payload.consultation_fee or 500.0,
        shift=payload.shift or "Morning",
        status=payload.status or "Active",
    )
    db.add(staff)
    try:
        db.commit()
        db.refresh(staff)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    return staff


@router.put("/{staff_id}", response_model=StaffSchema)
def update_staff(staff_id: int, payload: dict, db: Session = Depends(get_db)):
    staff = db.get(Staff, staff_id)
    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff member not found")

    for key, value in payload.items():
        if hasattr(staff, key) and value is not None:
            setattr(staff, key, value)

    db.commit()
    db.refresh(staff)
    return staff


@router.delete("/{staff_id}", status_code=status.HTTP_200_OK)
def delete_staff(staff_id: int, db: Session = Depends(get_db)):
    staff = db.get(Staff, staff_id)
    if not staff:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff member not found")

    db.delete(staff)
    db.commit()
    return {"message": "Staff member deleted successfully"}
