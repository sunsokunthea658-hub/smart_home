# First-time setup: the board opens its own WiFi and shows a setup page
import select
import socket
import time

import machine
import network

import settings as store

AP_NAME = "SmartHome-Setup"
AP_PASSWORD = "smarthome"
AP_IP = "192.168.4.1"
WPA2 = 3
IDLE_MS = 10 * 60 * 1000        # then go back to the settings that worked
MAX_REQUEST = 4096
MAX_CLIENTS = 5
CLIENT_MS = 10000               # close a silent connection after this time
EAGAIN = 11                     # "no data yet"

STYLE = """<style>
*{box-sizing:border-box}
body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#f1f5f9;color:#1e293b}
main{max-width:520px;margin:auto;padding:20px 16px 40px}
h1{font-size:24px;margin:8px 0}h2{font-size:18px;margin:0 0 12px}
section{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin:16px 0}
label{display:block;font-weight:600;margin:12px 0 4px}
small{display:block;color:#64748b}
input,select{width:100%;font:inherit;padding:10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff}
button{width:100%;font:inherit;font-weight:600;padding:14px;border:0;border-radius:8px;background:#2563eb;color:#fff}
.pins{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}
.error{background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;border-radius:8px;padding:12px}
</style>"""


def escape(value):
    text = str(value)
    for char, safe in (("&", "&amp;"), ("<", "&lt;"), (">", "&gt;"),
                       ('"', "&quot;")):
        text = text.replace(char, safe)
    return text


def decode(text):
    """Decodes one value of a web form."""
    data = text.replace("+", " ").encode()
    parts = data.split(b"%")
    out = bytearray(parts[0])
    for part in parts[1:]:
        try:
            out.append(int(part[:2].decode(), 16))
            out.extend(part[2:])
        except ValueError:
            out.extend(b"%" + part)
    return bytes(out).decode()


def parse_form(body):
    form = {}
    for pair in body.split("&"):
        name, _, value = pair.partition("=")
        form[decode(name)] = decode(value)
    return form


def parse_request(data):
    """Returns (method, path, body), or None if the request is not complete."""
    head, end, body = data.partition(b"\r\n\r\n")
    if not end:
        return None
    lines = head.decode().split("\r\n")
    method, path = lines[0].split(" ")[:2]
    for line in lines[1:]:
        name, _, value = line.partition(":")
        if name.lower() == "content-length" and len(body) < int(value):
            return None
    return method, path, body


def read_form(form, old):
    """Returns (settings, error). The old settings are not changed."""
    new = dict(old)
    ssid = form.get("wifi_ssid", "").strip()
    password = form.get("wifi_password", "")
    # The page never shows the saved password, so empty means "keep it"
    if password or ssid != old["wifi_ssid"]:
        new["wifi_password"] = password
    new["wifi_ssid"] = ssid
    new["api_url"] = store.clean_url(form.get("api_url", ""))
    new["code"] = form.get("code", "").strip().replace("-", "").upper()

    try:
        # Which sensor controls which relay is set in the web app
        config = dict(old["config"])
        config.update({
            "relay_pins": [int(form["relay%d" % n]) for n in range(1, 5)],
            "dht_pin": int(form["dht_pin"]),
            "pir_pin": int(form["pir_pin"]),
            "touch_pin": int(form["touch_pin"]),
            "solar_pin": int(form["solar_pin"]),
            "relay_active_low": form["relay_active_low"] == "1",
        })
    except (KeyError, ValueError):
        return new, "Fill in all the fields."

    if config != old["config"]:
        new["config_changed"] = True
    new["config"] = config

    if not ssid:
        return new, "Enter the name of your WiFi."
    if 0 < len(new["wifi_password"]) < 8:
        return new, "A WiFi password has 8 characters or more."
    if not new["api_url"]:
        return new, "Enter the server address."
    host = new["api_url"].split("://", 1)[1]
    if host.startswith("localhost") or host.startswith("127."):
        return new, ("The server address must be the computer's address on "
                     "the WiFi, not localhost.")
    if not new["code"] and not new["key"]:
        return new, "Enter the pairing code from the web app."
    return new, store.check(config)


def scan():
    """Names of the WiFi networks nearby, strongest first."""
    wlan = network.WLAN(network.STA_IF)
    names = []
    try:
        wlan.active(True)
        for found in sorted(wlan.scan(), key=lambda item: -item[3]):
            try:
                name = found[0].decode()
            except UnicodeError:
                continue
            if name and name not in names:
                names.append(name)
    except OSError as error:
        print("WiFi scan failed:", error)
    return names


