# SmartHome firmware for ESP32 WROOM (MicroPython)
import time

import dht
import machine
import network
from machine import ADC, Pin, WDT

try:
    import requests
except ImportError:
    import urequests as requests

import portal
import settings as store

BOOT_PIN = 0                    # the BOOT button on the board
BOOT_HOLD_MS = 5000             # hold it this long to open setup
TOUCH_DEBOUNCE_MS = 300
WIFI_RETRY_MS = 15000
FIRST_TRY_MS = 45000            # new settings must work within this time
WATCHDOG_MS = 30000
USE_WATCHDOG = True             # restart the board if the program hangs

POLL_MS = 2000
SENSOR_MS = 30000
HTTP_TIMEOUT_SECONDS = 5
PIR_WARMUP_MS = 30000           # the PIR gives false signals after power-on

# The solar panel also works as a light sensor. The light must stay changed
# for a while, so a cloud or a passing car does not switch a relay.
SENSE_MS = 2000
LIGHT_HOLD_MS = 10000
BRIGHT_EXTRA_VOLTS = 0.2        # bright again only this much above "dark"
COOLER_DEGREES = 2              # not hot any more this much below "hot"

# Solar divider: 20k from panel +, 10k to GND. The 1k only protects the pin.
# (20 + 10) / 10 = 3. The panel must stay below about 9 V with no load.
SOLAR_RATIO = 3.0


class Relays:
    """The four relays, and which changes still have to be sent to the API."""

    def __init__(self, pins, active_low):
        self.active_low = active_low
        off = self._level(False)
        # Setting the value here keeps the relays off while starting
        self.pins = [Pin(n, Pin.OUT, value=off) for n in pins]
        self.on = [False] * len(self.pins)
        self.unsent = [False] * len(self.pins)

    def _level(self, on):
        return int(on != self.active_low)

    def _write(self, index, on):
        self.on[index] = on
        self.pins[index].value(self._level(on))

    def set_local(self, index, on):
        """Change made on the board (touch or a sensor)."""
        if self.on[index] != on:
            self._write(index, on)
            self.unsent[index] = True

    def set_from_api(self, index, on):
        """Change made in the app. Returns True if the relay changed."""
        if self.unsent[index] or self.on[index] == on:
            return False
        self._write(index, on)
        return True


