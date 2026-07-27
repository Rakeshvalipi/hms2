from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.doctor import Doctor
from app.models.staff import Staff

router = APIRouter(prefix="/doctors", tags=["doctors"])


@router.get("/")
def read_doctors(db: Session = Depends(get_db)):
    doctors = db.query(Doctor).all()
    if doctors:
        result = []
        for d in doctors:
            dept_name = d.department.name if d.department else "General Medicine"
            result.append({
                "id": d.id,
                "name": f"{d.name} {d.last_name or ''}".strip(),
                "displayName": f"Dr. {d.name} {d.last_name or ''}".strip(),
                "department": dept_name,
                "consultation_fee": d.consultation_fee or 500,
                "specialization": d.specialization or "General Physician",
                "doctor_code": d.doctor_code,
            })
        return result

    # Check Staff table for doctors
    staff_doctors = db.query(Staff).filter(Staff.profession == "Doctor", Staff.status == "Active").all()
    if staff_doctors:
        return [
            {
                "id": s.id,
                "name": s.name,
                "displayName": s.name if s.name.startswith("Dr.") else f"Dr. {s.name}",
                "department": s.department or "General Medicine",
                "consultation_fee": s.consultation_fee or 500,
                "specialization": s.qualification or "Specialist",
                "doctor_code": s.staff_number,
            }
            for s in staff_doctors
        ]

    # Default fallback list so reception forms are immediately functional
    return [
        {
            "id": 1,
            "name": "Dr. Sarah Jenkins",
            "displayName": "Dr. Sarah Jenkins",
            "department": "Cardiology",
            "consultation_fee": 800,
            "specialization": "Interventional Cardiology",
            "doctor_code": "DOC001",
        },
        {
            "id": 2,
            "name": "Dr. Rajesh Kumar",
            "displayName": "Dr. Rajesh Kumar",
            "department": "Orthopedics",
            "consultation_fee": 600,
            "specialization": "Orthopedic Surgery",
            "doctor_code": "DOC002",
        },
        {
            "id": 3,
            "name": "Dr. Anita Sharma",
            "displayName": "Dr. Anita Sharma",
            "department": "Pediatrics",
            "consultation_fee": 500,
            "specialization": "General Pediatrics",
            "doctor_code": "DOC003",
        },
    ]


@router.get("/{doctor_id}")
def read_doctor(doctor_id: int, db: Session = Depends(get_db)):
    doctor = db.get(Doctor, doctor_id)
    if doctor:
        return {
            "id": doctor.id,
            "name": f"{doctor.name} {doctor.last_name or ''}".strip(),
            "displayName": f"Dr. {doctor.name} {doctor.last_name or ''}".strip(),
            "department": doctor.department.name if doctor.department else "General Medicine",
            "consultation_fee": doctor.consultation_fee or 500,
            "specialization": doctor.specialization or "Specialist",
            "doctor_code": doctor.doctor_code,
        }

    staff = db.get(Staff, doctor_id)
    if staff and staff.profession == "Doctor":
        return {
            "id": staff.id,
            "name": staff.name,
            "displayName": staff.name if staff.name.startswith("Dr.") else f"Dr. {staff.name}",
            "department": staff.department or "General Medicine",
            "consultation_fee": staff.consultation_fee or 500,
            "specialization": staff.qualification or "Specialist",
            "doctor_code": staff.staff_number,
        }

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Doctor not found")
