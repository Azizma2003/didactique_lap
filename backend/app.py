"""Point d'entrée du serveur HTTP Python 3.11+ DIDACTIC LAB."""
import json
import logging
import mimetypes
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Optional

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.config import ALLOWED_ORIGINS, HOST, PORT
from backend.database.db import init_db
from backend.routes.api import handle_api_request

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("didactic_lab")

DIST_DIR = ROOT_DIR / "dist"


class DidacticLabHandler(BaseHTTPRequestHandler):
    server_version = "DidacticLabPython/1.0"

    def log_message(self, format: str, *args) -> None:
        logger.info("%s - %s", self.address_string(), format % args)

    def _send_cors_headers(self) -> None:
        origin = self.headers.get("Origin", "")
        if origin and (not ALLOWED_ORIGINS or origin in ALLOWED_ORIGINS):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        elif not origin:
            pass
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")

    def _read_json_body(self) -> Optional[dict]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        if length > 1_000_000:
            raise ValueError("Corps de requête trop volumineux.")
        raw = self.rfile.read(length).decode("utf-8")
        if not raw.strip():
            return {}
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError("Le corps JSON doit être un objet.")
        return data

    def _dispatch_api(self, method: str) -> None:
        body = None
        if method == "POST":
            try:
                body = self._read_json_body()
            except Exception as exc:
                self._write_json(400, {"error": f"JSON invalide : {exc}"})
                return

        req_headers = {k: v for k, v in self.headers.items()}
        status, result, content_type = handle_api_request(method, self.path, body, headers=req_headers)
        if content_type and isinstance(result, str):
            encoded = result.encode("utf-8")
            self.send_response(status)
            self._send_cors_headers()
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Disposition", 'attachment; filename="didactic_lab_export.csv"')
            self.send_header("Content-Length", str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)
            return

        self._write_json(status, result)

    def _write_json(self, status: int, payload: object) -> None:
        encoded = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def _serve_static(self) -> None:
        if not DIST_DIR.exists():
            self._write_json(404, {"error": "Build frontend introuvable. Lancez npm run build ou utilisez Vite."})
            return

        req_path = self.path.split("?", 1)[0].lstrip("/") or "index.html"
        target = (DIST_DIR / req_path).resolve()
        if not str(target).startswith(str(DIST_DIR.resolve())) or not target.is_file():
            target = DIST_DIR / "index.html"

        mime, _ = mimetypes.guess_type(str(target))
        content = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:
        if self.path.startswith("/api/"):
            self._dispatch_api("GET")
        else:
            self._serve_static()

    def do_POST(self) -> None:
        if self.path.startswith("/api/"):
            self._dispatch_api("POST")
        else:
            self._write_json(405, {"error": "Méthode non autorisée."})


def create_server(host: str = HOST, port: int = PORT) -> ThreadingHTTPServer:
    init_db()
    return ThreadingHTTPServer((host, port), DidacticLabHandler)


def main() -> None:
    server = create_server()
    logger.info("Backend Python DIDACTIC LAB démarré sur http://%s:%s", HOST, PORT)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        logger.info("Arrêt du backend DIDACTIC LAB.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
