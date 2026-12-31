from sqlalchemy import Column, Integer, String, Boolean
from sqlalchemy.orm import relationship

from app.config.database import Base


class Room(Base):
    __tablename__ = "rooms"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    description = Column(String(255), nullable=True)

    icon = Column(String(50), nullable=True)

    is_active = Column(Boolean, default=True)

    # Relationship with Device model
    devices = relationship("Device", back_populates="room")