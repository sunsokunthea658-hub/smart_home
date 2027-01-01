from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.config.security import get_current_user
from app.models.room import Room
from app.schemas.room import RoomCreate, RoomUpdate, RoomResponse


router = APIRouter(
    prefix="/api/rooms",
    tags=["Rooms"],
    dependencies=[Depends(get_current_user)]
)


# GET: Get all rooms
@router.get("/", response_model=list[RoomResponse])
def get_rooms(db: Session = Depends(get_db)):

    rooms = db.query(Room).all()

    return rooms


# GET: Get one room
@router.get("/{room_id}", response_model=RoomResponse)
def get_room(room_id: int, db: Session = Depends(get_db)):

    room = db.query(Room).filter(
        Room.id == room_id
    ).first()

    if not room:
        raise HTTPException(
            status_code=404,
            detail="Room not found"
        )

    return room


# POST: Create room
@router.post("/", response_model=RoomResponse, status_code=201)
def create_room(
    room_data: RoomCreate,
    db: Session = Depends(get_db)
):

    new_room = Room(
        name=room_data.name,
        description=room_data.description,
        icon=room_data.icon,
        is_active=room_data.is_active
    )

    db.add(new_room)
    db.commit()
    db.refresh(new_room)

    return new_room


# PUT: Update room
@router.put("/{room_id}", response_model=RoomResponse)
def update_room(
    room_id: int,
    room_data: RoomUpdate,
    db: Session = Depends(get_db)
):

    room = db.query(Room).filter(
        Room.id == room_id
    ).first()

    if not room:
        raise HTTPException(
            status_code=404,
            detail="Room not found"
        )

    update_data = room_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(room, key, value)

    db.commit()
    db.refresh(room)

    return room


# DELETE: Delete room
@router.delete("/{room_id}")
def delete_room(
    room_id: int,
    db: Session = Depends(get_db)
):

    room = db.query(Room).filter(
        Room.id == room_id
    ).first()

    if not room:
        raise HTTPException(
            status_code=404,
            detail="Room not found"
        )

    db.delete(room)
    db.commit()

    return {
        "message": "Room deleted successfully"
    }