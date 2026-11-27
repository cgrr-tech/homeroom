#!/usr/bin/env python3
"""Homeroom's local helper.

Serves the app from ./app on 127.0.0.1 only, saves your data to ./data/homeroom.json,
and lets the app open files and folders inside your home folder with Finder.
Nothing leaves your computer.
"""
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("HOMEROOM_PORT") or 47615)
ROOT = os.path.dirname(os.path.abspath(__file__))
APP_DIR = os.path.join(ROOT, "app")
DATA_DIR = os.environ.get("HOMEROOM_DATA") or os.path.join(ROOT, "data")
DATA_FILE = os.path.join(DATA_DIR, "homeroom.json")
BACKUP_DIR = os.path.join(DATA_DIR, "backups")
COVER_DIR = os.path.join(DATA_DIR, "covers")
COVER_NAME = re.compile(r"^[a-z0-9]{1,40}-[a-z0-9]{6}\.jpg$")
HOME = os.path.realpath(os.path.expanduser("~"))
TOKEN = secrets.token_urlsafe(24)
IDLE_EXIT_SECONDS = 12 * 3600
ALLOWED_HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
NONCE = secrets.token_urlsafe(16)
# The page may only run Homeroom's own script, talk to this helper, and never be framed by another site.
CSP = ("default-src 'self'; script-src 'self' 'nonce-" + NONCE + "'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; object-src 'none'; "
       "base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
# "Open" shows documents and folders; it never launches programs or scripts.
RUNNABLE = (".app", ".command", ".tool", ".sh", ".zsh", ".bash", ".csh", ".py", ".pl", ".rb", ".js",
            ".jar", ".terminal", ".workflow", ".action", ".scpt", ".scptd", ".applescript", ".pkg", ".mpkg",
            ".dmg", ".prefpane", ".kext", ".plugin", ".bundle", ".dylib", ".webloc", ".inetloc", ".fileloc",
            ".url", ".shortcut", ".osax", ".service", ".saver", ".qlgenerator", ".mdimporter", ".xpc")


def runnable(path):
    """True for anything that would run code when opened."""
    if path.lower().rstrip("/").endswith(RUNNABLE):
        return True
    return os.path.isfile(path) and os.access(path, os.X_OK)

last_hit = time.time()
write_lock = threading.Lock()


def inside_home(path):
    """Resolve a path and make sure it stays inside the user's home folder."""
    if not isinstance(path, str) or not path.strip():
        return None
    real = os.path.realpath(os.path.expanduser(path.strip()))
    if real != HOME and not real.startswith(HOME + os.sep):
        return None
    return real


def current_rev():
    """Changes whenever the data file is rewritten, by the app or by Claude."""
    try:
        st = os.stat(DATA_FILE)
        return f"{st.st_mtime_ns}-{st.st_size}"
    except FileNotFoundError:
        return 0


def backup_today():
    """Keep one copy of the data per day, newest 30 days."""
    if not os.path.exists(DATA_FILE):
        return
    os.makedirs(BACKUP_DIR, exist_ok=True)
    target = os.path.join(BACKUP_DIR, f"homeroom-{datetime.now():%Y-%m-%d}.json")
    if not os.path.exists(target):
        shutil.copy2(DATA_FILE, target)
        old = sorted(f for f in os.listdir(BACKUP_DIR) if f.endswith(".json"))
        for f in old[:-30]:
            os.remove(os.path.join(BACKUP_DIR, f))


def pick(kind):
    """Show the native macOS chooser. Returns a POSIX path or None if cancelled."""
    what = "choose folder" if kind == "folder" else "choose file"
    script = f'activate\nPOSIX path of ({what} with prompt "Choose a {kind} to link in Homeroom")'
    r = subprocess.run(["osascript", "-e", script], capture_output=True, text=True)
    if r.returncode != 0:
        return None
    return r.stdout.strip().rstrip("/") or None


def pick_image():
    """Native chooser limited to pictures. Returns a POSIX path or None if cancelled."""
    script = 'activate\nPOSIX path of (choose file of type {"public.image"} with prompt "Choose a cover picture for this class")'
    r = subprocess.run(["osascript", "-e", script], capture_output=True, text=True)
    if r.returncode != 0:
        return None
    return r.stdout.strip() or None


def save_cover(src, course_id, replace=""):
    """Copy a picture into data/covers as a JPEG no bigger than 2400px, using macOS's built-in sips."""
    os.makedirs(COVER_DIR, exist_ok=True)
    safe_id = re.sub(r"[^a-z0-9]", "", str(course_id).lower())[:40] or "class"
    name = f"{safe_id}-{secrets.token_hex(3)}.jpg"
    out = os.path.join(COVER_DIR, name)
    r = subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "82", "-Z", "2400", src, "--out", out],
                       capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(out):
        return None
    # Remove the picture this one replaces (only ever a file Homeroom made in data/covers).
    if isinstance(replace, str) and COVER_NAME.match(replace):
        try:
            os.remove(os.path.join(COVER_DIR, replace))
        except FileNotFoundError:
            pass
    return name


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=APP_DIR, **kw)

    def log_message(self, *a):
        pass

    # ---- helpers ----
    def send_json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def host_ok(self):
        return self.headers.get("Host", "") in ALLOWED_HOSTS

    def api_ok(self):
        return self.host_ok() and secrets.compare_digest(self.headers.get("X-Homeroom-Token", ""), TOKEN)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n < 0 or n > 20 * 1024 * 1024:
            raise ValueError("too large")
        return json.loads(self.rfile.read(n) or b"{}")

    # ---- routes ----
    def do_GET(self):
        global last_hit
        last_hit = time.time()
        if not self.host_ok():
            return self.send_error(403)
        path = self.path.split("?")[0]
        if path == "/api/ping":
            return self.send_json(200, {"ok": True})
        if path.startswith("/covers/"):
            name = path[len("/covers/"):]
            full = os.path.join(COVER_DIR, name)
            if not COVER_NAME.match(name) or not os.path.isfile(full):
                return self.send_error(404)
            with open(full, "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "image/jpeg")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "max-age=31536000, immutable")
            self.end_headers()
            return self.wfile.write(data)
        if path.startswith("/api/"):
            if not self.api_ok():
                return self.send_json(403, {"error": "Not allowed"})
            if path == "/api/data":
                if not os.path.exists(DATA_FILE):
                    return self.send_json(200, {"data": None, "rev": 0})
                with write_lock:
                    rev = current_rev()
                    with open(DATA_FILE, encoding="utf-8") as f:
                        data = json.load(f)
                return self.send_json(200, {"data": data, "rev": rev})
            if path == "/api/rev":
                return self.send_json(200, {"rev": current_rev()})
            return self.send_json(404, {"error": "Unknown"})
        if path in ("/", "/index.html"):
            boot = json.dumps({"token": TOKEN, "home": HOME}).replace("<", "\\u003c")
            with open(os.path.join(APP_DIR, "index.html"), encoding="utf-8") as f:
                html = f.read().replace(
                    "<!--HOMEROOM-->",
                    f'<script nonce="{NONCE}">window.HOMEROOM={boot};</script>',
                )
            body = html.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            return self.wfile.write(body)
        return super().do_GET()

    def end_headers(self):
        if not self.path.startswith(("/api/", "/covers/")):
            self.send_header("Cache-Control", "no-cache")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        super().end_headers()

    def list_directory(self, path):
        # No folder listings of the app's own files.
        self.send_error(404)
        return None

    def do_POST(self):
        global last_hit
        last_hit = time.time()
        if not self.api_ok():
            return self.send_json(403, {"error": "Not allowed"})
        path = self.path.split("?")[0]
        try:
            req = self.body()
        except Exception:
            return self.send_json(400, {"error": "Bad request"})

        if path == "/api/data":
            data = req.get("data")
            if not isinstance(data, dict) or not isinstance(data.get("contacts"), list):
                return self.send_json(400, {"error": "That doesn't look like Homeroom data"})
            with write_lock:
                # Someone else (like Claude) changed the file since this window loaded it.
                base = req.get("base")
                if base is not None and base != current_rev():
                    return self.send_json(409, {"error": "Homeroom was updated somewhere else"})
                os.makedirs(DATA_DIR, exist_ok=True)
                backup_today()
                tmp = DATA_FILE + ".tmp"
                with open(tmp, "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False, indent=1)
                os.replace(tmp, DATA_FILE)
                rev = current_rev()
            return self.send_json(200, {"ok": True, "rev": rev})

        if path in ("/api/open", "/api/reveal"):
            real = inside_home(req.get("path"))
            if not real or not os.path.exists(real):
                return self.send_json(404, {"error": "That file or folder isn't there anymore"})
            if path == "/api/open" and runnable(real):
                # Show it in Finder instead of running it.
                subprocess.Popen(["open", "-R", real])
                return self.send_json(200, {"ok": True, "revealed": True})
            args =["open", "-R", real] if path == "/api/reveal" else ["open", real]
            subprocess.Popen(args)
            return self.send_json(200, {"ok": True})

        if path == "/api/list":
            real = inside_home(req.get("path"))
            if not real or not os.path.isdir(real):
                return self.send_json(404, {"error": "That folder isn't there anymore"})
            items = []
            try:
                names = os.listdir(real)
            except PermissionError:
                return self.send_json(403, {"error": "macOS didn't allow Homeroom to read this folder"})
            for name in names:
                if name.startswith("."):
                    continue
                full = os.path.join(real, name)
                try:
                    st = os.stat(full)
                except OSError:
                    continue
                is_dir = os.path.isdir(full) and not name.endswith((".app", ".pages", ".key", ".numbers"))
                items.append({"name": name, "path": full, "dir": is_dir, "size": st.st_size, "modified": int(st.st_mtime)})
            items.sort(key=lambda x: (not x["dir"], x["name"].lower()))
            return self.send_json(200, {"path": real, "items": items[:500], "more": len(items) > 500})

        if path == "/api/cover":
            chosen = pick_image()
            if not chosen:
                return self.send_json(200, {"cancelled": True})
            name = save_cover(chosen, req.get("courseId", ""), req.get("replace", ""))
            if not name:
                return self.send_json(400, {"error": "Couldn't read that picture. Try a JPEG or PNG."})
            return self.send_json(200, {"file": name})

        if path == "/api/pick":
            kind = "folder" if req.get("kind") == "folder" else "file"
            chosen = pick(kind)
            if not chosen:
                return self.send_json(200, {"cancelled": True})
            real = inside_home(chosen)
            if not real:
                return self.send_json(400, {"error": "Choose something inside your home folder"})
            return self.send_json(200, {"path": real, "name": os.path.basename(real), "dir": os.path.isdir(real)})

        return self.send_json(404, {"error": "Unknown"})


def idle_watch(server):
    while True:
        time.sleep(300)
        if time.time() - last_hit > IDLE_EXIT_SECONDS:
            server.shutdown()
            return


if __name__ == "__main__":
    try:
        server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"Port {PORT} is busy. Homeroom may already be running.", file=sys.stderr)
        sys.exit(1)
    threading.Thread(target=idle_watch, args=(server,), daemon=True).start()
    print(f"Homeroom running at http://127.0.0.1:{PORT}/")
    server.serve_forever()
