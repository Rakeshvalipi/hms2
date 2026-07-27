from typing import Optional
from pydantic import BaseModel


class SettingBase(BaseModel):
    hospital_id: int
    key: str
    value: Optional[str] = None
    created_by: Optional[int] = None
    updated_by: Optional[int] = None


class SettingCreate(SettingBase):
    pass


class Setting(SettingBase):
    id: int
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

    model_config = {"from_attributes": True}
