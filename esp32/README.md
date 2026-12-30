# ESP32 WROOM firmware

## Wiring

| Part | Part pin | ESP32 |
|---|---|---|
| Relay board | DC+ / DC- | 5V (VIN) / GND |
| Relay board | IN1, IN2, IN3, IN4 | GPIO 26, 25, 33, 32 |
| DHT11 | VCC / GND / DATA | 3V3 / GND / GPIO 4 |
| PIR | VCC / GND / OUT | 5V (VIN) / GND / GPIO 27 |
| Touch | VCC / GND / I/O | 3V3 / GND / GPIO 14 |
| Solar + | 20k to the middle point; 1k from there to the pin | GPIO 34 |
| Solar - | GND; 10k from the middle point to GND | GND |

Before you connect things:

- **Solar:** measure the panel in full sun with nothing connected. It must be below 9 V, or it can damage the ESP32.
- **Relays:** test first with no mains (220 V) load. Some 5 V relay boards do not switch off fully from the ESP32's 3.3 V signal. If a relay stays on, use a 3.3 V compatible board or a level shifter.
- **Power:** do not connect the 5 V adapter and the USB cable at the same time unless your board is made for it.

## 1. Start the backend

In `backend/`, with the virtual environment active:

```
python seed.py
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

`seed.py` prints the `DEVICE_IDS` line for the next step. `--host 0.0.0.0` lets the ESP32 reach the API. Allow the port in your firewall if it asks.

The API has no login, so anyone on the same WiFi can switch the relays. Use a home network you trust.

## 2. Settings

Copy `config.example.py` to `config.py`, then set the WiFi name, password, `API_URL` and `DEVICE_IDS`.
Find the computer's IP address with `ipconfig` (Windows) or `ip addr` (Linux).

## 3. Install MicroPython (once)

Download the ESP32 / WROOM `.bin` file from https://micropython.org/download/ESP32_GENERIC/

This erases everything on the board. On Windows, use a port such as `COM3` in place of `/dev/ttyUSB0`.

```
pip install esptool mpremote
esptool --port /dev/ttyUSB0 erase-flash
esptool --port /dev/ttyUSB0 --baud 460800 write-flash 0x1000 FIRMWARE.bin
```

If it cannot connect, hold the BOOT button while the command starts.

## 4. Upload and watch

```
mpremote connect /dev/ttyUSB0 fs cp config.py main.py :
mpremote connect /dev/ttyUSB0 reset
mpremote connect /dev/ttyUSB0 repl
```

Press `Ctrl+]` to leave the REPL. With the watchdog on, the board restarts about 30 seconds after you stop the program. Set `USE_WATCHDOG = False` while testing.

## What it does

- Reads the devices from the API every 2 seconds and switches the relays.
- Touch: if any relay is on, all turn off. Otherwise all turn on.
- Motion: turns on relay 2, then off after 60 seconds without motion. It does not turn off a relay you switched on yourself.
- Sends temperature, humidity, motion and solar voltage every 30 seconds.
- If the API is down, touch and motion still work, and the changes are sent later.
