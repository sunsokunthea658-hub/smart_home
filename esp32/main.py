# SmartHome firmware for ESP32 WROOM (MicroPython)
import time

import dht
import network
from machine import ADC, Pin, WDT

try:
    import requests
except ImportError:
    import urequests as requests

import config

TOUCH_DEBOUNCE_MS = 300
WIFI_RETRY_MS = 15000
WATCHDOG_MS = 30000


class Relays:
    """The four relays, and which changes still have to be sent to the API."""

    def __init__(self):
        off = self._level(False)
        # Setting the value here keeps the relays off while starting
        self.pins = [Pin(n, Pin.OUT, value=off) for n in config.RELAY_PINS]
        self.on = [False] * len(self.pins)
        self.unsent = [False] * len(self.pins)

    def _level(self, on):
        return int(on != config.RELAY_ACTIVE_LOW)

    def _write(self, index, on):
        self.on[index] = on
        self.pins[index].value(self._level(on))

    def set_local(self, index, on):
        """Change made on the board (touch or motion)."""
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
    def __init__(self):
        self.relays = Relays()
        self.motion_index = config.MOTION_RELAY - 1

        self.dht = dht.DHT11(Pin(config.DHT_PIN))
        self.solar = ADC(Pin(config.SOLAR_PIN), atten=ADC.ATTN_11DB)
        self.pir = Pin(config.PIR_PIN, Pin.IN)
        self.touch = Pin(config.TOUCH_PIN, Pin.IN)

        now = time.ticks_ms()
        self.started = now
        self.pir_ready = False
        self.pir_was_high = False
        self.last_motion = now
        self.motion_owns_relay = False
        self.motion_seen = False        # since the last sensor report

        self.touched = False
        self.last_touch = time.ticks_add(now, -TOUCH_DEBOUNCE_MS)
        # An interrupt catches a short touch even during a web request
        self.touch.irq(trigger=Pin.IRQ_RISING, handler=self._on_touch)

        self.wlan = network.WLAN(network.STA_IF)
        self.wlan.active(True)
        self.wifi_tried = time.ticks_add(now, -WIFI_RETRY_MS)
        self.wifi_up = False

        self.last_poll = time.ticks_add(now, -config.POLL_SECONDS * 1000)
        self.last_report = now
        self.wdt = WDT(timeout=WATCHDOG_MS) if config.USE_WATCHDOG else None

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
        turn_on = not any(self.relays.on)
        self.motion_owns_relay = False
        for index in range(len(self.relays.on)):
            self.relays.set_local(index, turn_on)
        print("Touch: all relays", "ON" if turn_on else "OFF")

    def handle_motion(self):
        now = time.ticks_ms()
        if not self.pir_ready:
            warmup = config.PIR_WARMUP_SECONDS * 1000
            if time.ticks_diff(now, self.started) < warmup:
                return
            self.pir_ready = True

        high = bool(self.pir.value())
        started = high and not self.pir_was_high
        self.pir_was_high = high

        if high:
            self.last_motion = now
            self.motion_seen = True

        index = self.motion_index
        if started and not self.relays.on[index]:
            self.relays.set_local(index, True)
            self.motion_owns_relay = True
            print("Motion: relay", config.MOTION_RELAY, "ON")
        elif self.motion_owns_relay:
            quiet = time.ticks_diff(now, self.last_motion)
            if quiet >= config.MOTION_OFF_SECONDS * 1000:
                self.motion_owns_relay = False
                self.relays.set_local(index, False)
                print("No motion: relay", config.MOTION_RELAY, "OFF")

    def read_sensors(self):
        temperature = humidity = None
        try:
            self.dht.measure()
            temperature = self.dht.temperature()
            humidity = self.dht.humidity()
        except Exception as error:
            print("DHT11 read failed:", error)

        total = 0
        for _ in range(16):
            total += self.solar.read_uv()
        volts = total / 16 / 1000000 * config.SOLAR_RATIO

        return {
            "temperature": temperature,
            "humidity": humidity,
            "motion": self.motion_seen,
            "solar_voltage": round(volts, 2),
        }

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
            print("Connecting to WiFi:", config.WIFI_SSID)
            try:
                self.wlan.disconnect()
            except OSError:
                pass
            try:
                self.wlan.connect(config.WIFI_SSID, config.WIFI_PASSWORD)
            except OSError as error:
                print("WiFi error:", error)
        return False

    def request(self, method, path, body=None):
        """Returns (status, data). Raises OSError if the API is unreachable."""
        self.feed()
        response = requests.request(
            method, config.API_URL + path, json=body,
            timeout=config.HTTP_TIMEOUT_SECONDS
        )
        try:
            status = response.status_code
            data = response.json() if 200 <= status < 300 else None
        finally:
            response.close()
            self.feed()
        return status, data

    def send_changes(self):
        for index, device_id in enumerate(config.DEVICE_IDS):
            if not self.relays.unsent[index]:
                continue
            status, _ = self.request(
                "PUT", "/api/devices/%d" % device_id,
                {"status": self.relays.on[index]}
            )
            if status == 200:
                self.relays.unsent[index] = False
            else:
                print("Device", device_id, "not updated, HTTP", status)

    def poll_devices(self):
        status, devices = self.request("GET", "/api/devices/")
        if devices is None:
            print("Could not read devices, HTTP", status)
            return
        states = {device["id"]: device["status"] for device in devices}
        for index, device_id in enumerate(config.DEVICE_IDS):
            if device_id not in states:
                print("Device", device_id, "is not in the API. Run seed.py")
                continue
            if self.relays.set_from_api(index, states[device_id]):
                print("App: relay", index + 1, "ON" if states[device_id] else "OFF")
                if index == self.motion_index:
                    self.motion_owns_relay = False

    def report_sensors(self):
        reading = self.read_sensors()
        status, _ = self.request("POST", "/api/sensors/", reading)
        if status == 201:
            self.motion_seen = False
            print("Sensors sent:", reading)
        else:
            print("Sensors not saved, HTTP", status)

    # ---------- Main loop ----------

    def step(self):
        self.feed()
        self.handle_touch()
        self.handle_motion()

        if not self.check_wifi():
            return

        now = time.ticks_ms()
        try:
            if time.ticks_diff(now, self.last_poll) >= config.POLL_SECONDS * 1000:
                self.last_poll = now
                self.send_changes()
                self.poll_devices()
            elif time.ticks_diff(now, self.last_report) >= config.SENSOR_SECONDS * 1000:
                self.last_report = now
                self.report_sensors()
        except (OSError, ValueError) as error:
            # Relays keep their state; the next poll tries again
            print("API error:", error)

    def run(self):
        while True:
            self.step()
            time.sleep_ms(50)


if __name__ == "__main__":
    SmartHome().run()
