#!/usr/bin/env python3
"""Lightweight static + local state server for HearthHub on Raspberry Pi 4.

- Serves built dist/ files with no-store on index.html so DashCast always picks up updates.
- Provides a strict-allowlist /api/radio-meta endpoint for HTTP/non-CORS streams (TORi).
- Persists HearthHub state (preferences, events, notes, timers) atomically to disk at
  <data-dir>/hearthhub-state.json so data survives Hub cache clears and syncs across devices.
"""

import argparse
import functools
import http.server
import json
import os
import socketserver
import threading
import time
import urllib.parse
import urllib.request

METADATA_SOURCES = {
    "telugu-one": "http://173.203.133.187:9700/stats?json=1",
}

MAX_STATE_BYTES = 1_048_576  # 1 MB safety limit
ALLOWED_STATE_KEYS = {"preferences", "events", "notes", "timers"}
STATE_LOCK = threading.Lock()


def read_state_file(state_path: str) -> dict:
    with STATE_LOCK:
        if not os.path.exists(state_path):
            return {}
        try:
            with open(state_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}


def write_state_file(state_path: str, payload: dict) -> int:
    clean = {k: payload[k] for k in ALLOWED_STATE_KEYS if k in payload}
    updated_at = int(time.time() * 1000)
    clean["updatedAt"] = updated_at

    parent = os.path.dirname(os.path.abspath(state_path))
    os.makedirs(parent, exist_ok=True)
    tmp_path = f"{state_path}.tmp"

    with STATE_LOCK:
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(clean, f, ensure_ascii=False)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp_path, state_path)

    return updated_at


class HearthHubHandler(http.server.SimpleHTTPRequestHandler):
    state_path: str = "data/hearthhub-state.json"

    def end_headers(self):
        path = urllib.parse.urlsplit(self.path).path
        if path.startswith("/assets/"):
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        elif not path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path == "/api/radio-meta":
            self._handle_radio_meta(parsed.query)
            return
        if parsed.path == "/api/state":
            data = read_state_file(self.state_path)
            self._send_json(200, data)
            return
        super().do_GET()

    def do_POST(self):
        self._handle_write_state()

    def do_PUT(self):
        self._handle_write_state()

    def _handle_write_state(self):
        parsed = urllib.parse.urlsplit(self.path)
        if parsed.path != "/api/state":
            self._send_json(404, {"error": "not found"})
            return

        try:
            content_length = int(self.headers.get("Content-Length") or "0")
        except ValueError:
            self._send_json(400, {"error": "invalid content-length"})
            return

        if content_length <= 0 or content_length > MAX_STATE_BYTES:
            self._send_json(413, {"error": "payload size out of range"})
            return

        try:
            raw = self.rfile.read(content_length)
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "invalid json"})
            return

        if not isinstance(payload, dict):
            self._send_json(400, {"error": "expected json object"})
            return

        try:
            updated_at = write_state_file(self.state_path, payload)
            self._send_json(200, {"ok": True, "updatedAt": updated_at})
        except Exception:
            self._send_json(500, {"error": "failed to write state"})

    def _handle_radio_meta(self, query_str: str):
        params = urllib.parse.parse_qs(query_str)
        station_id = (params.get("id") or [""])[0]
        target_url = METADATA_SOURCES.get(station_id)
        if not target_url:
            self._send_json(404, {"error": "unknown station"})
            return

        try:
            req = urllib.request.Request(
                target_url,
                headers={"User-Agent": "HearthHub-Pi/1.0"},
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                payload = json.loads(resp.read().decode("utf-8", errors="ignore"))
            song_title = str(payload.get("songtitle") or "").strip()
            self._send_json(200, {"title": song_title})
        except Exception:
            self._send_json(502, {"title": ""})

    def _send_json(self, status: int, body: dict):
        encoded = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def log_message(self, format, *args):
        # Keep systemd journal quiet
        return


class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--bind", default="0.0.0.0")
    parser.add_argument("--directory", default="dist")
    parser.add_argument("--data-dir", default="data")
    args = parser.parse_args()

    os.makedirs(args.data_dir, exist_ok=True)
    state_path = os.path.join(args.data_dir, "hearthhub-state.json")

    handler_cls = type(
        "ConfiguredHearthHubHandler",
        (HearthHubHandler,),
        {"state_path": state_path},
    )
    handler = functools.partial(handler_cls, directory=args.directory)

    with ReusableTCPServer((args.bind, args.port), handler) as httpd:
        print(f"[HearthHub] Serving {args.directory} at http://{args.bind}:{args.port} (state: {state_path})")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
