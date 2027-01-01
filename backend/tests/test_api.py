from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from app.config.database import SessionLocal
from app.main import app
from app.models.board import Board

CONFIG = {
    "relay_pins": [26, 25, 33, 32], "dht_pin": 4, "pir_pin": 27,
    "touch_pin": 14, "solar_pin": 34, "relay_active_low": True,
    "relay_modes": ["none", "motion", "dark", "hot"],
    "touch_relays": [True, True, False, False],
    "motion_off_seconds": 60, "dark_volts": 1.0, "hot_celsius": 30
}


def pair(client, user, config=CONFIG):
    code = user.post("/api/boards/", json={"name": "Home"}).json()["pairing_code"]
    response = client.post("/api/board/pair", json={"code": code, "config": config})
    assert response.status_code == 200, response.text
    key = response.json()["key"]
    return TestClient(app, headers={"X-Board-Key": key}), code


# ---------- Login ----------

@pytest.mark.parametrize("path", [
    "/api/devices/", "/api/rooms/", "/api/notifications/",
    "/api/sensors/latest", "/api/sensors/history", "/api/boards/"
])
def test_login_needed(client, path):
    assert client.get(path).status_code == 401
    bad = {"Authorization": "Bearer wrong"}
    assert client.get(path, headers=bad).status_code == 401


def test_login(client, user):
    def login(name, password):
        return client.post("/api/auth/login", data={
            "username": name, "password": password
        }).status_code

    assert login("tester", "password123") == 200
    assert login("tester@example.com", "password123") == 200
    assert login("tester", "wrong-password") == 401
    assert login("nobody", "password123") == 401
    assert user.get("/api/devices/").json() == []


def test_username_cannot_be_an_email(client):
    assert client.post("/api/auth/register", json={
        "username": "a@b.com", "email": "x@example.com", "password": "password123"
    }).status_code == 422


# ---------- Pairing ----------

def test_pairing_creates_relays(client, user):
    user.post("/api/rooms/", json={"name": "Living Room"})
    board, _ = pair(client, user)
    devices = user.get("/api/devices/").json()
    assert [d["name"] for d in devices] == ["Relay 1", "Relay 2", "Relay 3", "Relay 4"]
    assert devices[0]["room_id"] is not None
    info = user.get("/api/boards/").json()[0]
    assert info["paired"] and info["online"] and info["config_applied"]


def test_code_works_once(client, user):
    _, code = pair(client, user)
    assert client.post(
        "/api/board/pair", json={"code": code, "config": CONFIG}
    ).status_code == 400


def test_wrong_and_expired_code(client, user):
    assert client.post(
        "/api/board/pair", json={"code": "WRONG", "config": CONFIG}
    ).status_code == 400

    code = user.post("/api/boards/", json={"name": "Home"}).json()["pairing_code"]
    with SessionLocal() as db:
        board = db.query(Board).one()
        board.pairing_expires -= timedelta(minutes=16)
        db.commit()
    assert client.post(
        "/api/board/pair", json={"code": code, "config": CONFIG}
    ).status_code == 400


def test_code_may_be_lowercase(client, user):
    code = user.post("/api/boards/", json={"name": "Home"}).json()["pairing_code"]
    assert client.post("/api/board/pair", json={
        "code": f" {code[:4].lower()}-{code[4:].lower()} ", "config": CONFIG
    }).status_code == 200


def test_relays_are_reused_after_delete_but_not_shared(client, user):
    pair(client, user)
    pair(client, user)
    assert len(user.get("/api/devices/").json()) == 8
    user.delete("/api/boards/1")
    pair(client, user)
    assert len(user.get("/api/devices/").json()) == 8


def test_deleted_board_is_refused(client, user):
    board, _ = pair(client, user)
    user.delete("/api/boards/1")
    assert board.get("/api/board/sync?version=1").status_code == 401


# An unpaired board has no key hash, so an empty key must not match it
def test_missing_key(client, user):
    user.post("/api/boards/", json={"name": "Home"})
    assert client.get("/api/board/sync?version=1").status_code == 401


# ---------- Pins ----------

@pytest.mark.parametrize("change", [
    {"dht_pin": 26}, {"dht_pin": 34}, {"relay_pins": [26, 25, 33, 6]},
    {"relay_pins": [26, 25, 33]}, {"pir_pin": 0}, {"solar_pin": 13},
    {"motion_off_seconds": 0}, {"relay_modes": ["none"] * 3},
    {"relay_modes": ["none", "none", "none", "moon"]}, {"dark_volts": 0},
    {"hot_celsius": 90}, {"touch_relays": [True]}
])
def test_bad_pins(client, user, change):
    pair(client, user)
    response = user.put("/api/boards/1", json={"config": {**CONFIG, **change}})
    assert response.status_code == 422


