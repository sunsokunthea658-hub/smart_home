"""Checks the parts of the ESP32 code that also run on a computer."""
import json
import sys
from pathlib import Path
from types import SimpleNamespace
from typing import get_args

import pytest

from app.schemas import board as server_rules

FIRMWARE = Path(__file__).resolve().parents[2] / "esp32"

# These modules exist only on the ESP32
for name in ("machine", "network", "dht", "requests"):
    sys.modules[name] = SimpleNamespace(ADC=None, Pin=None, WDT=None)
sys.path.insert(0, str(FIRMWARE))

import main as firmware  # noqa: E402
import portal  # noqa: E402
import settings as store  # noqa: E402

FORM = (
    "wifi_ssid=Caf%C3%A9+1&wifi_password=p%2Bss%26word&api_url=192.168.1.5"
    "&code=abcd-efgh&relay1=26&relay2=25&relay3=33&relay4=32&dht_pin=4"
    "&pir_pin=27&touch_pin=14&solar_pin=34&relay_active_low=1"
)


def test_pin_rules_match_the_server():
    assert list(store.OUTPUT_PINS) == server_rules.OUTPUT_PINS
    assert list(store.INPUT_PINS) == server_rules.INPUT_PINS
    assert list(store.ANALOG_PINS) == server_rules.ANALOG_PINS
    assert store.RELAY_MODES == get_args(server_rules.RelayMode)
    server_rules.BoardConfig(**store.DEFAULT_CONFIG)
    assert store.check(store.DEFAULT_CONFIG) is None


@pytest.mark.parametrize("change", [
    {"dht_pin": 26}, {"dht_pin": 34}, {"solar_pin": 13}, {"pir_pin": 0},
    {"relay_pins": [26, 25, 33]}, {"relay_modes": ["moon"] * 4}, {"dark_volts": 0}, {"hot_celsius": None}, {"touch_pin": None}
])
def test_bad_pins(change):
    assert store.check({**store.DEFAULT_CONFIG, **change})


