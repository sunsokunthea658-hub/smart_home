# ESP32 WROOM firmware

## Wiring

These are the default pins. You can choose others during setup, or later in the web app.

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

## 1. Start the app

Backend, in `backend/` with the virtual environment active:

```
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

`--host 0.0.0.0` lets the ESP32 reach the API. Allow port 8000 in your firewall if it asks. The first time, copy `.env.example` to `.env` and fill it in.

Web app, in `frontend/`:

```
npm install
npm run dev
```

## 2. Flash the ESP32 (once)

Connect it by USB. In the project folder, with the backend virtual environment active:

```
python esp32/flash.py
```

This downloads MicroPython, asks before it erases the board, and copies the code. If it cannot connect, hold the BOOT button while it starts.

After a change to the code, use `python esp32/flash.py --update`. It keeps the WiFi and pin settings.

## 3. Set up the board

1. In the web app, open **ESP32** and choose **Add board**. Keep the pairing code and server address on the screen. The code works once, for 15 minutes.
2. On your phone, join the WiFi `SmartHome-Setup` with the password `smarthome`.
3. The setup page opens by itself. If it does not, open `http://192.168.4.1`. If the phone says there is no internet, stay connected, or turn off mobile data.
4. Enter your WiFi, the server address, the pairing code and the pins. Save.

The board restarts and shows as online in the web app after about one minute. If `SmartHome-Setup` comes back, join it again: the page shows what went wrong.

The setup page is not encrypted beyond the WiFi password above, so do the setup at home. The WiFi password is stored on the board as plain text.

## 4. Change settings later

- **Which sensor controls which relay, pins, relay type:** in the web app, under **ESP32**. The board restarts to use them, and the relays switch off for a few seconds.
- **WiFi or server address:** hold the **BOOT** button for 5 seconds while the board is running. Do not hold it while you power on or press reset: that starts USB flash mode. If nobody uses the setup page for 10 minutes, the board goes back to the old settings.
- **New computer address:** the board must find the computer at the same address every time. Reserve the address in your router if it changes.

### Solar panel as a light sensor

The ESP32 measures the panel voltage: low means dark, high means bright. The light must stay changed for 10 seconds before a relay switches.

Under **Settings**, compare the voltage in normal light and with the panel covered, then set "dark below" between the two. Put the panel where the lamp it controls does not shine on it, or the lamp will switch itself off and on.

Pins that can be used:

| Part | GPIO |
|---|---|
| Relays, DHT11 | 4, 13, 14, 16-19, 21-23, 25-27, 32, 33 |
| PIR, touch | the same, and 34, 35, 36, 39 |
| Solar | 32-36, 39 |

GPIO 16 and 17 are not free on boards with an ESP32-WROVER module.

## Watch what it does

```
mpremote connect /dev/ttyUSB0 repl
```

Press `Ctrl+]` to leave. If you stop the program with `Ctrl+C`, the board restarts by itself after about 30 seconds.

## What it does

- Asks the server every 2 seconds for the relay states and new settings.
- Touch: if any of its relays is on, they all turn off. Otherwise they all turn on.
- Sensors: each relay can follow motion, motion only when dark, sunlight (on when dark or on when bright), or temperature. Choose this in the web app under **ESP32**, **Settings**.
- A sensor switches its relay only when something changes, so you can still use the app or touch in between. It does not turn off a relay you switched on yourself.
- Sends temperature, humidity, motion and solar voltage every 30 seconds.
- If the server is down, touch and motion still work, and the changes are sent later.
