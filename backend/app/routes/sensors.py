
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.models.sensor import SensorReading
from app.models.device import Device
from app.models.room import Room
from app.schemas.sensor import SensorCreate, SensorResponse

router = APIRouter(
    prefix="/api/sensors",
    tags=["Sensors"]
)


# POST: Receive sensor reading and control Living Room lights
@router.post("/", response_model=SensorResponse, status_code=201)
def create_reading(
    reading_data: SensorCreate,
    db: Session = Depends(get_db)
):
    # 1. Find Living Room
    living_room = db.query(Room).filter(
        Room.name == "Living Room"
    ).first()

    if not living_room:
        raise HTTPException(
            status_code=404,
            detail="Living Room not found"
        )

    # 2. Save sensor reading
    reading = SensorReading(
        **reading_data.model_dump()
    )

    db.add(reading)

    # 3. Find all lights in Living Room
    lights = db.query(Device).filter(
        Device.room_id == living_room.id,
        Device.device_type == "light"
    ).all()

    # 4. Automatically control lights
    for light in lights:
        light.status = reading_data.motion

    # 5. Save changes
    db.commit()
    db.refresh(reading)

    return reading


# GET: Get newest sensor reading
@router.get("/latest", response_model=SensorResponse)
def get_latest_reading(
    db: Session = Depends(get_db)
):
    reading = db.query(SensorReading).order_by(
        SensorReading.id.desc()
    ).first()

    if not reading:
        raise HTTPException(
            status_code=404,
            detail="No sensor readings yet"
        )

    return reading
