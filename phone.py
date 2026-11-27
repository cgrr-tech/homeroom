#!/usr/bin/env python3
"""Homeroom Desk: the phone display.

A second, tiny helper that shares a trimmed view of Homeroom with your phone over your
home Wi-Fi. It never shows grades, notes, emails or files. The only changes a phone can
make are: check off an assignment and log a finished focus session.

A phone needs the pairing key (in the QR code at http://127.0.0.1:47616/pair on this Mac)
before it can see anything. Delete data/phone-key.txt to unpair every phone.
"""
import base64
import hashlib
import json
import os
import re
import secrets
import shutil
import socket
import subprocess
import sys
import threading
from datetime import datetime, timedelta, date, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("HOMEROOM_PHONE_PORT") or 47616)
ROOT = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(ROOT, "desk", "index.html")
PAIR_PAGE = os.path.join(ROOT, "desk", "pair.html")
DATA_DIR = os.environ.get("HOMEROOM_DATA") or os.path.join(ROOT, "data")
DATA_FILE = os.path.join(DATA_DIR, "homeroom.json")
BACKUP_DIR = os.path.join(DATA_DIR, "backups")
KEY_FILE = os.path.join(DATA_DIR, "phone-key.txt")
COOKIE = "homeroom_desk"
lock = threading.Lock()


def csp_for(html):
    """Allow only this page's own inline scripts (by hash), the pinned QR library and same-origin requests."""
    hashes = []
    for body in re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S):
        digest = base64.b64encode(hashlib.sha256(body.encode()).digest()).decode()
        hashes.append(f"'sha256-{digest}'")
    return ("default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com " + " ".join(hashes) +
            "; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; "
            "object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")


def load_key():
    os.makedirs(DATA_DIR, exist_ok=True)
    try:
        with open(KEY_FILE) as f:
            k = f.read().strip()
            if len(k) >= 20:
                return k
    except FileNotFoundError:
        pass
    k = secrets.token_urlsafe(18)
    with open(KEY_FILE, "w") as f:
        f.write(k)
    os.chmod(KEY_FILE, 0o600)
    return k


def lan_ip():
    for iface in ("en0", "en1"):
        try:
            ip = subprocess.run(["ipconfig", "getifaddr", iface], capture_output=True, text=True, timeout=2).stdout.strip()
            if ip:
                return ip
        except Exception:
            pass
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def read_data():
    with open(DATA_FILE, encoding="utf-8") as f:
        return json.load(f)


def write_data(d):
    """Same safe write as the main helper: daily backup, then atomic replace.
    The open Homeroom window notices the new file within a few seconds."""
    os.makedirs(BACKUP_DIR, exist_ok=True)
    target = os.path.join(BACKUP_DIR, f"homeroom-{datetime.now():%Y-%m-%d}.json")
    if not os.path.exists(target):
        shutil.copy2(DATA_FILE, target)
    tmp = DATA_FILE + ".phone.tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(tmp, DATA_FILE)


def snapshot():
    """Only what the display needs. No grades, notes, emails or file paths."""
    d = read_data()
    today = date.today()
    horizon = (today + timedelta(days=21)).isoformat()
    since = (today - timedelta(days=30)).isoformat()
    courses = [{k: c.get(k, "") for k in ("id", "code", "name", "days", "start", "end", "room", "color")}
               for c in d.get("courses", [])]
    work = []
    for a in d.get("assignments", []):
        due = a.get("due") or ""
        done_on = a.get("submitted") or ""
        # open work due in the next 3 weeks (and anything overdue), plus what was checked off today
        if (not a.get("done") and due and due <= horizon) or (a.get("done") and done_on == today.isoformat()):
            work.append({"id": a["id"], "courseId": a.get("courseId", ""), "title": a.get("title", ""),
                         "type": a.get("type", ""), "due": due, "done": bool(a.get("done"))})
    events = [{k: e.get(k, "") for k in ("id", "title", "date", "start", "end", "location", "courseId")}
              for e in d.get("events", []) if (e.get("date") or "") >= (today - timedelta(days=1)).isoformat()
              and (e.get("date") or "") <= horizon]
    tasks = [{"id": t["id"], "title": t.get("title", ""), "due": t.get("due", "")}
             for t in d.get("tasks", []) if not t.get("done")]
    focus = [{"date": x.get("date", ""), "minutes": x.get("minutes", 0), "courseId": x.get("courseId", "")}
             for x in d.get("focus", []) if (x.get("date") or "") >= since]
    prefs = (d.get("prefs") or {}).get("focus") or {}
    return {"courses": courses, "work": work, "events": events, "tasks": tasks, "focus": focus,
            "focusPrefs": {k: prefs.get(k) for k in ("focus", "short", "long", "every") if prefs.get(k)},
            "rev": rev()}


