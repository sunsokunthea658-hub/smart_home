from sqlalchemy import Column, Integer, String, Boolean, ForeignKey
from sqlalchemy.orm import relationship

from app.config.database import Base


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    device_type = Column(String(50), nullable=False)

    room_id = Column(
        Integer,
        ForeignKey("rooms.id"),
        nullable=True
    )

    status = Column(Boolean, default=False)

    # Manual or Auto control
    control_mode = Column(
        String(20),
        nullable=False,
        default="manual"
    )

    room = relationship("Room", back_populates="devices")