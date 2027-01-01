from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints, field_validator, model_validator

# Pin rules for the ESP32 WROOM. Keep them the same as esp32/settings.py.
# Left out: 0, 2, 5, 12, 15 (boot), 1, 3 (USB), 6 to 11 (flash memory).
OUTPUT_PINS = [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33]
INPUT_PINS = OUTPUT_PINS + [34, 35, 36, 39]
ANALOG_PINS = [32, 33, 34, 35, 36, 39]      # the others stop working with WiFi on

# What switches a relay by itself. Keep the same as esp32/settings.py.
RelayMode = Literal["none", "motion", "motion_dark", "dark", "bright", "hot"]

BoardName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]


def check_pin(value, allowed):
    if value not in allowed:
        raise ValueError(f"GPIO {value} cannot be used here. Use one of {allowed}")
    return value


class BoardConfig(BaseModel):
    relay_pins: list[int] = Field(min_length=4, max_length=4)
    dht_pin: int
    pir_pin: int
    touch_pin: int
    solar_pin: int
    relay_active_low: bool
    relay_modes: list[RelayMode] = Field(min_length=4, max_length=4)
    touch_relays: list[bool] = Field(min_length=4, max_length=4)
    motion_off_seconds: int = Field(ge=5, le=3600)
    dark_volts: float = Field(ge=0.1, le=9)     # darker below this solar voltage
    hot_celsius: int = Field(ge=10, le=50)

    @model_validator(mode="before")
    @classmethod
    def from_old_version(cls, data):
        """Old settings had one motion relay, and touch switched all relays."""
        if isinstance(data, dict) and "motion_relay" in data:
            data = dict(data)
            relay = data.pop("motion_relay")
            data.setdefault("relay_modes", [
                "motion" if number == relay else "none" for number in range(1, 5)
            ])
            data.setdefault("touch_relays", [True] * 4)
            data.setdefault("dark_volts", 1.0)
            data.setdefault("hot_celsius", 30)
        return data

    @field_validator("relay_pins")
    @classmethod
    def relay_pins_allowed(cls, value):
        return [check_pin(pin, OUTPUT_PINS) for pin in value]

    @field_validator("dht_pin")
    @classmethod
    def dht_pin_allowed(cls, value):
        return check_pin(value, OUTPUT_PINS)

    @field_validator("pir_pin", "touch_pin")
    @classmethod
    def input_pin_allowed(cls, value):
        return check_pin(value, INPUT_PINS)

    @field_validator("solar_pin")
    @classmethod
    def solar_pin_allowed(cls, value):
        return check_pin(value, ANALOG_PINS)

    @model_validator(mode="after")
    def pins_used_once(self):
        pins = self.relay_pins + [
            self.dht_pin, self.pir_pin, self.touch_pin, self.solar_pin
        ]
        for pin in pins:
            if pins.count(pin) > 1:
                raise ValueError(f"GPIO {pin} is used more than once")
        return self


# ---------- Web app ----------

class BoardCreate(BaseModel):
    name: BoardName


class BoardUpdate(BaseModel):
    name: BoardName | None = None
    config: BoardConfig | None = None


class BoardResponse(BaseModel):
    id: int
    name: str
    paired: bool
    online: bool
    last_seen: datetime | None
    config: BoardConfig | None
    config_applied: bool
    config_error: str | None


class BoardCreated(BoardResponse):
    pairing_code: str
    pairing_minutes: int
    server_address: str | None


class PinOptions(BaseModel):
    output: list[int] = OUTPUT_PINS
    input: list[int] = INPUT_PINS
    analog: list[int] = ANALOG_PINS


# ---------- ESP32 ----------

class PairRequest(BaseModel):
    code: str = Field(max_length=20)
    config: BoardConfig


class PairResponse(BaseModel):
    key: str
    config_version: int


class SyncResponse(BaseModel):
    relays: list[bool | None]       # None: that device was deleted
    config_version: int
    config: BoardConfig


class ConfigVersion(BaseModel):
    config_version: int


class ConfigRejected(BaseModel):
    version: int
    error: str = Field(max_length=255)


class RelayState(BaseModel):
    status: bool
