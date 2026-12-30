from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.models.sensor import SensorReading
from app.schemas.sensor import SensorCreate, SensorResponse

router = APIRouter(
    prefix="/api/sensors",
    tags=["Sensors"]
)


# POST: Save a reading from the ESP32
@router.post("/", response_model=SensorResponse, status_code=201)
def create_reading(
    reading_data: SensorCreate,
    db: Session = Depends(get_db)
):

    reading = SensorReading(**reading_data.model_dump())

    db.add(reading)
    db.commit()
    db.refresh(reading)

    return reading


# GET: Get the newest reading
@router.get("/latest", response_model=SensorResponse)
def get_latest_reading(db: Session = Depends(get_db)):

    reading = db.query(SensorReading).order_by(
        SensorReading.id.desc()
    ).first()

    if not reading:
        raise HTTPException(
            status_code=404,
            detail="No sensor readings yet"
        )

    return reading
