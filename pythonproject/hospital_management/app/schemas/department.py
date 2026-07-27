from pydantic import BaseModel


class DepartmentBase(BaseModel):
    name: str
    hospital_id: int


class DepartmentCreate(DepartmentBase):
    pass


class Department(DepartmentBase):
    id: int

    model_config = {"from_attributes": True}
