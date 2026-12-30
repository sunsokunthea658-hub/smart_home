from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# Sent by the ESP32. A value is null when that sensor could not be read.
class SensorCreate(BaseModel):
    temperature: float | None = Field(default=None, ge=-50, le=100)
    humidity: float | None = Field(default=None, ge=0, le=100)
    motion: bool = False
    solar_voltage: float | None = Field(default=None, ge=0, le=100)


class SensorResponse(BaseModel):
    id: int
    temperature: float | None
    humidity: float | None
    motion: bool
    solar_voltage: float | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
