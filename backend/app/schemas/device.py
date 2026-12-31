
from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator


# Validation
DeviceName = Annotated[str, Field(min_length=1, max_length=100)]
DeviceType = Annotated[str, Field(min_length=1, max_length=50)]


# Schema for creating a device
class DeviceCreate(BaseModel):
    name: DeviceName
    device_type: DeviceType
    room_id: int | None = Field(default=None, ge=1)
    status: bool = False


# Schema for updating a device
class DeviceUpdate(BaseModel):
    name: DeviceName | None = None
    device_type: DeviceType | None = None
    room_id: int | None = Field(default=None, ge=1)
    status: bool | None = None

    @field_validator("*", mode="before")
    @classmethod
    def not_null(cls, value):
        if value is None:
            raise ValueError("Field must not be null")
        return value


# Schema for returning device information
class DeviceResponse(BaseModel):
    id: int
    name: str
    device_type: str
    room_id: int | None

    status: Annotated[
        bool,
        BeforeValidator(lambda value: False if value is None else value)
    ]

    model_config = ConfigDict(from_attributes=True)
