from sqlalchemy.orm import Session

from app.models.board import Board
from app.models.device import Device
from app.models.room import Room

RELAY_COUNT = 4


def assign_relays(db: Session) -> list[Device]:
    """Four relay devices that no board uses yet. Missing ones are created."""
    used = {
        device_id for board in db.query(Board).all()
        for device_id in board.device_ids or []
    }
    free = [
        device for device in db.query(Device).filter(
            Device.device_type == "Relay"
        ).order_by(Device.id)
        if device.id not in used
    ]
    relays = free[:RELAY_COUNT]

    room = db.query(Room).filter(Room.name == "Living Room").first()

    while len(relays) < RELAY_COUNT:
        relay = Device(
            name=f"Relay {len(relays) + 1}",
            device_type="Relay",
            room_id=room.id if room else None,
            status=False
        )
        db.add(relay)
        relays.append(relay)

    db.flush()      # gives the new devices their ids
    return relays
