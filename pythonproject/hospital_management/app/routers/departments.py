from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.department import Department
from app.schemas.department import Department as DepartmentSchema, DepartmentCreate

router = APIRouter(prefix="/departments", tags=["departments"])

@router.get("/", response_model=List[DepartmentSchema])
def read_departments(db: Session = Depends(get_db)):
    return db.query(Department).all()

@router.get("/{department_id}", response_model=DepartmentSchema)
def read_department(department_id: int, db: Session = Depends(get_db)):
    department = db.get(Department, department_id)
    if not department:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    return department

@router.post("/", response_model=DepartmentSchema, status_code=status.HTTP_201_CREATED)
def create_department(department_in: DepartmentCreate, db: Session = Depends(get_db)):
    department = Department(name=department_in.name, hospital_id=department_in.hospital_id)
    db.add(department)
    db.commit()
    db.refresh(department)
    return department
