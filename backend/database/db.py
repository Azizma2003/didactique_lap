"""Gestionnaire SQLite thread-safe avec requêtes paramétrées."""
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator, Optional

from backend.config import DB_PATH

SCHEMA_PATH = Path(__file__).resolve().parent / "schema.sql"

DEFAULT_ACTIVITIES = [
    ("intro_problem", "Découverte du problème algorithmique", None, "Comprendre le besoin d'automatiser la répétition en algorithmique."),
    ("style_1_demo", "Style 1 — Démonstration magistrale", 1, "Découverte structurée de la boucle FOR via l'explication et le simulateur."),
    ("style_2_guided", "Style 2 — Questionnement guidé", 2, "Construction progressive de la notion de boucle FOR en 10 questions guidées."),
    ("style_3_autonomous", "Style 3 — Recherche autonome", 3, "Résolution autonome d'un défi Python sur les nombres pairs de 2 à 10."),
    ("comparison", "Comparaison des trois styles", None, "Mise en perspective pédagogique et personnelle des trois expériences."),
    ("final_assessment", "Évaluation finale", None, "Test de maîtrise de la boucle FOR en 15 questions variées."),
    ("experience_feedback", "Évaluation de l'expérience", None, "Questionnaire de recherche sur la perception des trois styles didactiques."),
    ("learning_report", "Bilan personnalisé", None, "Synthèse complète et exportable du parcours d'apprentissage."),
]


def get_connection(db_path: Optional[Path] = None) -> sqlite3.Connection:
    target = Path(db_path or DB_PATH)
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


@contextmanager
def db_session(db_path: Optional[Path] = None) -> Iterator[sqlite3.Connection]:
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: Optional[Path] = None) -> None:
    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    with db_session(db_path) as conn:
        conn.executescript(schema_sql)
        cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(learners)").fetchall()
        }
        if "first_name" not in cols:
            conn.execute("ALTER TABLE learners ADD COLUMN first_name TEXT NOT NULL DEFAULT ''")
        if "last_name" not in cols:
            conn.execute("ALTER TABLE learners ADD COLUMN last_name TEXT NOT NULL DEFAULT ''")
        if "password_hash" not in cols:
            conn.execute("ALTER TABLE learners ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''")
        for code, title, style_number, description in DEFAULT_ACTIVITIES:
            conn.execute(
                """
                INSERT INTO activities (code, title, style_number, description)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(code) DO UPDATE SET
                    title = excluded.title,
                    style_number = excluded.style_number,
                    description = excluded.description
                """,
                (code, title, style_number, description),
            )
