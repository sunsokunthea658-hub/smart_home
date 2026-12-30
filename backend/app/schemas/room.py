from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, field_validator

# Lengths match the columns in app/models/room.py
RoomName = Annotated[str, Field(min_length=1, max_length=100)]
RoomDescription = Annotated[str, Field(max_length=255)]
RoomIcon = Annotated[str, Field(max_length=50)]


# Schema for creating a room
class RoomCreate(BaseModel):
    name: RoomName
    description: RoomDescription | None = None
    icon: RoomIcon | None = None
    is_active: bool = True


# Schema for updating a room
class RoomUpdate(BaseModel):
    name: RoomName | None = None
    description: RoomDescription | None = None
    icon: RoomIcon | None = None
    is_active: bool | None = None

    # A field may be left out, but these columns cannot be set to null
    @field_validator("name", "is_active", mode="before")
    @classmethod
    def not_null(cls, value):
        if value is None:
            raise ValueError("must not be null")
        return value


# Schema for returning room information
class RoomResponse(BaseModel):
    id: int
    name: str
    description: str | None
    icon: str | None
    # Older rows may hold NULL; treat them as the default (active)
    is_active: Annotated[
        bool, BeforeValidator(lambda value: True if value is None else value)
    ]

    model_config = ConfigDict(from_attributes=True)
