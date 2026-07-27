from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import ValidationError
from sqlalchemy.orm import Session
from sqlalchemy import exc
import logging
from app.database.session import get_db
from app.models.payment import Payment
from app.schemas.payment import Payment as PaymentSchema, PaymentCreate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/payments", tags=["payments"])

@router.get("/", response_model=List[PaymentSchema])
def read_payments(db: Session = Depends(get_db)):
    return db.query(Payment).all()

@router.get("/{payment_id}", response_model=PaymentSchema)
def read_payment(payment_id: int, db: Session = Depends(get_db)):
    payment = db.get(Payment, payment_id)
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")
    return payment

@router.post("/", response_model=PaymentSchema, status_code=status.HTTP_201_CREATED)
def create_payment(payment_in: PaymentCreate, db: Session = Depends(get_db)):
    try:
        payment = Payment(
            bill_id=payment_in.bill_id,
            payment_date=payment_in.payment_date,
            amount=payment_in.amount,
            payment_method=payment_in.payment_method,
            transaction_reference=payment_in.transaction_reference,
            remarks=payment_in.remarks,
            status=payment_in.status,
        )
        db.add(payment)
        db.commit()
        db.refresh(payment)
        return payment
    except exc.IntegrityError as e:
        db.rollback()
        logger.error(f"Database integrity error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Database error: {str(e.orig)}"
        )
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating payment: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating payment: {str(e)}"
        )

@router.put("/{payment_id}", response_model=PaymentSchema)
def update_payment(payment_id: int, payload: dict, db: Session = Depends(get_db)):
    payment = db.get(Payment, payment_id)
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")

    update_data = {key: value for key, value in payment.__dict__.items() if not key.startswith("_")}
    update_data.update(payload)

    try:
        validated = PaymentCreate.model_validate(update_data)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=exc.errors()) from exc

    for key, value in validated.model_dump().items():
        if hasattr(payment, key):
            setattr(payment, key, value)

    db.commit()
    db.refresh(payment)
    return payment

@router.delete("/{payment_id}", status_code=status.HTTP_200_OK)
def delete_payment(payment_id: int, db: Session = Depends(get_db)):
    payment = db.get(Payment, payment_id)
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")

    db.delete(payment)
    db.commit()
    return {"message": "Payment deleted successfully"}
