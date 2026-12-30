# Copy this file to config.py and change the values.

# WiFi (the ESP32 supports 2.4 GHz only)
WIFI_SSID = "your-wifi-name"
WIFI_PASSWORD = "your-wifi-password"

# IP address of the computer running FastAPI. Do not use "localhost".
API_URL = "http://192.168.1.10:8000"

# Device IDs in the API for relay IN1, IN2, IN3, IN4.
# Run "python seed.py" in the backend folder to get them.
DEVICE_IDS = [1, 2, 3, 4]

# Pins
RELAY_PINS = [26, 25, 33, 32]   # IN1, IN2, IN3, IN4
DHT_PIN = 4
PIR_PIN = 27
TOUCH_PIN = 14
SOLAR_PIN = 34

# Most 4-channel relay boards switch ON when the pin is LOW.
# If your relays work the wrong way round, change this to False.
RELAY_ACTIVE_LOW = True

# Motion
MOTION_RELAY = 2                # which relay motion turns on (1 to 4)
MOTION_OFF_SECONDS = 60
PIR_WARMUP_SECONDS = 30         # the PIR gives false signals after power-on

# Solar divider: 20k from panel +, 10k to GND. The 1k only protects the pin.
# (20 + 10) / 10 = 3. The panel must stay below about 9 V with no load.
SOLAR_RATIO = 3.0

# Timing
POLL_SECONDS = 2
SENSOR_SECONDS = 30
HTTP_TIMEOUT_SECONDS = 5
USE_WATCHDOG = True             # restart the board if the program hangs
