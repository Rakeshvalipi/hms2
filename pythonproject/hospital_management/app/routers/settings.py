from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import exc
import logging
from app.database.session import get_db
from app.models.setting import Setting
from app.schemas.setting import Setting as SettingSchema, SettingCreate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/settings", tags=["settings"])

@router.get("/", response_model=List[SettingSchema])
def read_settings(db: Session = Depends(get_db)):
    return db.query(Setting).all()

@router.get("/{setting_id}", response_model=SettingSchema)
def read_setting(setting_id: int, db: Session = Depends(get_db)):
    setting = db.get(Setting, setting_id)
    if not setting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Setting not found")
    return setting

@router.post("/", response_model=SettingSchema, status_code=status.HTTP_201_CREATED)
def create_setting(setting_in: SettingCreate, db: Session = Depends(get_db)):
    try:
        existing = db.query(Setting).filter(Setting.key == setting_in.key).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Setting key already exists",
            )
        setting = Setting(
            hospital_id=setting_in.hospital_id,
            key=setting_in.key,
            value=setting_in.value,
            created_by=setting_in.created_by if hasattr(setting_in, 'created_by') else None,
            updated_by=setting_in.updated_by if hasattr(setting_in, 'updated_by') else None,
        )
        db.add(setting)
        db.commit()
        db.refresh(setting)
        return setting
    except exc.IntegrityError as e:
        db.rollback()
        logger.error(f"Database integrity error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Database error: {str(e.orig)}"
        )
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating setting: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating setting: {str(e)}"
        )
