from pydantic import BaseModel, Field


class RoleBase(BaseModel):
    role_name: str = Field(alias="name")

    model_config = {"populate_by_name": True}


class RoleCreate(RoleBase):
    pass


class Role(RoleBase):
    id: int

    model_config = {"from_attributes": True, "populate_by_name": True}