def rev():
    try:
        st = os.stat(DATA_FILE)
        return f"{st.st_mtime_ns}-{st.st_size}"
    except FileNotFoundError:
        return "0"


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body, ctype="application/json", headers=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body)
        if isinstance(body, str):
            body = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        if ctype.startswith("text/html") and isinstance(body, bytes):
            self.send_header("Content-Security-Policy", csp_for(body.decode("utf-8", "replace")))
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def from_mac(self):
        return self.client_address[0] in ("127.0.0.1", "::1")

    def paired(self):
        for part in (self.headers.get("Cookie") or "").split(";"):
            name, _, val = part.strip().partition("=")
            if name == COOKIE and secrets.compare_digest(val, KEY):
                return True
        return False

    def do_GET(self):
        path, _, query = self.path.partition("?")
        params = dict(p.partition("=")[::2] for p in query.split("&") if p)

        if path == "/pair":
            host = self.headers.get("Host", "")
            if not self.from_mac() or host not in (f"127.0.0.1:{PORT}", f"localhost:{PORT}"):
                return self.send(403, "Open this page on your Mac.", "text/plain")
            with open(PAIR_PAGE, encoding="utf-8") as f:
                html = f.read().replace("{{LINK}}", f"http://{lan_ip()}:{PORT}/?k={KEY}")
            return self.send(200, html, "text/html; charset=utf-8")

        if path == "/":
            if "k" in params:
                if not params["k"].isascii() or not secrets.compare_digest(params["k"], KEY):
                    return self.send(403, "That pairing link is old. Scan the QR code again.", "text/plain")
                # Remember this phone, then drop the key from the address bar.
                return self.send(302, "", "text/plain", {
                    "Location": "/",
                    "Set-Cookie": f"{COOKIE}={KEY}; Max-Age=31536000; Path=/; HttpOnly; SameSite=Strict"})
            if not self.paired():
                return self.send(403, LOCKED, "text/html; charset=utf-8")
            with open(PAGE, encoding="utf-8") as f:
                return self.send(200, f.read(), "text/html; charset=utf-8")

        if path == "/manifest.json":
            return self.send(200, {"name": "Homeroom Desk", "short_name": "Desk", "start_url": "/",
                                   "display": "standalone", "background_color": "#000000",
                                   "theme_color": "#000000"}, "application/manifest+json")

        if not self.paired():
            return self.send(403, {"error": "Not paired"})
        if path == "/api/desk":
            try:
                return self.send(200, snapshot())
            except FileNotFoundError:
                return self.send(200, {"empty": True})
        if path == "/api/rev":
            return self.send(200, {"rev": rev()})
        return self.send(404, {"error": "Unknown"})

    def do_POST(self):
        if not self.paired():
            return self.send(403, {"error": "Not paired"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n < 0 or n > 10000:
                raise ValueError
            req = json.loads(self.rfile.read(n) or b"{}")
        except Exception:
            return self.send(400, {"error": "Bad request"})
        path = self.path.split("?")[0]
        today = date.today().isoformat()

        with lock:
            d = read_data()
            if path == "/api/done":
                a = next((x for x in d.get("assignments", []) if x.get("id") == req.get("id")), None)
                if not a:
                    return self.send(404, {"error": "Not found"})
                if req.get("done"):
                    a["done"] = True
                    a["submitted"] = a.get("submitted") or today
                else:
                    a["done"] = False
                    a.pop("submitted", None)
                write_data(d)
                return self.send(200, {"ok": True, "rev": rev()})

            if path == "/api/focus":
                try:
                    minutes = int(req.get("minutes"))
                except (TypeError, ValueError):
                    return self.send(400, {"error": "Bad minutes"})
                if not 1 <= minutes <= 300:
                    return self.send(400, {"error": "Bad minutes"})
                ids = {c.get("id") for c in d.get("courses", [])}
                course = req.get("courseId") if req.get("courseId") in ids else ""
                work_ids = {a.get("id") for a in d.get("assignments", [])}
                work = req.get("workId") if req.get("workId") in work_ids else ""
                d.setdefault("focus", []).append({
                    "id": secrets.token_hex(4), "date": today,
                    "at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"),
                    "minutes": minutes, "courseId": course, "workId": work})
                write_data(d)
                return self.send(200, {"ok": True, "rev": rev()})

        return self.send(404, {"error": "Unknown"})


LOCKED = """<!doctype html><meta name=viewport content="width=device-width,initial-scale=1">
<body style="background:#000;color:#aaa;font:17px -apple-system,system-ui;display:grid;place-items:center;height:90vh;text-align:center;padding:24px">
<div><div style="font-size:40px">🔒</div><p>This phone isn't paired with Homeroom yet.</p>
<p style="color:#666;font-size:14px">On your Mac, open <b>127.0.0.1:47616/pair</b> and scan the QR code.</p></div>"""


if __name__ == "__main__":
    KEY = load_key()
    try:
        server = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    except OSError:
        print(f"Port {PORT} is busy. Homeroom Desk may already be running.", file=sys.stderr)
        sys.exit(1)
    print(f"Homeroom Desk running. Pair your phone at http://127.0.0.1:{PORT}/pair")
    server.serve_forever()