class SmartHome:
    def __init__(self, settings):
        self.settings = settings
        config = settings["config"]
        self.relays = Relays(config["relay_pins"], config["relay_active_low"])
        self.modes = config["relay_modes"]
        self.touch_relays = [
            index for index, on in enumerate(config["touch_relays"]) if on]
        self.motion_off_ms = config["motion_off_seconds"] * 1000
        self.dark_volts = config["dark_volts"]
        self.hot_celsius = config["hot_celsius"]

        self.dht = dht.DHT11(Pin(config["dht_pin"]))
        self.solar = ADC(Pin(config["solar_pin"]), atten=ADC.ATTN_11DB)
        self.pir = Pin(config["pir_pin"], Pin.IN)
        self.touch = Pin(config["touch_pin"], Pin.IN)
        self.boot = Pin(BOOT_PIN, Pin.IN, Pin.PULL_UP)
        self.boot_since = None
        self.rejected_version = None
        self.problem = "The server did not answer."

        now = time.ticks_ms()
        self.started = now
        self.pir_ready = False
        self.last_motion = now
        self.motion_active = False      # until there is no motion for a while
        self.motion_seen = False        # since the last sensor report

        # Last values. None means not known yet, or the read failed.
        self.temperature = self.humidity = self.volts = None
        self.dark = self.hot = None
        self.light_changed = None       # when the light began to differ
        self.last_sense = time.ticks_add(now, -SENSE_MS)

        # For each relay: what its sensor wants, and whether the sensor
        # switched it on (then the sensor may also switch it off)
        self.wanted = [None] * len(self.relays.on)
        self.owned = [False] * len(self.relays.on)

        self.touched = False
        self.last_touch = time.ticks_add(now, -TOUCH_DEBOUNCE_MS)
        # An interrupt catches a short touch even during a web request
        self.touch.irq(trigger=Pin.IRQ_RISING, handler=self._on_touch)

        self.wlan = network.WLAN(network.STA_IF)
        self.wlan.active(True)
        self.wifi_tried = time.ticks_add(now, -WIFI_RETRY_MS)
        self.wifi_up = False

        self.last_poll = time.ticks_add(now, -POLL_MS)
        self.last_report = now
        self.wdt = WDT(timeout=WATCHDOG_MS) if USE_WATCHDOG else None

    # ---------- Inputs ----------

    def _on_touch(self, pin):
        now = time.ticks_ms()
        if time.ticks_diff(now, self.last_touch) >= TOUCH_DEBOUNCE_MS:
            self.last_touch = now
            self.touched = True

    def handle_touch(self):
        if not self.touched:
            return
        self.touched = False
        turn_on = not any(self.relays.on[index] for index in self.touch_relays)
        for index in self.touch_relays:
            self.owned[index] = False
            self.relays.set_local(index, turn_on)
        print("Touch: relays", "ON" if turn_on else "OFF")

    def handle_motion(self):
        now = time.ticks_ms()
        if not self.pir_ready:
            if time.ticks_diff(now, self.started) < PIR_WARMUP_MS:
                return
            self.pir_ready = True

        if self.pir.value():
            self.motion_active = True
            self.last_motion = now
            self.motion_seen = True

        elif time.ticks_diff(now, self.last_motion) >= self.motion_off_ms:
            self.motion_active = False

    def sense(self):
        """Reads the solar panel and the DHT11 every few seconds."""
        now = time.ticks_ms()
        if time.ticks_diff(now, self.last_sense) < SENSE_MS:
            return
        self.last_sense = now

        total = 0
        for _ in range(16):
            total += self.solar.read_uv()
        self.volts = total / 16 / 1000000 * SOLAR_RATIO
        if self.solar.read_u16() == 0:
            self.volts = 0      # read_uv never goes below 0.14 V, even at zero
        self.update_light(now)

        try:
            self.dht.measure()
            self.temperature = self.dht.temperature()
            self.humidity = self.dht.humidity()
        except Exception as error:
            print("DHT11 read failed:", error)
            self.temperature = self.humidity = None
            return          # keep the last known "hot"
        if self.temperature >= self.hot_celsius:
            self.hot = True
        elif self.hot is None or self.temperature <= self.hot_celsius - COOLER_DEGREES:
            self.hot = False

    def update_light(self, now):
        limit = self.dark_volts + (BRIGHT_EXTRA_VOLTS if self.dark else 0)
        dark = self.volts < limit
        if self.dark is None:
            self.dark = dark
        elif dark == self.dark:
            self.light_changed = None
        elif self.light_changed is None:
            self.light_changed = now
        elif time.ticks_diff(now, self.light_changed) >= LIGHT_HOLD_MS:
            self.dark = dark
            self.light_changed = None
            print("Light:", "dark" if dark else "bright")

    def wants_on(self, index):
        """What the sensor of this relay wants. None means no opinion."""
        mode = self.modes[index]
        if mode == "motion":
            return self.motion_active if self.pir_ready else None
        if mode == "motion_dark":
            if not self.pir_ready or self.dark is None:
                return None
            # Once on, stay on until the motion ends. The lamp itself may
            # make the room bright.
            return self.motion_active and (self.dark or bool(self.wanted[index]))
        if mode == "dark":
            return self.dark
        if mode == "bright":
            return None if self.dark is None else not self.dark
        if mode == "hot":
            return self.hot
        return None

    def handle_rules(self):
        """Switches a relay only when its sensor changes, so the app and the
        touch sensor can still switch it in between."""
        for index in range(len(self.modes)):
            want = self.wants_on(index)
            before = self.wanted[index]
            if want is None or want == before:
                continue
            self.wanted[index] = want
            if want:
                # After a restart the server may have switched it on already
                if not self.relays.on[index] or before is None:
                    self.owned[index] = True
                    self.relays.set_local(index, True)
                    print("Sensor", self.modes[index], "- relay", index + 1, "ON")
            elif self.owned[index]:
                self.owned[index] = False
                self.relays.set_local(index, False)
                print("Sensor", self.modes[index], "- relay", index + 1, "OFF")

    def handle_boot_button(self):
        now = time.ticks_ms()
        if self.boot.value():
            self.boot_since = None
        elif self.boot_since is None:
            self.boot_since = now
        elif time.ticks_diff(now, self.boot_since) >= BOOT_HOLD_MS:
            self.open_setup("Setup was opened with the BOOT button.")

    def reading(self):
        return {
            "temperature": self.temperature,
            "humidity": self.humidity,
            "motion": self.motion_seen,
            "solar_voltage": round(self.volts, 2),
        }

    # ---------- Setup ----------

    def restart(self):
        store.save(self.settings)
        machine.reset()

    def open_setup(self, reason):
        # After a restart no pin is in use and the watchdog is off
        print("Opening setup:", reason)
        self.settings["setup"] = reason
        self.restart()

    def check_first_try(self):
        """New settings that do not work bring the setup page back."""
        if self.settings["verified"]:
            return
        if time.ticks_diff(time.ticks_ms(), self.started) < FIRST_TRY_MS:
            return
        if not self.wifi_up:
            self.open_setup(
                "Could not connect to the WiFi \"%s\". Check the name and the "
                "password, and that it is a 2.4 GHz network."
                % self.settings["wifi_ssid"]
            )
        else:
            self.open_setup("%s Address: %s" % (
                self.problem, self.settings["api_url"]))

    # ---------- Network ----------

    def feed(self):
        if self.wdt:
            self.wdt.feed()

    def check_wifi(self):
        if self.wlan.isconnected():
            if not self.wifi_up:
                self.wifi_up = True
                print("WiFi connected:", self.wlan.ifconfig()[0])
            return True

        self.wifi_up = False
        now = time.ticks_ms()
        if time.ticks_diff(now, self.wifi_tried) >= WIFI_RETRY_MS:
            self.wifi_tried = now
            print("Connecting to WiFi:", self.settings["wifi_ssid"])
            try:
                self.wlan.disconnect()
            except OSError:
                pass
            try:
                self.wlan.connect(
                    self.settings["wifi_ssid"], self.settings["wifi_password"]
                )
            except OSError as error:
                print("WiFi error:", error)
        return False

    def request(self, method, path, body=None):
        """Returns (status, data). Raises OSError if the API is unreachable."""
        self.feed()
        response = requests.request(
            method, self.settings["api_url"] + path, json=body,
            headers={"X-Board-Key": self.settings["key"]},
            timeout=HTTP_TIMEOUT_SECONDS
        )
        try:
            status = response.status_code
            data = None
            if status != 204:
                try:
                    data = response.json()
                except ValueError:
                    pass        # not from our server
        finally:
            response.close()
            self.feed()
        return status, data

    def pair(self):
        """Trades the pairing code for the key of this board."""
        status, data = self.request("POST", "/api/board/pair", {
            "code": self.settings["code"], "config": self.settings["config"]
        })
        if status == 200 and data:
            self.settings["key"] = data["key"]
            self.settings["code"] = ""
            self.settings["config_version"] = data["config_version"]
            self.settings["config_changed"] = False
            self.settings["verified"] = True
            store.save(self.settings)
            print("Paired with", self.settings["api_url"])
        elif status == 400 and data:
            self.open_setup("Pairing code is wrong or expired. "
                            "Delete the board in the web app and add it again.")
        else:
            self.problem = "The server answered with HTTP %d." % status
            print("Not paired, HTTP", status)

    def send_config(self):
        """Tells the server about pins changed on the setup page."""
        status, data = self.request(
            "PUT", "/api/board/config", self.settings["config"])
        if status == 200 and data:
            self.settings["config_version"] = data["config_version"]
            self.settings["config_changed"] = False
            store.save(self.settings)
        else:
            self.server_problem(status)

    def server_problem(self, status):
        print("The server answered with HTTP", status)
        self.problem = "The server answered with HTTP %d." % status
        if status == 401:
            print("This board was deleted in the web app. Hold BOOT for "
                  "5 seconds to set it up again.")
            if not self.settings["verified"]:
                self.open_setup("This board was deleted in the web app. "
                                "Add it again and enter the new pairing code.")

    def send_changes(self):
        for index, on in enumerate(self.relays.on):
            if not self.relays.unsent[index]:
                continue
            status, _ = self.request(
                "PUT", "/api/board/relays/%d" % (index + 1), {"status": on}
            )
            # 404: the device was deleted in the app, so nobody needs it.
            # A touch during the request may have changed the relay again.
            if status in (204, 404):
                self.relays.unsent[index] = self.relays.on[index] != on
            else:
                print("Relay", index + 1, "not sent, HTTP", status)

    def sync(self):
        """Gets the relay states and new pin settings."""
        status, data = self.request(
            "GET",
            "/api/board/sync?version=%d" % self.settings["config_version"]
        )
        if status != 200 or not data:
            self.server_problem(status)
            return

        if not self.settings["verified"]:
            self.settings["verified"] = True
            store.save(self.settings)

        for index, on in enumerate(data["relays"]):
            if on is None:
                continue
            if self.relays.set_from_api(index, on):
                print("App: relay", index + 1, "ON" if on else "OFF")
                self.owned[index] = False

        version = data["config_version"]
        if version not in (self.settings["config_version"], self.rejected_version):
            self.apply_config(version, data["config"])

    def apply_config(self, version, config):
        error = store.check(config)
        if error:
            print("New pins refused:", error)
            self.request("POST", "/api/board/config-rejected",
                         {"version": version, "error": error})
            self.rejected_version = version
            return
        print("New pins saved. Restarting.")
        self.settings["config"] = config
        self.settings["config_version"] = version
        self.restart()

    def report_sensors(self):
        reading = self.reading()
        status, _ = self.request("POST", "/api/board/sensors", reading)
        if status == 201:
            self.motion_seen = False
            print("Sensors sent:", reading)
        else:
            print("Sensors not saved, HTTP", status)

    def talk_to_server(self):
        if self.settings["code"]:
            self.pair()
        elif self.settings["config_changed"]:
            self.send_config()
        else:
            self.send_changes()
            self.sync()

    # ---------- Main loop ----------

    def step(self):
        self.feed()
        self.handle_touch()
        self.handle_motion()
        self.sense()
        self.handle_rules()
        self.handle_boot_button()

        connected = self.check_wifi()
        self.check_first_try()
        if not connected:
            return

        now = time.ticks_ms()
        try:
            if time.ticks_diff(now, self.last_poll) >= POLL_MS:
                self.last_poll = now
                self.talk_to_server()
            elif time.ticks_diff(now, self.last_report) >= SENSOR_MS:
                self.last_report = now
                self.report_sensors()
        except (OSError, ValueError) as error:
            # Relays keep their state; the next poll tries again
            self.problem = "Could not reach the server."
            print("API error:", error)

    def run(self):
        while True:
            self.step()
            time.sleep_ms(50)


def main():
    settings = store.load()
    try:
        if settings["setup"]:
            portal.run(settings)
        else:
            SmartHome(settings).run()
    except Exception as error:
        # Ctrl+C is not caught here, so the REPL still works
        print("Error:", error)
        time.sleep(5)
        machine.reset()


if __name__ == "__main__":
    main()
