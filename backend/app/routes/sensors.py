
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.models.sensor import SensorReading
from app.models.device import Device
from app.models.room import Room
from app.models.notification import Notification
from app.schemas.sensor import SensorCreate, SensorResponse


router = APIRouter(
    prefix="/api/sensors",
    tags=["Sensors"]
)


# Alert thresholds
HIGH_TEMPERATURE = 35.0
HIGH_HUMIDITY = 80.0


# POST: Receive sensor data, control lights, and generate notifications
@router.post("/", response_model=SensorResponse, status_code=201)
def create_reading(
    reading_data: SensorCreate,
    db: Session = Depends(get_db)
):
    # Find Living Room
    living_room = db.query(Room).filter(
        Room.name == "Living Room"
    ).first()

    if not living_room:
        raise HTTPException(
            status_code=404,
            detail="Living Room not found"
        )

    # Get previous sensor reading
    previous_reading = db.query(SensorReading).order_by(
        SensorReading.id.desc()
    ).first()

    # Save new sensor reading
    reading = SensorReading(
        **reading_data.model_dump()
    )

    db.add(reading)

    # Find automatic lights in Living Room
    lights = db.query(Device).filter(
        Device.room_id == living_room.id,
        Device.device_type == "light",
        Device.control_mode == "auto"
    ).all()

    # Automatically control lights based on motion
    for light in lights:
        light.status = reading_data.motion

    # Prepare automatic notifications
    new_notifications = []

    # 1. High temperature alert
    temperature_is_high = (
        reading_data.temperature > HIGH_TEMPERATURE
    )

    previous_temperature_was_normal = (
        previous_reading is None
        or previous_reading.temperature <= HIGH_TEMPERATURE
    )

    if temperature_is_high and previous_temperature_was_normal:
        new_notifications.append(
            Notification(
                title="High Temperature Alert",
                message=(
                    f"Temperature has reached "
                    f"{reading_data.temperature}°C. "
                    "Please check your smart home environment."
                ),
                severity="danger"
            )
        )

    # 2. High humidity alert
    humidity_is_high = (
        reading_data.humidity > HIGH_HUMIDITY
    )

    previous_humidity_was_normal = (
        previous_reading is None
        or previous_reading.humidity <= HIGH_HUMIDITY
    )

    if humidity_is_high and previous_humidity_was_normal:
        new_notifications.append(
            Notification(
                title="High Humidity Alert",
                message=(
                    f"Humidity has reached "
                    f"{reading_data.humidity}%. "
                    "Please check the room environment."
                ),
                severity="danger"
            )
        )

    # 3. Motion detected alert
    previous_motion = (
        previous_reading.motion
        if previous_reading is not None
        else False
    )

    if reading_data.motion and not previous_motion:
        new_notifications.append(
            Notification(
                title="Motion Detected",
                message=(
                    "Motion has been detected in the Living Room."
                ),
                severity="warning"
            )
        )

    # Save generated notifications
    if new_notifications:
        db.add_all(new_notifications)

    # Save sensor reading, device changes, and notifications
    db.commit()
    db.refresh(reading)

    return reading


# GET: Get latest sensor reading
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


# GET: Get sensor reading history
@router.get("/history", response_model=list[SensorResponse])
def get_sensor_history(
    limit: int = 50,
    db: Session = Depends(get_db)
):
    if limit < 1 or limit > 500:
        raise HTTPException(
            status_code=400,
            detail="Limit must be between 1 and 500"
        )

    readings = db.query(SensorReading).order_by(
        SensorReading.id.desc()
    ).limit(limit).all()

    return readings
