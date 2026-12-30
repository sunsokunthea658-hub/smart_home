from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator

# Lengths match the columns in app/models/device.py
DeviceName = Annotated[str, Field(min_length=1, max_length=100)]
DeviceType = Annotated[str, Field(min_length=1, max_length=50)]
DeviceRoom = Annotated[str, Field(min_length=1, max_length=100)]


class DeviceCreate(BaseModel):
    name: DeviceName
    device_type: DeviceType
    room: DeviceRoom
    status: bool = False


class DeviceUpdate(BaseModel):
    name: DeviceName | None = None
    device_type: DeviceType | None = None
    room: DeviceRoom | None = None
    status: bool | None = None

    # A field may be left out, but no column can be set to null
    @field_validator("*", mode="before")
    @classmethod
    def not_null(cls, value):
        if value is None:
            raise ValueError("must not be null")
        return value


class DeviceResponse(BaseModel):
    id: int
    name: str
    device_type: str
    room: str
    # Older rows may hold NULL; treat them as the default (off)
    status: Annotated[
        bool, BeforeValidator(lambda value: False if value is None else value)
    ]

    model_config = ConfigDict(from_attributes=True)
