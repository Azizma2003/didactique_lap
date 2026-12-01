"""Configuration centrale du backend DIDACTIC LAB."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("DIDACTIC_DATA_DIR", BASE_DIR / "data"))
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = Path(os.environ.get("DIDACTIC_DB_PATH", DATA_DIR / "didactic_lab.db"))
HOST = os.environ.get("DIDACTIC_BACKEND_HOST", "127.0.0.1")
PORT = int(os.environ.get("DIDACTIC_BACKEND_PORT", "8001"))

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("DIDACTIC_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

JOURNEY_STAGES = [
    "landing",
    "onboarding",
    "discovery",
    "style_1",
    "style_2",
    "style_3",
    "comparison",
    "assessment",
    "feedback",
    "report",
]
