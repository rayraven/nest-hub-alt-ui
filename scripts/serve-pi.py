#!/usr/bin/env python3
"""Lightweight static server for HearthHub on Raspberry Pi 4.

- Serves built dist/ files with no-store on index.html so DashCast always picks up updates.
- Provides a tiny strict-allowlist /api/radio-meta endpoint for HTTP/non-CORS streams (TORi).
"""

import argparse
import functools
import http.server
import json
import socketserver
import urllib.parse
import urllib.request

METADATA_SOURCES = {
    "telugu-one": "http://173.203.133.187:9700/stats?json=1",
}


class HearthHubHandler(http.server.SimpleHTTPRequestHandler):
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
        super().do_GET()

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
        encoded = json.dumps(body).encode("utf-8")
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
    args = parser.parse_args()

    handler = functools.partial(HearthHubHandler, directory=args.directory)
    with ReusableTCPServer((args.bind, args.port), handler) as httpd:
        print(f"[HearthHub] Serving {args.directory} at http://{args.bind}:{args.port}")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
