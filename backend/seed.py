"""Create the four relay devices if they are missing, and print their IDs.

Run from the backend folder:  python seed.py
"""
from app.config.database import Base, SessionLocal, engine
from app.models.device import Device

RELAY_COUNT = 4


def main():
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        query = db.query(Device).filter(
            Device.device_type == "Relay"
        ).order_by(Device.id)

        for number in range(query.count() + 1, RELAY_COUNT + 1):
            db.add(Device(
                name=f"Relay {number}",
                device_type="Relay",
                room="Living Room",
                status=False
            ))
            db.flush()

        db.commit()
        relays = query.limit(RELAY_COUNT).all()

        for number, relay in enumerate(relays, start=1):
            print(f"IN{number}: id={relay.id}  {relay.name} ({relay.room})")

        print("\nPut this line in esp32/config.py:")
        print(f"DEVICE_IDS = {[relay.id for relay in relays]}")


if __name__ == "__main__":
    main()
