import json
import mimetypes
import os
import socket
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse


HOST = "0.0.0.0"
PORT = 4173
DB_FILE = "kasir_serbaguna.db"


def init_db():
    with sqlite3.connect(DB_FILE) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS app_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                payload TEXT NOT NULL,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO app_state (id, payload)
            VALUES (1, '{}')
            """
        )


def read_state():
    with sqlite3.connect(DB_FILE) as conn:
        row = conn.execute("SELECT payload FROM app_state WHERE id = 1").fetchone()
    return json.loads(row[0] if row else "{}")


def write_state(payload):
    with sqlite3.connect(DB_FILE) as conn:
        conn.execute(
            """
            UPDATE app_state
            SET payload = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = 1
            """,
            (json.dumps(payload, ensure_ascii=False),),
        )


def get_lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("8.8.8.8", 80))
            return sock.getsockname()[0]
    except OSError:
        return "IP-KOMPUTER"


class KasirHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/state":
            self.send_json(read_state())
            return
        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/state":
            self.send_error(404, "API endpoint not found")
            return

        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8")
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            self.send_error(400, "Invalid JSON")
            return

        write_state(payload)
        self.send_json({"ok": True})

    def send_json(self, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def guess_type(self, path):
        if path.endswith(".webmanifest"):
            return "application/manifest+json"
        return mimetypes.guess_type(path)[0] or "application/octet-stream"


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), KasirHandler)
    print(f"Kasir Serbaguna berjalan di http://localhost:{PORT}")
    print(f"Akses dari HP/komputer lain satu WiFi: http://{get_lan_ip()}:{PORT}")
    print(f"Database: {os.path.abspath(DB_FILE)}")
    server.serve_forever()
