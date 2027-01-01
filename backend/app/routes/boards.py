import hashlib
import secrets
import socket
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app.config.database import get_db
from app.config.security import get_current_user
from app.models.board import Board
from app.models.device import Device
from app.schemas.board import (
    BoardConfig,
    BoardCreate,
    BoardCreated,
    BoardResponse,
    BoardUpdate,
    ConfigRejected,
    ConfigVersion,
    PairRequest,
    PairResponse,
    PinOptions,
    RelayState,
    SyncResponse,
)
from app.schemas.sensor import SensorCreate, SensorResponse
from app.services.readings import save_reading
from app.services.relays import assign_relays

PAIRING_MINUTES = 15
PAIRING_LENGTH = 8
PAIRING_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"     # no 0/O, 1/I/L
ONLINE_SECONDS = 20
SEEN_EVERY_SECONDS = 5

# Used by the web app (needs a login)
router = APIRouter(
    prefix="/api/boards",
    tags=["Boards"],
    dependencies=[Depends(get_current_user)]
)

# Used by the ESP32 (needs the board key)
board_router = APIRouter(
    prefix="/api/board",
    tags=["ESP32"]
)


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def hash_secret(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def lan_address(request: Request) -> str | None:
    """Address of this server on the WiFi, to type on the ESP32 setup page."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        try:
            # Only picks the network card. UDP connect sends nothing.
            sock.connect(("192.0.2.1", 9))
        except OSError:
            return None
        return f"http://{sock.getsockname()[0]}:{request.url.port or 80}"


def describe(board: Board) -> dict:
    seen = board.last_seen
    return {
        "id": board.id,
        "name": board.name,
        "paired": board.key_hash is not None,
        "online": seen is not None
        and utc_now() - seen < timedelta(seconds=ONLINE_SECONDS),
        "last_seen": seen.replace(tzinfo=timezone.utc) if seen else None,
        "config": board.config,
        "config_applied": board.applied_version == board.config_version,
        "config_error": board.config_error,
    }


def find_board(board_id: int, db: Session = Depends(get_db)) -> Board:
    board = db.get(Board, board_id)
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    return board


# ---------- Web app ----------

@router.get("/", response_model=list[BoardResponse])
def get_boards(db: Session = Depends(get_db)):
    return [describe(board) for board in db.query(Board).order_by(Board.id)]


@router.get("/pins", response_model=PinOptions)
def get_pin_options():
    return PinOptions()


@router.post("/", response_model=BoardCreated, status_code=201)
def add_board(
    data: BoardCreate, request: Request, db: Session = Depends(get_db)
):
    code = "".join(
        secrets.choice(PAIRING_LETTERS) for _ in range(PAIRING_LENGTH)
    )
    board = Board(
        name=data.name,
        pairing_hash=hash_secret(code),
        pairing_expires=utc_now() + timedelta(minutes=PAIRING_MINUTES),
        device_ids=[]
    )
    db.add(board)
    db.commit()

    return {
        **describe(board),
        "pairing_code": code,
        "pairing_minutes": PAIRING_MINUTES,
        "server_address": lan_address(request)
    }


@router.put("/{board_id}", response_model=BoardResponse)
def update_board(
    data: BoardUpdate,
    board: Board = Depends(find_board),
    db: Session = Depends(get_db)
):
    if data.name is not None:
        board.name = data.name

    if data.config is not None:
        if board.key_hash is None:
            raise HTTPException(
                status_code=409,
                detail="Connect the board before you change its pins"
            )
        config = data.config.model_dump()
        # A rejected config can be sent again without a change
        if config != board.config or board.config_error:
            board.config = config
            board.config_version += 1
            board.config_error = None

    db.commit()
    return describe(board)


# The relay devices stay, so the next board can use them
@router.delete("/{board_id}")
def delete_board(
    board: Board = Depends(find_board), db: Session = Depends(get_db)
):
    db.delete(board)
    db.commit()
    return {"message": "Board deleted successfully"}


# ---------- ESP32 ----------

def get_current_board(
    x_board_key: str = Header(default=""), db: Session = Depends(get_db)
) -> Board:
    board = db.query(Board).filter(
        Board.key_hash == hash_secret(x_board_key)
    ).first()

    if not board:
        raise HTTPException(status_code=401, detail="Unknown board key")

    now = utc_now()
    if (
        board.last_seen is None
        or now - board.last_seen > timedelta(seconds=SEEN_EVERY_SECONDS)
    ):
        board.last_seen = now
        db.commit()

    return board


@board_router.post("/pair", response_model=PairResponse)
def pair_board(data: PairRequest, db: Session = Depends(get_db)):
    code = data.code.strip().replace("-", "").upper()

    # The row lock stops two boards from using one code at the same time
    board = db.query(Board).filter(
        Board.pairing_hash == hash_secret(code)
    ).with_for_update().first()

    if not board or board.pairing_expires < utc_now():
        raise HTTPException(
            status_code=400, detail="Pairing code is wrong or expired"
        )

    key = secrets.token_urlsafe(32)
    board.device_ids = [relay.id for relay in assign_relays(db)]
    board.pairing_hash = None
    board.pairing_expires = None
    board.key_hash = hash_secret(key)
    board.config = data.config.model_dump()
    board.config_version = board.applied_version = 1
    board.last_seen = utc_now()
    db.commit()

    return {"key": key, "config_version": 1}


@board_router.get("/sync", response_model=SyncResponse)
def sync(
    version: int,
    board: Board = Depends(get_current_board),
    db: Session = Depends(get_db)
):
    if board.applied_version != version:
        board.applied_version = version
        db.commit()

    states = {
        device.id: bool(device.status) for device in
        db.query(Device).filter(Device.id.in_(board.device_ids))
    }
    return {
        "relays": [states.get(device_id) for device_id in board.device_ids],
        "config_version": board.config_version,
        "config": board.config
    }


# Pins were changed on the setup page of the board
@board_router.put("/config", response_model=ConfigVersion)
def config_from_board(
    config: BoardConfig,
    board: Board = Depends(get_current_board),
    db: Session = Depends(get_db)
):
    board.config = config.model_dump()
    board.config_version += 1
    board.applied_version = board.config_version
    board.config_error = None
    db.commit()
    return {"config_version": board.config_version}


@board_router.post("/config-rejected", status_code=204)
def config_rejected(
    data: ConfigRejected,
    board: Board = Depends(get_current_board),
    db: Session = Depends(get_db)
):
    if data.version == board.config_version:
        board.config_error = data.error
        db.commit()


@board_router.put("/relays/{number}", status_code=204)
def set_relay(
    number: int,
    data: RelayState,
    board: Board = Depends(get_current_board),
    db: Session = Depends(get_db)
):
    device = None
    if 1 <= number <= len(board.device_ids):
        device = db.get(Device, board.device_ids[number - 1])
    if not device:
        raise HTTPException(status_code=404, detail="Relay not found")

    device.status = data.status
    db.commit()


@board_router.post("/sensors", response_model=SensorResponse, status_code=201)
def board_reading(
    reading: SensorCreate,
    board: Board = Depends(get_current_board),
    db: Session = Depends(get_db)
):
    return save_reading(db, reading)
