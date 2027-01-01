
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.config.security import get_current_user
from app.models.device import Device
from app.models.room import Room
from app.schemas.device import (
    DeviceCreate,
    DeviceUpdate,
    DeviceResponse
)

router = APIRouter(
    prefix="/api/devices",
    tags=["Devices"],
    dependencies=[Depends(get_current_user)]
)


# GET: Get all devices
@router.get("/", response_model=list[DeviceResponse])
def get_devices(db: Session = Depends(get_db)):
    return db.query(Device).all()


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
    # Check whether the room exists
    if device_data.room_id is not None:
        room = db.query(Room).filter(
            Room.id == device_data.room_id
        ).first()

        if not room:
            raise HTTPException(
                status_code=404,
                detail="Room not found"
            )

    new_device = Device(
        name=device_data.name,
        device_type=device_data.device_type,
        room_id=device_data.room_id,
        status=device_data.status,
        control_mode=device_data.control_mode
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

    # Validate room_id only when it is included in the request
    if "room_id" in update_data and update_data["room_id"] is not None:
        room = db.query(Room).filter(
            Room.id == update_data["room_id"]
        ).first()

        if not room:
            raise HTTPException(
                status_code=404,
                detail="Room not found"
            )

    for key, value in update_data.items():
        setattr(device, key, value)

    db.commit()
    db.refresh(device)

    return device


# DELETE: Delete device
@router.delete("/{device_id}")
def delete_device(
    device_id: int,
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

    db.delete(device)
    db.commit()

    return {
        "message": "Device deleted successfully"
    }



# PATCH: Manually control a device
@router.patch("/{device_id}/control", response_model=DeviceResponse)
def control_device(
    device_id: int,
    status: bool,
    db: Session = Depends(get_db)
):
    # Find device
    device = db.query(Device).filter(
        Device.id == device_id
    ).first()

    if not device:
        raise HTTPException(
            status_code=404,
            detail="Device not found"
        )

    # Update device status
    device.status = status

    db.commit()
    db.refresh(device)

    return device

# PATCH: Change device control mode
@router.patch("/{device_id}/mode", response_model=DeviceResponse)
def change_control_mode(
    device_id: int,
    mode: str,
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

    if mode not in ["manual", "auto"]:
        raise HTTPException(
            status_code=400,
            detail="Mode must be manual or auto"
        )

    device.control_mode = mode

    db.commit()
    db.refresh(device)

    return device