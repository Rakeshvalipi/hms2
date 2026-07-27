from typing import Optional
from pydantic import BaseModel


class RoomBase(BaseModel):
    hospital_id: int
    ward_id: int
    number: str
    room_type: Optional[str] = None
    room_charge: Optional[float] = None
    status: Optional[str] = None


class RoomCreate(RoomBase):
    pass


class Room(RoomBase):
    id: int

    model_config = {"from_attributes": True}
