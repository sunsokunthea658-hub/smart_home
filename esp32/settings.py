# Settings of the board, kept in settings.json on its flash memory
import json
import os

FILE = "settings.json"

# Pin rules for the ESP32 WROOM. Keep them the same as
# backend/app/schemas/board.py.
# Left out: 0, 2, 5, 12, 15 (boot), 1, 3 (USB), 6 to 11 (flash memory).
OUTPUT_PINS = (4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33)
INPUT_PINS = OUTPUT_PINS + (34, 35, 36, 39)
ANALOG_PINS = (32, 33, 34, 35, 36, 39)    # the others stop working with WiFi on

# What switches a relay by itself. Keep the same as backend/app/schemas/board.py.
RELAY_MODES = ("none", "motion", "motion_dark", "dark", "bright", "hot")

DEFAULT_CONFIG = {
    "relay_pins": [26, 25, 33, 32],       # IN1, IN2, IN3, IN4
    "dht_pin": 4,
    "pir_pin": 27,
    "touch_pin": 14,
    "solar_pin": 34,
    "relay_active_low": True,
    "relay_modes": ["none", "motion", "none", "none"],
    "touch_relays": [True, True, True, True],
    "motion_off_seconds": 60,
    "dark_volts": 1.0,                    # dark below this solar voltage
    "hot_celsius": 30,
}


def new():
    return {
        "wifi_ssid": "",
        "wifi_password": "",
        "api_url": "",
        "code": "",                       # pairing code, until it is used
        "key": "",                        # given by the server when pairing
        "config": dict(DEFAULT_CONFIG),
        "config_version": 0,
        "config_changed": False,          # pins changed on the setup page
        "verified": False,                # these settings have worked once
        "setup": "first",                 # why setup must open, or ""
    }


def upgrade(config):
    """Old settings had one motion relay, and touch switched all relays."""
    if "motion_relay" in config:
        relay = config.pop("motion_relay")
        config["relay_modes"] = [
            "motion" if number == relay else "none" for number in range(1, 5)]
        for name in ("touch_relays", "dark_volts", "hot_celsius"):
            config[name] = DEFAULT_CONFIG[name]


def load():
    settings = new()
    try:
        with open(FILE) as file:
            settings.update(json.load(file))
        upgrade(settings["config"])
        if check(settings["config"]) is None:
            return settings
    except (OSError, ValueError, TypeError, AttributeError):
        pass
    return new()


def save(settings):
    # Write a second file first, so a power cut cannot damage the settings
    with open(FILE + ".new", "w") as file:
        json.dump(settings, file)
    os.rename(FILE + ".new", FILE)


def check(config):
    """Returns None if the config can be used, or a sentence with the problem."""
    try:
        relays = config["relay_pins"]
        if len(relays) != 4:
            return "There must be 4 relay pins."

        parts = [("Relay %d" % (i + 1), pin, OUTPUT_PINS)
                 for i, pin in enumerate(relays)]
        parts.append(("DHT11", config["dht_pin"], OUTPUT_PINS))
        parts.append(("Motion sensor", config["pir_pin"], INPUT_PINS))
        parts.append(("Touch sensor", config["touch_pin"], INPUT_PINS))
        parts.append(("Solar", config["solar_pin"], ANALOG_PINS))

        used = {}
        for name, pin, allowed in parts:
            if pin not in allowed:
                return "%s cannot use GPIO %s." % (name, pin)
            if pin in used:
                return "%s and %s both use GPIO %s." % (used[pin], name, pin)
            used[pin] = name

        if config["relay_active_low"] not in (True, False):
            return "The relay type is not valid."
        modes = config["relay_modes"]
        if len(modes) != 4 or any(mode not in RELAY_MODES for mode in modes):
            return "The relay control is not valid."
        touch = config["touch_relays"]
        if len(touch) != 4 or any(on not in (True, False) for on in touch):
            return "The touch relays are not valid."
        if not 0.1 <= config["dark_volts"] <= 9:
            return "The dark voltage must be 0.1 to 9."
        if not 10 <= config["hot_celsius"] <= 50:
            return "The hot temperature must be 10 to 50."
        if not 5 <= config["motion_off_seconds"] <= 3600:
            return "The motion time must be 5 to 3600 seconds."
    except (KeyError, TypeError):
        return "The pin settings are not complete."
    return None


def clean_url(text):
    """Turns "192.168.1.10" into "http://192.168.1.10:8000"."""
    url = text.strip().rstrip("/")
    if not url:
        return ""
    if "://" not in url:
        url = "http://" + url
    scheme, host = url.split("://", 1)
    if scheme == "http" and ":" not in host and "/" not in host:
        url += ":8000"
    return url
