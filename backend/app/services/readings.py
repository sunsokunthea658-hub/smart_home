from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.device import Device
from app.models.notification import Notification
from app.models.room import Room
from app.models.sensor import SensorReading
from app.schemas.sensor import SensorCreate

# Alert thresholds
HIGH_TEMPERATURE = 35.0
HIGH_HUMIDITY = 80.0


def crossed(value, previous, limit):
    """True when a value goes above the limit. None means the read failed."""
    return (
        value is not None and value > limit
        and (previous is None or previous <= limit)
    )


def last_value(db: Session, column):
    """Latest value that was really read, so a failed read repeats no alert."""
    return db.query(column).filter(
        column.is_not(None)
    ).order_by(SensorReading.id.desc()).limit(1).scalar()


def save_reading(db: Session, data: SensorCreate) -> SensorReading:
    """Save sensor data, control automatic lights, and add notifications."""
    previous_temperature = last_value(db, SensorReading.temperature)
    previous_humidity = last_value(db, SensorReading.humidity)
    previous_motion = last_value(db, SensorReading.motion)

    reading = SensorReading(**data.model_dump())
    db.add(reading)

    # Automatic lights in the Living Room follow the motion sensor
    lights = db.query(Device).join(Room).filter(
        Room.name == "Living Room",
        func.lower(Device.device_type) == "light",
        Device.control_mode == "auto"
    ).all()

    for light in lights:
        light.status = data.motion

    if crossed(data.temperature, previous_temperature, HIGH_TEMPERATURE):
        db.add(Notification(
            title="High Temperature Alert",
            message=(
                f"Temperature has reached {data.temperature}°C. "
                "Please check your smart home environment."
            ),
            severity="danger"
        ))

    if crossed(data.humidity, previous_humidity, HIGH_HUMIDITY):
        db.add(Notification(
            title="High Humidity Alert",
            message=(
                f"Humidity has reached {data.humidity}%. "
                "Please check the room environment."
            ),
            severity="danger"
        ))

    if data.motion and not previous_motion:
        db.add(Notification(
            title="Motion Detected",
            message="Motion has been detected in the Living Room.",
            severity="warning"
        ))

    db.commit()
    db.refresh(reading)
    return reading
