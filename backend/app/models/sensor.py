from sqlalchemy import Boolean, Column, DateTime, Float, Integer, false, func
from app.config.database import Base


class SensorReading(Base):
    __tablename__ = "sensor_readings"

    id = Column(Integer, primary_key=True, index=True)
    temperature = Column(Float, nullable=True)
    humidity = Column(Float, nullable=True)
    motion = Column(Boolean, nullable=False, default=False, server_default=false())
    solar_voltage = Column(Float, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
