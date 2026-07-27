import json
from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.bill import Bill
from app.models.patient import Patient
from app.schemas.bill import Bill as BillSchema, BillCreate

router = APIRouter(prefix="/bills", tags=["bills"])


def _generate_bill_and_receipt_numbers(db: Session) -> tuple[str, str]:
    max_id = db.query(func.max(Bill.id)).scalar()
    next_id = (max_id or 0) + 1
    bill_number = f"BILL{next_id:06d}"
    receipt_id = f"REC{next_id:06d}"
    return bill_number, receipt_id


@router.get("/", response_model=List[BillSchema])
def read_bills(patient_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Bill)
    if patient_id:
        query = query.filter(Bill.patient_id == patient_id)
    return query.order_by(Bill.id.desc()).all()


@router.get("/{bill_id}", response_model=BillSchema)
def read_bill(bill_id: str, db: Session = Depends(get_db)):
    bill = None
    if bill_id.isdigit():
        bill = db.get(Bill, int(bill_id))
    if not bill:
        bill = db.query(Bill).filter(Bill.bill_number == bill_id).first()
    if not bill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill not found")
    return bill


@router.post("/", response_model=BillSchema, status_code=status.HTTP_201_CREATED)
def create_bill(bill_in: BillCreate, db: Session = Depends(get_db)):
    gen_bill_number, gen_receipt_id = _generate_bill_and_receipt_numbers(db)

    patient = db.get(Patient, bill_in.patient_id) if bill_in.patient_id else None
    patient_name = bill_in.patient_name or (f"{patient.name} {patient.last_name or ''}".strip() if patient else "Patient")
    uhid = bill_in.uhid or (patient.uhid if patient else None)

    items_str = bill_in.items if isinstance(bill_in.items, str) else (json.dumps(bill_in.items) if bill_in.items else None)

    bill = Bill(
        hospital_id=bill_in.hospital_id or 1,
        patient_id=bill_in.patient_id or 1,
        bill_number=bill_in.bill_number or gen_bill_number,
        receipt_id=bill_in.receipt_id or gen_receipt_id,
        uhid=uhid,
        visit_id=bill_in.visit_id or "OP000001",
        patient_name=patient_name,
        bill_date=bill_in.bill_date or date.today(),
        consultation_fee=bill_in.consultation_fee,
        room_charges=bill_in.room_charges,
        medicine_charges=bill_in.medicine_charges,
        other_charges=bill_in.other_charges,
        items=items_str,
        subtotal=bill_in.subtotal,
        discount_percent=bill_in.discount_percent,
        discount_amount=bill_in.discount_amount,
        tax_percent=bill_in.tax_percent,
        tax_amount=bill_in.tax_amount,
        grand_total=bill_in.grand_total or bill_in.total_amount,
        payment_mode=bill_in.payment_mode or "Cash",
        total_amount=bill_in.total_amount or bill_in.grand_total or 0,
        payment_status=bill_in.payment_status or "Paid",
        status=bill_in.status or "ACTIVE",
    )
    db.add(bill)

    if patient:
        patient.status = "Payment Completed" if bill.payment_status == "Paid" else "Payment Pending"

    db.commit()
    db.refresh(bill)
    return bill


@router.put("/{bill_id}", response_model=BillSchema)
def update_bill(bill_id: int, payload: dict, db: Session = Depends(get_db)):
    bill = db.get(Bill, bill_id)
    if not bill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill not found")

    for key, value in payload.items():
        if hasattr(bill, key) and value is not None:
            setattr(bill, key, value)

    db.commit()
    db.refresh(bill)
    return bill


@router.delete("/{bill_id}", status_code=status.HTTP_200_OK)
def delete_bill(bill_id: int, db: Session = Depends(get_db)):
    bill = db.get(Bill, bill_id)
    if not bill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill not found")

    db.delete(bill)
    db.commit()
    return {"message": "Bill deleted successfully"}
