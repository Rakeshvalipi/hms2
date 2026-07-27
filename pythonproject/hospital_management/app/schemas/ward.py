from typing import Optional
from pydantic import BaseModel


class WardBase(BaseModel):
    hospital_id: int
    name: str
    ward_type: Optional[str] = None
    total_rooms: Optional[int] = None
    status: Optional[str] = None


class WardCreate(WardBase):
    pass


class Ward(WardBase):
    id: int

    model_config = {"from_attributes": True}
