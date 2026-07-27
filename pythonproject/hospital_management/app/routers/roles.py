from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.role import Role
from app.schemas.role import Role as RoleSchema, RoleCreate

router = APIRouter(prefix="/roles", tags=["roles"])

@router.get("/", response_model=List[RoleSchema])
def read_roles(db: Session = Depends(get_db)):
    return db.query(Role).all()

@router.post("/", response_model=RoleSchema, status_code=status.HTTP_201_CREATED)
def create_role(role_in: RoleCreate, db: Session = Depends(get_db)):
    existing = db.query(Role).filter(Role.name == role_in.role_name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role already exists",
        )
    role = Role(name=role_in.role_name)
    db.add(role)
    db.commit()
    db.refresh(role)
    return role
