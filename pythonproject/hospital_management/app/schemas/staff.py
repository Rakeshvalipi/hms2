from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class StaffBase(BaseModel):
    name: str
    profession: str
    department: Optional[str] = "General"
    mobile: Optional[str] = None
    email: Optional[str] = None
    qualification: Optional[str] = None
    consultation_fee: Optional[float] = 500.0
    shift: Optional[str] = "Morning"
    status: Optional[str] = "Active"


class StaffCreate(StaffBase):
    pass


class Staff(StaffBase):
    id: int
    staff_number: str
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
