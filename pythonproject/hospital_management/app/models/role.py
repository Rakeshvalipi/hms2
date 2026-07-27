from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.orm import relationship
from app.database.base import Base


class Role(Base):
    __tablename__ = "roles"

    id = Column("role_id", Integer, primary_key=True, index=True)
    name = Column("role_name", String, unique=True, index=True, nullable=False)
    description = Column(String, nullable=True)
    status = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, nullable=True)
    updated_by = Column(Integer, nullable=True)
    users = relationship("User", back_populates="role", cascade="all, delete-orphan")
