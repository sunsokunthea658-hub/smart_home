from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.models.device import Device
from app.schemas.device import (
    DeviceCreate,
    DeviceUpdate,
    DeviceResponse
)

router = APIRouter(
    prefix="/api/devices",
    tags=["Devices"]
)


# GET: Get all devices
@router.get("/", response_model=list[DeviceResponse])
def get_devices(db: Session = Depends(get_db)):

    devices = db.query(Device).all()

    return devices


# GET: Get one device
@router.get("/{device_id}", response_model=DeviceResponse)
def get_device(device_id: int, db: Session = Depends(get_db)):

    device = db.query(Device).filter(
        Device.id == device_id
    ).first()

    if not device:
        raise HTTPException(
            status_code=404,
            detail="Device not found"
        )

    return device


# POST: Create device
@router.post("/", response_model=DeviceResponse, status_code=201)
def create_device(
    device_data: DeviceCreate,
    db: Session = Depends(get_db)
):

    new_device = Device(
        name=device_data.name,
        device_type=device_data.device_type,
        room=device_data.room,
        status=device_data.status
    )

    db.add(new_device)
    db.commit()
    db.refresh(new_device)

    return new_device


# PUT: Update device
@router.put("/{device_id}", response_model=DeviceResponse)
def update_device(
    device_id: int,
    device_data: DeviceUpdate,
    db: Session = Depends(get_db)
):

    device = db.query(Device).filter(
        Device.id == device_id
    ).first()

    if not device:
        raise HTTPException(
            status_code=404,
            detail="Device not found"
        )

    update_data = device_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(device, key, value)

    db.commit()
    db.refresh(device)

    return device


# DELETE: Delete device
@router.delete("/{device_id}")
def delete_device(device_id: int, db: Session = Depends(get_db)):

    device = db.query(Device).filter(
        Device.id == device_id
    ).first()

    if not device:
        raise HTTPException(
            status_code=404,
            detail="Device not found"
        )

    db.delete(device)
    db.commit()

    return {
        "message": "Device deleted successfully"
    }