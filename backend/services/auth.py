"""Authentification, hachage sécurisé et jetons signés pour DIDACTIC LAB."""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any, Dict, Optional, Tuple

_PROCESS_FALLBACK_SECRET = secrets.token_bytes(32)


def _get_signing_secret() -> bytes:
    env_secret = os.environ.get("DIDACTIC_SESSION_SECRET", "").strip()
    if env_secret:
        return env_secret.encode("utf-8")
    return _PROCESS_FALLBACK_SECRET


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32)
    return f"scrypt${salt.hex()}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    if not password or not stored_hash:
        return False
    parts = stored_hash.split("$")
    if len(parts) != 3 or parts[0] != "scrypt":
        return False
    try:
        salt = bytes.fromhex(parts[1])
        expected = bytes.fromhex(parts[2])
    except ValueError:
        return False
    actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=len(expected))
    return hmac.compare_digest(actual, expected)


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_token(claims: Dict[str, Any], ttl_seconds: int = 86400 * 7) -> str:
    payload = {
        **claims,
        "iat": int(time.time()),
        "exp": int(time.time()) + ttl_seconds,
    }
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8"))
    sig = hmac.new(_get_signing_secret(), payload_b64.encode("ascii"), hashlib.sha256).digest()
    return f"{payload_b64}.{_b64url_encode(sig)}"


def verify_token(auth_header: Optional[str]) -> Optional[Dict[str, Any]]:
    if not auth_header:
        return None
    parts = auth_header.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    if "." not in token:
        return None
    payload_b64, sig_b64 = token.split(".", 1)
    expected_sig = hmac.new(_get_signing_secret(), payload_b64.encode("ascii"), hashlib.sha256).digest()
    try:
        actual_sig = _b64url_decode(sig_b64)
    except Exception:
        return None
    if not hmac.compare_digest(actual_sig, expected_sig):
        return None
    try:
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        return None
    if not isinstance(payload, dict):
        return None
    exp = payload.get("exp")
    if not isinstance(exp, (int, float)) or exp < time.time():
        return None
    return payload


def get_env_teacher_credentials() -> Optional[Tuple[str, str]]:
    username = os.environ.get("TEACHER_USERNAME", "").strip()
    password = os.environ.get("TEACHER_PASSWORD", "")
    if username and password:
        return username, password
    return None


def get_teacher_auth_status(conn) -> Dict[str, Any]:
    env_creds = get_env_teacher_credentials()
    if env_creds:
        return {"configured": True, "mode": "env"}
    row = conn.execute("SELECT username FROM teacher_account WHERE id = 1").fetchone()
    if row:
        return {"configured": True, "mode": "database"}
    return {"configured": False, "mode": "setup_required"}
