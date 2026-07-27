from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.user import User

router = APIRouter(prefix="/db", tags=["db"])


class FormSubmission(BaseModel):
    fullname: str
    email: str
    phone: str
    message: str = ""


@router.get("/users")
def list_users(db: Session = Depends(get_db)):
    return db.query(User).all()


@router.post("/submit_form", status_code=status.HTTP_201_CREATED)
def submit_form(payload: FormSubmission, db: Session = Depends(get_db)):
    try:
        db.execute(
            text(
                """
                CREATE TABLE IF NOT EXISTS forms (
                    id SERIAL PRIMARY KEY,
                    fullname VARCHAR(255) NOT NULL,
                    email VARCHAR(255) NOT NULL,
                    phone VARCHAR(255) NOT NULL,
                    message TEXT DEFAULT ''
                )
                """
            )
        )
        db.execute(
            text(
                """
                INSERT INTO forms (fullname, email, phone, message)
                VALUES (:fullname, :email, :phone, :message)
                """
            ),
            {
                "fullname": payload.fullname,
                "email": payload.email,
                "phone": payload.phone,
                "message": payload.message,
            },
        )
        db.commit()
        return {"success": True, "message": "Form submitted successfully"}
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    finally:
        db.close()