def test_pin_change_reaches_board(client, user):
    board, _ = pair(client, user)
    new = {**CONFIG, "dht_pin": 13}
    assert not user.put("/api/boards/1", json={"config": new}).json()["config_applied"]

    data = board.get("/api/board/sync?version=1").json()
    assert data["config_version"] == 2 and data["config"]["dht_pin"] == 13
    board.get("/api/board/sync?version=2")
    assert user.get("/api/boards/").json()[0]["config_applied"]


def test_rejected_config(client, user):
    board, _ = pair(client, user)
    new = {**CONFIG, "dht_pin": 13}
    user.put("/api/boards/1", json={"config": new})
    board.post("/api/board/config-rejected", json={"version": 2, "error": "no"})
    assert user.get("/api/boards/").json()[0]["config_error"] == "no"
    again = user.put("/api/boards/1", json={"config": new}).json()
    assert again["config_error"] is None and not again["config_applied"]


def test_pins_from_setup_page(client, user):
    board, _ = pair(client, user)
    response = board.put("/api/board/config", json={**CONFIG, "dht_pin": 13})
    assert response.json() == {"config_version": 2}
    info = user.get("/api/boards/").json()[0]
    assert info["config"]["dht_pin"] == 13 and info["config_applied"]


def test_pins_need_a_paired_board(user):
    user.post("/api/boards/", json={"name": "Home"})
    assert user.put("/api/boards/1", json={"config": CONFIG}).status_code == 409


def test_old_settings_still_work(client, user):
    """A board paired before relay_modes existed."""
    board, _ = pair(client, user)
    old = {k: v for k, v in CONFIG.items() if k not in (
        "relay_modes", "touch_relays", "dark_volts", "hot_celsius")}
    with SessionLocal() as db:
        db.query(Board).one().config = {**old, "motion_relay": 2}
        db.commit()
    for config in (user.get("/api/boards/").json()[0]["config"],
                   board.get("/api/board/sync?version=1").json()["config"]):
        assert config["relay_modes"] == ["none", "motion", "none", "none"]
        assert config["touch_relays"] == [True] * 4
        assert "motion_relay" not in config


# ---------- Relays ----------

def test_relays_both_ways(client, user):
    board, _ = pair(client, user)
    ids = [d["id"] for d in user.get("/api/devices/").json()]

    user.put(f"/api/devices/{ids[2]}", json={"status": True})
    assert board.get("/api/board/sync?version=1").json()["relays"] == [
        False, False, True, False
    ]
    assert board.put("/api/board/relays/1", json={"status": True}).status_code == 204
    assert user.get(f"/api/devices/{ids[0]}").json()["status"] is True

    user.delete(f"/api/devices/{ids[1]}")
    assert board.get("/api/board/sync?version=1").json()["relays"] == [
        True, None, True, False
    ]
    assert board.put("/api/board/relays/2", json={"status": True}).status_code == 404
    assert board.put("/api/board/relays/0", json={"status": True}).status_code == 404


# ---------- Sensors ----------

def test_failed_dht_read_is_saved(client, user):
    board, _ = pair(client, user)
    hot = {"temperature": 40, "humidity": 50, "motion": False, "solar_voltage": 5}
    failed = {**hot, "temperature": None, "humidity": None}
    for reading in (failed, hot, failed, hot):
        assert board.post("/api/board/sensors", json=reading).status_code == 201

    # One alert: the failed read between the two hot ones does not repeat it
    titles = [n["title"] for n in user.get("/api/notifications/").json()]
    assert titles == ["High Temperature Alert"]


def test_motion_switches_automatic_light(client, user):
    board, _ = pair(client, user)
    room = user.post("/api/rooms/", json={"name": "Living Room"}).json()["id"]
    light = user.post("/api/devices/", json={
        "name": "Lamp", "device_type": "Light", "room_id": room,
        "control_mode": "auto"
    }).json()
    assert light["control_mode"] == "auto"
    board.post("/api/board/sensors", json={"motion": True})
    assert user.get(f"/api/devices/{light['id']}").json()["status"] is True


def test_device_can_leave_its_room(user):
    room = user.post("/api/rooms/", json={"name": "Kitchen"}).json()["id"]
    user.post("/api/devices/", json={"name": "L", "device_type": "Light", "room_id": room})
    response = user.put("/api/devices/1", json={"room_id": None})
    assert response.status_code == 200 and response.json()["room_id"] is None
