from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.config.security import get_current_user
from app.models.sensor import SensorReading
from app.schemas.sensor import SensorCreate, SensorResponse
from app.services.readings import save_reading


router = APIRouter(
    prefix="/api/sensors",
    tags=["Sensors"],
    dependencies=[Depends(get_current_user)]
)


# POST: Add a reading by hand (the ESP32 uses /api/board/sensors)
@router.post("/", response_model=SensorResponse, status_code=201)
def create_reading(
    reading_data: SensorCreate,
    db: Session = Depends(get_db)
):
    return save_reading(db, reading_data)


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
