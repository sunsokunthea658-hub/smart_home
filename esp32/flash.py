"""Put MicroPython and the SmartHome code on an ESP32 WROOM.

    python esp32/flash.py            first time: erases the board
    python esp32/flash.py --update   only the code: keeps WiFi and pins

Needs the packages in backend/requirements.txt.
"""
import argparse
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from serial.tools import list_ports

FOLDER = Path(__file__).resolve().parent
FIRMWARE_FOLDER = FOLDER / "firmware"
SITE = "https://micropython.org"
CODE = ["settings.py", "portal.py", "main.py"]
# USB chips used on ESP32 boards: CP210x, CH340, FTDI, Espressif
USB_VENDORS = {0x10C4, 0x1A86, 0x0403, 0x303A}


def find_port():
    ports = [port for port in list_ports.comports() if port.vid in USB_VENDORS]
    if not ports:
        sys.exit("No ESP32 found. Connect it with a USB data cable "
                 "(some cables only charge), or use --port.")
    if len(ports) > 1:
        names = ", ".join(port.device for port in ports)
        sys.exit(f"More than one board found ({names}). Choose one with --port.")
    return ports[0].device


def download_firmware():
    with urllib.request.urlopen(f"{SITE}/download/ESP32_GENERIC/", timeout=30) as page:
        html = page.read().decode()
    # Stable versions only; previews have "-preview" in the name
    found = re.findall(
        r"/resources/firmware/(ESP32_GENERIC-(\d{8})-v[\d.]+\.bin)", html)
    if not found:
        sys.exit("No firmware found on micropython.org. Download it yourself "
                 "and use --firmware FILE.")
    name = max(found, key=lambda item: item[1])[0]

    file = FIRMWARE_FOLDER / name
    if not file.exists():
        print("Downloading", name)
        with urllib.request.urlopen(
            f"{SITE}/resources/firmware/{name}", timeout=60
        ) as response:
            data = response.read()
        FIRMWARE_FOLDER.mkdir(exist_ok=True)
        part = file.with_suffix(".part")
        part.write_bytes(data)
        part.rename(file)
    return file


def check_firmware(file):
    # Every ESP32 program starts with the byte E9
    if not file.is_file() or file.read_bytes()[:1] != b"\xe9":
        sys.exit(f"{file} is not an ESP32 firmware file.")


def run(*command):
    return subprocess.run([sys.executable, "-m", *command]).returncode == 0


def copy_code(port):
    files = [str(FOLDER / name) for name in CODE]
    for _ in range(3):
        if run("mpremote", "connect", port, "fs", "cp", *files, ":", "+", "reset"):
            return
        print("The board is not ready yet. Trying again...")
        time.sleep(4)
    sys.exit("Could not copy the code. Close other programs that use the port, "
             "then run this again with --update.")


def main():
    parser = argparse.ArgumentParser(description="Flash the SmartHome ESP32")
    parser.add_argument("--port", help="for example /dev/ttyUSB0 or COM3")
    parser.add_argument("--update", action="store_true",
                        help="copy only the code and keep the settings")
    parser.add_argument("--firmware", type=Path,
                        help="use this MicroPython .bin file")
    args = parser.parse_args()

    port = args.port or find_port()
    print("Board:", port)

    if not args.update:
        firmware = args.firmware or download_firmware()
        check_firmware(firmware)
        answer = input(f"This ERASES everything on {port}. Continue? [y/N] ")
        if answer.strip().lower() not in ("y", "yes"):
            sys.exit("Stopped. Nothing was changed.")
        if not run("esptool", "--chip", "esp32", "--port", port, "--baud", "460800",
                   "write-flash", "--erase-all", "0x1000", str(firmware)):
            sys.exit("Flashing failed. Hold the BOOT button while it connects, "
                     "then try again.")
        time.sleep(6)       # the first start prepares the storage

    copy_code(port)
    print("\nDone.")
    if not args.update:
        print('Now join the WiFi "SmartHome-Setup" with password "smarthome", '
              "and open http://192.168.4.1")


if __name__ == "__main__":
    main()
