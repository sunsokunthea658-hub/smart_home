
from pydantic import BaseModel, ConfigDict


# Schema for creating a room
class RoomCreate(BaseModel):
    name: str
    description: str | None = None
    icon: str | None = None
    is_active: bool = True


# Schema for updating a room
class RoomUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    icon: str | None = None
    is_active: bool | None = None


# Schema for returning room information
class RoomResponse(BaseModel):
    id: int
    name: str
    description: str | None
    icon: str | None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)