def test_settings_file(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    assert store.load()["setup"] == "first"
    settings = store.new()
    settings.update(wifi_ssid="Home", setup="")
    store.save(settings)
    assert store.load() == settings

    for damaged in ("", "{", "[]", json.dumps({"config": {"dht_pin": 6}})):
        Path(store.FILE).write_text(damaged)
        assert store.load()["setup"] == "first"


def test_form():
    new, error = portal.read_form(portal.parse_form(FORM), store.new())
    assert error is None
    assert new["wifi_ssid"] == "Café 1" and new["wifi_password"] == "p+ss&word"
    assert new["api_url"] == "http://192.168.1.5:8000"
    assert new["code"] == "ABCDEFGH" and not new["config_changed"]


@pytest.mark.parametrize("old, new", [
    ("192.168.1.5", "127.0.0.1"), ("192.168.1.5", "localhost%3A8000"),
    ("code=abcd-efgh", "code="), ("dht_pin=4", "dht_pin=26"),
    ("dht_pin=4", "dht_pin=x"), ("p%2Bss%26word", "short")
])
def test_form_errors(old, new):
    assert portal.read_form(portal.parse_form(FORM.replace(old, new)), store.new())[1]


def test_empty_password_keeps_the_saved_one():
    saved = {**store.new(), "wifi_ssid": "Café 1", "wifi_password": "old-password"}
    form = portal.parse_form(FORM.replace("p%2Bss%26word", ""))
    assert portal.read_form(form, saved)[0]["wifi_password"] == "old-password"
    other = {**saved, "wifi_ssid": "Other"}
    assert portal.read_form(form, other)[0]["wifi_password"] == ""


def test_page_hides_the_password_and_escapes_names():
    settings = {**store.new(), "wifi_password": "secret-password"}
    html = "".join(portal.page(settings, ['<b>"x"'], "<script>"))
    assert "secret-password" not in html
    assert "<script>" not in html and "<b>" not in html


def test_dns_reply():
    query = b"\x12\x34\x01\x00\x00\x01\x00\x00\x00\x00\x00\x00\x03abc\x02de\x00"
    reply = portal.dns_reply(query + b"\x00\x01\x00\x01")
    assert reply[:2] == b"\x12\x34" and reply[-4:] == bytes([192, 168, 4, 1])
    assert portal.dns_reply(query + b"\x00\x1c\x00\x01")[6:8] == b"\x00\x00"
    assert portal.dns_reply(b"\x00") is None


def test_request_is_complete():
    head = b"POST /save HTTP/1.1\r\nContent-Length: 4\r\n\r\n"
    assert portal.parse_request(head[:-2]) is None
    assert portal.parse_request(head + b"abc") is None
    assert portal.parse_request(head + b"abcd") == ("POST", "/save", b"abcd")


def test_old_settings_file_keeps_the_pairing(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    old = store.new()
    old.update(key="my-key", setup="", verified=True)
    old["config"] = {
        "relay_pins": [32, 33, 25, 17], "dht_pin": 4, "pir_pin": 27,
        "touch_pin": 14, "solar_pin": 34, "relay_active_low": False,
        "motion_relay": 2, "motion_off_seconds": 60
    }
    Path(store.FILE).write_text(json.dumps(old))
    new = store.load()
    assert new["key"] == "my-key" and new["setup"] == ""
    assert new["config"]["relay_pins"] == [32, 33, 25, 17]
    assert new["config"]["relay_modes"] == ["none", "motion", "none", "none"]
    server_rules.BoardConfig(**new["config"])


# ---------- Sensors and relays ----------

class Board:
    """The real firmware with a fake clock, pins and sensors."""

    def __init__(self, monkeypatch, modes, touch=(True,) * 4):
        self.now = 0
        self.volts, self.celsius, self.motion = 5.0, 25, 0
        outer = self

        class Pin:
            OUT = IN = PULL_UP = IRQ_RISING = 0

            def __init__(self, number, *args, value=1):
                self.number, self.level = number, value

            def value(self, level=None):
                if level is not None:
                    self.level = level
                return outer.motion if self.number == 27 else self.level

            def irq(self, **kwargs):
                pass

        class ADC:
            ATTN_11DB = 0

            def __init__(self, *args, **kwargs):
                pass

            def read_u16(self):
                return 0 if outer.volts == 0 else 1000

            def read_uv(self):
                if outer.volts == 0:
                    return 142000
                return outer.volts / firmware.SOLAR_RATIO * 1000000

        class DHT11:
            def __init__(self, pin):
                pass

            def measure(self):
                if outer.celsius is None:
                    raise OSError("no answer")

            def temperature(self):
                return outer.celsius

            def humidity(self):
                return 50

        wlan = SimpleNamespace(active=lambda on: None)
        monkeypatch.setattr(firmware, "Pin", Pin)
        monkeypatch.setattr(firmware, "ADC", ADC)
        monkeypatch.setattr(firmware, "dht", SimpleNamespace(DHT11=DHT11))
        monkeypatch.setattr(firmware, "network", SimpleNamespace(
            WLAN=lambda kind: wlan, STA_IF=0))
        monkeypatch.setattr(firmware, "USE_WATCHDOG", False)
        monkeypatch.setattr(firmware, "time", SimpleNamespace(
            ticks_ms=lambda: outer.now,
            ticks_add=lambda a, b: a + b, ticks_diff=lambda a, b: a - b))
        settings = store.new()
        settings["config"] = {
            **store.DEFAULT_CONFIG, "relay_modes": modes,
            "touch_relays": list(touch)
        }
        self.home = firmware.SmartHome(settings)

    def run(self, seconds):
        for _ in range(seconds * 2):
            self.now += 500
            self.home.handle_touch()
            self.home.handle_motion()
            self.home.sense()
            self.home.handle_rules()
        return self.home.relays.on


def test_dark_and_bright(monkeypatch):
    board = Board(monkeypatch, ["dark", "bright", "none", "none"])
    assert board.run(5) == [False, True, False, False]
    board.volts = 0.3
    assert board.run(5) == [False, True, False, False]      # only a shadow so far
    assert board.run(15) == [True, False, False, False]
    board.volts = 1.1                                       # a little above the limit
    assert board.run(30) == [True, False, False, False]
    board.volts = 3
    assert board.run(20) == [False, True, False, False]


def test_short_shadow_does_nothing(monkeypatch):
    board = Board(monkeypatch, ["dark"] + ["none"] * 3)
    board.run(5)
    for _ in range(5):
        board.volts = 0.3
        board.run(6)
        board.volts = 5
        assert board.run(6)[0] is False


def test_hot(monkeypatch):
    board = Board(monkeypatch, ["hot"] + ["none"] * 3)
    assert board.run(5)[0] is False
    board.celsius = 30
    assert board.run(5)[0] is True
    for value in (29, None):        # not cool enough, then a failed read
        board.celsius = value
        assert board.run(5)[0] is True
    board.celsius = 28
    assert board.run(5)[0] is False


def test_motion_on_two_relays(monkeypatch):
    board = Board(monkeypatch, ["motion", "none", "motion", "none"])
    board.motion = 1
    assert board.run(20) == [False] * 4                     # PIR is warming up
    assert board.run(15) == [True, False, True, False]
    board.motion = 0
    assert board.run(50) == [True, False, True, False]
    assert board.run(15) == [False] * 4


def test_motion_only_when_dark(monkeypatch):
    board = Board(monkeypatch, ["motion_dark"] + ["none"] * 3)
    board.motion = 1
    assert board.run(40)[0] is False
    board.volts = 0.3
    assert board.run(20)[0] is True
    board.volts = 5                 # the lamp shines on the panel
    assert board.run(30)[0] is True
    board.motion = 0
    assert board.run(65)[0] is False


def test_app_can_switch_in_between(monkeypatch):
    board = Board(monkeypatch, ["dark"] + ["none"] * 3)
    board.volts = 0.3
    assert board.run(5)[0] is True
    board.home.relays.unsent[0] = False
    board.home.relays.set_from_api(0, False)
    board.home.owned[0] = False
    assert board.run(60)[0] is False


def test_relay_turned_on_by_hand_stays_on(monkeypatch):
    board = Board(monkeypatch, ["dark"] + ["none"] * 3)
    board.run(5)
    board.home.relays.set_from_api(0, True)
    board.volts = 0.3
    board.run(20)
    board.volts = 5
    assert board.run(20)[0] is True


def test_restart_at_night_still_turns_off_in_the_morning(monkeypatch):
    board = Board(monkeypatch, ["dark"] + ["none"] * 3)
    board.volts = 0.3
    board.home.relays.set_from_api(0, True)     # the server remembers "on"
    assert board.run(5)[0] is True
    board.volts = 5
    assert board.run(20)[0] is False


def test_touch_only_switches_its_relays(monkeypatch):
    board = Board(monkeypatch, ["none"] * 4, touch=(True, False, False, True))
    board.home.touched = True
    assert board.run(1) == [True, False, False, True]
    board.home.touched = True
    assert board.run(1) == [False] * 4


def test_no_solar_signal_is_zero(monkeypatch):
    board = Board(monkeypatch, ["none"] * 4)
    board.volts = 0
    board.run(5)
    assert board.home.reading()["solar_voltage"] == 0
