from pydantic import BaseModel, ConfigDict


class DeviceCreate(BaseModel):
    name: str
    device_type: str
    room: str
    status: bool = False


class DeviceUpdate(BaseModel):
    name: str | None = None
    device_type: str | None = None
    room: str | None = None
    status: bool | None = None


class DeviceResponse(BaseModel):
    id: int
    name: str
    device_type: str
    room: str
    status: bool

    model_config = ConfigDict(from_attributes=True)