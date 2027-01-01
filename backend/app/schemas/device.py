from typing import Annotated, Literal
from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator


DeviceName = Annotated[str, Field(min_length=1, max_length=100)]
DeviceType = Annotated[str, Field(min_length=1, max_length=50)]

ControlMode = Literal["manual", "auto"]


class DeviceCreate(BaseModel):
    name: DeviceName
    device_type: DeviceType
    room_id: int | None = Field(default=None, ge=1)
    status: bool = False
    control_mode: ControlMode = "manual"


class DeviceUpdate(BaseModel):
    name: DeviceName | None = None
    device_type: DeviceType | None = None
    room_id: int | None = Field(default=None, ge=1)
    status: bool | None = None
    control_mode: ControlMode | None = None

    # room_id may be null: the device is then in no room
    @field_validator(
        "name", "device_type", "status", "control_mode", mode="before"
    )
    @classmethod
    def not_null(cls, value):
        if value is None:
            raise ValueError("Field must not be null")
        return value


class DeviceResponse(BaseModel):
    id: int
    name: str
    device_type: str
    room_id: int | None
    status: Annotated[bool, BeforeValidator(lambda value: False if value is None else value)]
    control_mode: ControlMode

    model_config = ConfigDict(from_attributes=True)