from sqlalchemy import JSON, Column, DateTime, Integer, String

from app.config.database import Base


class Board(Base):
    """An ESP32. All times are UTC."""

    __tablename__ = "boards"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)

    # One-time code typed on the setup page (only the hash is stored)
    pairing_hash = Column(String(64), nullable=True, unique=True)
    pairing_expires = Column(DateTime, nullable=True)

    # Key the board sends with every request (only the hash is stored)
    key_hash = Column(String(64), nullable=True, unique=True)

    # Device id for each relay, in the order IN1 to IN4
    device_ids = Column(JSON, nullable=False, default=list)

    # Pins and options. config_version goes up with every change, and
    # applied_version is the version the board is running now.
    config = Column(JSON, nullable=True)
    config_version = Column(Integer, nullable=False, default=0)
    applied_version = Column(Integer, nullable=False, default=0)
    config_error = Column(String(255), nullable=True)

    last_seen = Column(DateTime, nullable=True)
