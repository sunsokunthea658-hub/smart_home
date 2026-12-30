from sqlalchemy import Column, Integer, String, Boolean, false
from app.config.database import Base


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    device_type = Column(String(50), nullable=False)
    room = Column(String(100), nullable=False)
    status = Column(Boolean, nullable=False, default=False, server_default=false())
