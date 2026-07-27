from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.room import Room
from app.schemas.room import Room as RoomSchema, RoomCreate

router = APIRouter(prefix="/rooms", tags=["rooms"])

@router.get("/", response_model=List[RoomSchema])
def read_rooms(db: Session = Depends(get_db)):
    return db.query(Room).all()

@router.get("/{room_id}", response_model=RoomSchema)
def read_room(room_id: int, db: Session = Depends(get_db)):
    room = db.get(Room, room_id)
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Room not found")
    return room

@router.post("/", response_model=RoomSchema, status_code=status.HTTP_201_CREATED)
def create_room(room_in: RoomCreate, db: Session = Depends(get_db)):
    room = Room(
        hospital_id=room_in.hospital_id,
        ward_id=room_in.ward_id,
        room_number=room_in.number,
        room_type=room_in.room_type,
        room_charge=room_in.room_charge,
        status=room_in.status,
    )
    db.add(room)
    try:
        db.commit()
        db.refresh(room)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
    return room
