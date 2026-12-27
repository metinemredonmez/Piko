"""Loopback-only JSON service. No external network, persisted payload or push provider."""
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from engine import Engine


MAX_BODY = 512 * 1024


def invalid_number(_):
    raise ValueError("JSON sayıları sonlu olmalı.")


class Handler(BaseHTTPRequestHandler):
    server_version = "PikoAI/1"
    sys_version = ""

    def setup(self):
        super().setup()
        self.connection.settimeout(5)

    def log_message(self, *args):
        # Avoid logging request paths or user-supplied text.
        pass

    def respond(self, status, data):
        body = json.dumps(data, ensure_ascii=False, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/health":
            self.respond(200, {"ok": True, "service": "piko-ai", "mode": "local", "version": "1"})
        else:
            self.respond(404, {"error": "Yol bulunamadı."})

    def do_POST(self):
        route = self.server.routes.get(self.path)
        if route is None:
            return self.respond(404, {"error": "Yol bulunamadı."})
        if self.headers.get_content_type() != "application/json":
            return self.respond(415, {"error": "Content-Type application/json gerekli."})
        if "Transfer-Encoding" in self.headers or len(self.headers.get_all("Content-Length", [])) != 1:
            return self.respond(400, {"error": "Tek bir Content-Length alanı gerekli."})
        try:
            length = int(self.headers["Content-Length"])
            if length < 1:
                raise ValueError()
            if length > MAX_BODY:
                return self.respond(413, {"error": "İstek 512 KiB sınırını aşıyor."})
            data = json.loads(self.rfile.read(length).decode("utf-8"), parse_constant=invalid_number)
        except (ValueError, RecursionError):
            return self.respond(400, {"error": "Geçerli bir UTF-8 JSON iletin."})
        except TimeoutError:
            return self.respond(408, {"error": "İstek zaman aşımına uğradı."})
        if not isinstance(data, dict):
            return self.respond(400, {"error": "JSON nesnesi gerekli."})
        try:
            result = route(data)
            self.respond(200, result)
        except ValueError as exc:
            self.respond(400, {"error": str(exc)})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception:
            self.respond(500, {"error": "Yerel analiz tamamlanamadı."})


def make_server(port=8100):
    engine = Engine()
    httpd = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    httpd.routes = {"/match": engine.matcher.match, "/rank": engine.rank, "/draft": engine.draft}
    return httpd


if __name__ == "__main__":
    with make_server(int(os.getenv("PIKO_AI_PORT", "8100"))) as httpd:
        print(f"Piko AI · http://127.0.0.1:{httpd.server_port}", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
