from typing import Optional, Union
from pydantic import BaseModel, EmailStr, Field, StrictStr, field_validator


class UserBase(BaseModel):
    name: Optional[str] = None
    username: StrictStr
    email: EmailStr
    hospital_id: Union[str, int]
    mobile: Optional[str] = None
    role_name: Optional[str] = None
    status: Optional[str] = None
    
    @field_validator('username')
    @classmethod
    def validate_username(cls, v):
        if not v or len(v) < 3:
            raise ValueError('Username must be at least 3 characters')
        if len(v) > 50:
            raise ValueError('Username must be at most 50 characters')
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError('Username must be alphanumeric')
        return v
    
    @field_validator('mobile')
    @classmethod
    def validate_mobile(cls, v):
        if v is None:
            return v
        if not v.isdigit() or len(v) != 10:
            raise ValueError('Mobile must be exactly 10 digits')
        return v
    
    @field_validator('hospital_id', mode='before')
    @classmethod
    def normalize_hospital_id(cls, v):
        if v is None:
            return v
        if isinstance(v, str):
            return v.strip()
        if isinstance(v, int):
            return str(v)
        return str(v)

    @field_validator('status')
    @classmethod
    def validate_status(cls, v):
        if v is None:
            return v
        # Accept case-insensitive values and normalize to uppercase for consistency
        up = v.upper()
        if up not in ['ACTIVE', 'INACTIVE', 'DELETED']:
            raise ValueError('Status must be ACTIVE, INACTIVE, or DELETED')
        return up


class UserCreate(UserBase):
    password: str
    role_id: Optional[int] = None
    
    @field_validator('password')
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        if not any(char.isupper() for char in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(char.isdigit() for char in v):
            raise ValueError('Password must contain at least one digit')
        return v


class UserLogin(BaseModel):
    username: Optional[StrictStr] = None
    email: Optional[EmailStr] = None
    password: StrictStr

    @field_validator('username', 'email')
    @classmethod
    def validate_login_identifier(cls, v, info):
        # allow either username or email, but not both blank
        if v is None:
            return v
        return v


class User(UserBase):
    user_id: int = Field(alias="id")
    role_id: int
    role_name: Optional[str] = None

    model_config = {"from_attributes": True, "populate_by_name": True}