def options(values, selected):
    return "".join(
        '<option value="%s"%s>%s</option>' % (
            value, " selected" if value == selected else "", text)
        for value, text in values
    )


def pin_field(label, name, pins, selected):
    return '<div><label for="%s">%s</label><select id="%s" name="%s">%s</select></div>' % (
        name, label, name, name,
        options([(pin, "GPIO %d" % pin) for pin in pins], selected)
    )


def page(settings, networks, error):
    """The setup page, in small parts to save memory."""
    config = settings["config"]
    yield ('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">'
           '<meta name="viewport" content="width=device-width,initial-scale=1">'
           '<title>SmartHome setup</title>')
    yield STYLE
    yield "</head><body><main><h1>Set up your ESP32</h1>"
    if error:
        yield '<p class="error" role="alert">%s</p>' % escape(error)

    yield ('<form method="post" action="/save" autocomplete="off">'
           '<section><h2>WiFi</h2>'
           '<label for="ssid">WiFi name</label>'
           '<input id="ssid" name="wifi_ssid" list="nets" required maxlength="32" '
           'autocapitalize="none" value="%s"><datalist id="nets">'
           % escape(settings["wifi_ssid"]))
    for name in networks:
        yield '<option value="%s">' % escape(name)
    yield ('</datalist><small>2.4 GHz only. Found: %s. '
           '<a href="/scan">Search again</a></small>'
           % (escape(", ".join(networks)) or "none"))
    yield ('<label for="pass">WiFi password</label>'
           '<input id="pass" name="wifi_password" type="password" maxlength="64">')
    if settings["wifi_password"]:
        yield "<small>Leave empty to keep the saved password.</small>"

    yield ('</section><section><h2>Server</h2>'
           '<label for="url">Server address</label>'
           '<input id="url" name="api_url" required autocapitalize="none" '
           'placeholder="http://192.168.1.10:8000" value="%s">'
           '<small>Shown in the web app under ESP32, Add board.</small>'
           '<label for="code">Pairing code</label>'
           '<input id="code" name="code" maxlength="12" autocapitalize="characters" '
           'value="%s"%s>' % (escape(settings["api_url"]), escape(settings["code"]),
                              "" if settings["key"] else " required"))
    if settings["key"]:
        yield "<small>This board is paired. Leave empty to keep it.</small>"

    yield '</section><section><h2>Pins</h2><div class="pins">'
    for index, pin in enumerate(config["relay_pins"]):
        number = index + 1
        yield pin_field("Relay %d" % number, "relay%d" % number,
                        store.OUTPUT_PINS, pin)
    yield pin_field("DHT11", "dht_pin", store.OUTPUT_PINS, config["dht_pin"])
    yield pin_field("Motion (PIR)", "pir_pin", store.INPUT_PINS, config["pir_pin"])
    yield pin_field("Touch", "touch_pin", store.INPUT_PINS, config["touch_pin"])
    yield pin_field("Solar", "solar_pin", store.ANALOG_PINS, config["solar_pin"])
    yield ('</div><label for="low">Relays switch on when the pin is</label>'
           '<select id="low" name="relay_active_low">%s</select>'
           '<small>Most 4-relay boards use LOW.</small>' % options(
               ((1, "LOW"), (0, "HIGH")), int(config["relay_active_low"])))
    yield ('<small>Choose in the web app which sensor controls which relay.</small>'
           '</section><button>Save and restart</button></form></main></body></html>')


def saved_page():
    yield ('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">'
           '<meta name="viewport" content="width=device-width,initial-scale=1">'
           '<title>Saved</title>')
    yield STYLE
    yield ('</head><body><main><h1>Saved</h1><p>The ESP32 is restarting. Join '
           'your normal WiFi again and open the ESP32 page in the web app. '
           'The board shows as online in about one minute.</p>'
           '<p>If the WiFi "%s" comes back, something did not work. '
           'Join it again to see the reason.</p></main></body></html>' % AP_NAME)


def dns_reply(query, ip=AP_IP):
    """Answers every name with our address, so phones open the setup page."""
    end = 12
    while end < len(query) and query[end]:
        end += query[end] + 1
    end += 5                            # zero byte, type and class
    if len(query) < end or query[2] & 0x80:
        return None
    question = query[12:end]
    is_a = question[-4:-2] == b"\x00\x01"
    head = (query[:2] + b"\x81\x80\x00\x01" + (b"\x00\x01" if is_a else b"\x00\x00")
            + b"\x00\x00\x00\x00")
    if not is_a:
        return head + question
    address = bytes([int(part) for part in ip.split(".")])
    return (head + question + b"\xc0\x0c\x00\x01\x00\x01\x00\x00\x00\x0a\x00\x04"
            + address)


