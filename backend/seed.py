"""Create the Living Room and the four relay devices if they are missing.

Optional: the relays are also created when an ESP32 connects.
Run from the backend folder:  python seed.py
"""
import app.main  # noqa: F401  (creates the tables)
from app.config.database import SessionLocal
from app.models.device import Device
from app.models.room import Room
from app.services.relays import RELAY_COUNT, assign_relays


def main():
    with SessionLocal() as db:
        if not db.query(Room).filter(Room.name == "Living Room").first():
            db.add(Room(name="Living Room", icon="bi-tv"))
            db.flush()

        relays = db.query(Device).filter(Device.device_type == "Relay")
        if relays.count() < RELAY_COUNT:
            assign_relays(db)

        db.commit()

        for relay in relays.order_by(Device.id):
            room = relay.room.name if relay.room else "no room"
            print(f"id={relay.id}  {relay.name} ({room})")


if __name__ == "__main__":
    main()