class Portal:
    def __init__(self, settings, http_port=80, dns_port=53):
        self.settings = settings
        self.error = "" if settings["setup"] == "first" else settings["setup"]
        self.networks = []
        self.saved = False
        self.clients = []

        self.http = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.http.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.http.bind(socket.getaddrinfo("0.0.0.0", http_port)[0][-1])
        self.http.listen(4)
        self.dns = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.dns.bind(socket.getaddrinfo("0.0.0.0", dns_port)[0][-1])

        self.http.settimeout(0)
        self.dns.settimeout(0)

        self.poller = select.poll()
        self.poller.register(self.http, select.POLLIN)
        self.poller.register(self.dns, select.POLLIN)

    def step(self, wait_ms=500):
        """Handles waiting requests. Returns True if someone used the page."""
        ready = self.poller.poll(wait_ms)
        now = time.ticks_ms()
        if ready:
            self.answer_dns()
            self.accept()

        # Phones open spare connections and send nothing on them. Nobody
        # waits for those: each connection is served when its request is here.
        used = False
        for client in list(self.clients):
            try:
                request = self.receive(client)
                if request:
                    client[0].settimeout(5)
                    used = self.handle(client[0], *request) or used
                elif time.ticks_diff(now, client[2]) < CLIENT_MS:
                    continue
            except (OSError, ValueError) as error:
                print("Setup page error:", error)
            self.drop(client)
        return used

    def answer_dns(self):
        try:
            query, address = self.dns.recvfrom(512)
            reply = dns_reply(query)
            if reply:
                self.dns.sendto(reply, address)
        except OSError:
            pass            # nothing was waiting

    def accept(self):
        try:
            sock, _ = self.http.accept()
        except OSError:
            return          # nothing was waiting
        if len(self.clients) >= MAX_CLIENTS:
            self.drop(self.clients[0])
        sock.settimeout(0)
        self.poller.register(sock, select.POLLIN)
        # Connection, bytes received so far, start time
        self.clients.append([sock, b"", time.ticks_ms()])

    def drop(self, client):
        self.clients.remove(client)
        self.poller.unregister(client[0])
        client[0].close()

    def receive(self, client):
        """Returns (method, path, body), or None if more must arrive."""
        try:
            part = client[0].recv(1024)
        except OSError as error:
            if error.args[0] == EAGAIN:
                return None
            raise
        if not part:
            raise OSError("connection closed")
        client[1] += part
        if len(client[1]) > MAX_REQUEST:
            raise ValueError("request too long")
        return parse_request(client[1])

    def handle(self, client, method, path, body):
        if method == "POST" and path == "/save":
            new, self.error = read_form(parse_form(body.decode()), self.settings)
            if self.error:
                # Show what was typed. The error stays until the next save.
                self.send(client, page(new, self.networks, self.error))
                return True
            new["setup"] = ""
            new["verified"] = False
            store.save(new)
            self.saved = True
            self.send(client, saved_page())
        elif path == "/scan":
            self.networks = scan()
            self.redirect(client)
        elif path == "/":
            self.send(client, page(self.settings, self.networks, self.error))
        else:
            # Phones test the internet with their own address; lead them here
            self.redirect(client)
            return False
        return True

    def send(self, client, parts):
        client.sendall(b"HTTP/1.0 200 OK\r\nContent-Type: text/html; charset=utf-8"
                       b"\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n")
        for part in parts:
            client.sendall(part.encode())

    def redirect(self, client):
        client.sendall(("HTTP/1.0 302 Found\r\nLocation: http://%s/\r\n"
                        "Content-Length: 0\r\nConnection: close\r\n\r\n"
                        % AP_IP).encode())


def run(settings):
    """Shows the setup page until it is saved, then restarts the board."""
    networks = scan()

    ap = network.WLAN(network.AP_IF)
    ap.active(True)
    ap.config(ssid=AP_NAME, key=AP_PASSWORD, security=WPA2)
    ap.ifconfig((AP_IP, "255.255.255.0", AP_IP, AP_IP))
    print("Setup: join the WiFi", AP_NAME, "with password", AP_PASSWORD)
    print("Then open http://%s" % AP_IP)

    portal = Portal(settings)
    portal.networks = networks
    last_use = time.ticks_ms()

    while not portal.saved:
        if portal.step():
            last_use = time.ticks_ms()
        elif (settings["verified"]
              and time.ticks_diff(time.ticks_ms(), last_use) > IDLE_MS):
            print("Setup not used. Starting with the old settings.")
            settings["setup"] = ""
            store.save(settings)
            break

    time.sleep(2)       # let the phone load the last page
    machine.reset()
