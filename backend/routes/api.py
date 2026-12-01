"""Routeur API REST et logique métier pour DIDACTIC LAB."""
import csv
import hmac
import io
import json
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import parse_qs, urlparse

from backend.config import JOURNEY_STAGES
from backend.database.db import db_session
from backend.services.ast_validator import (
    validate_even_numbers_code,
    validate_sum_even_code,
    validate_sum_squares_code,
)
from backend.services.auth import (
    create_token,
    get_env_teacher_credentials,
    get_teacher_auth_status,
    hash_password,
    verify_password,
    verify_token,
)
from backend.services.curriculum import (
    FINAL_ASSESSMENT_QUESTIONS,
    INTRO_OPTIONS,
    STYLE_1_QUIZ,
    STYLE_2_QUESTIONS,
    evaluate_style_2_question,
)
from backend.services.style2_socratic import (
    SOCRATIC_STEPS_CATALOG,
    evaluate_socratic_step,
)


class ApiError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _normalize_learner_code(raw: str) -> str:
    cleaned = re.sub(r"\s+", " ", (raw or "").strip())
    if not cleaned or len(cleaned) > 80:
        raise ApiError("Veuillez saisir un prénom ou identifiant valide (1 à 80 caractères).", 400)
    return cleaned.lower()


def _clean_name_part(raw: Any, label: str) -> str:
    cleaned = re.sub(r"\s+", " ", str(raw or "").strip())
    if not cleaned or len(cleaned) > 40:
        raise ApiError(f"Veuillez saisir un {label} valide (1 à 40 caractères).", 400)
    return cleaned


def _extract_auth_header(headers: Optional[Dict[str, str]]) -> Optional[str]:
    if not headers:
        return None
    for k, v in headers.items():
        if k.lower() == "authorization":
            return v
    return None


def _require_teacher(headers: Optional[Dict[str, str]]) -> Dict[str, Any]:
    claims = verify_token(_extract_auth_header(headers))
    if not claims or claims.get("role") != "teacher":
        raise ApiError("Accès réservé à l'enseignant. Veuillez vous connecter.", 401)
    return claims


def _require_learner_or_teacher(
    headers: Optional[Dict[str, str]],
    learner_id: int,
    conn=None,
    session_id: Optional[int] = None,
) -> Dict[str, Any]:
    claims = verify_token(_extract_auth_header(headers))
    if not claims:
        raise ApiError("Session expirée ou non authentifiée. Veuillez vous reconnecter.", 401)
    role = claims.get("role")
    if role == "teacher":
        return claims
    if role == "learner" and int(claims.get("learner_id", 0)) == int(learner_id):
        if conn is not None and session_id is not None and session_id > 0:
            row = conn.execute(
                "SELECT learner_id FROM learning_sessions WHERE id = ?",
                (session_id,),
            ).fetchone()
            if not row or int(row["learner_id"]) != int(learner_id):
                raise ApiError("Session non autorisée pour ce compte étudiant.", 403)
        return claims
    raise ApiError("Accès refusé à ce compte étudiant.", 403)


def _parse_json_safe(raw: Optional[str], default: Any) -> Any:
    if not raw:
        return default
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return default


def _build_learner_state(conn, learner_id: int) -> Dict[str, Any]:
    learner = conn.execute(
        """
        SELECT id, learner_code, first_name, last_name, display_name, created_at, last_active_at
        FROM learners WHERE id = ?
        """,
        (learner_id,),
    ).fetchone()
    if not learner:
        raise ApiError("Apprenant introuvable.", 404)

    session = conn.execute(
        """
        SELECT id, current_stage, completed_stages_json, intro_choice, intro_correct,
               started_at, updated_at, completed_at
        FROM learning_sessions
        WHERE learner_id = ?
        ORDER BY id DESC
        LIMIT 1
        """,
        (learner_id,),
    ).fetchone()

    if not session:
        cur = conn.execute(
            "INSERT INTO learning_sessions (learner_id, current_stage, completed_stages_json) VALUES (?, 'onboarding', '[]')",
            (learner_id,),
        )
        session_id = cur.lastrowid
        session = conn.execute(
            """
            SELECT id, current_stage, completed_stages_json, intro_choice, intro_correct,
                   started_at, updated_at, completed_at
            FROM learning_sessions WHERE id = ?
            """,
            (session_id,),
        ).fetchone()

    styles_rows = conn.execute(
        """
        SELECT style_number, completed, score, max_score, duration_seconds,
               attempts_count, hints_used, reflection_text, metadata_json, completed_at
        FROM style_experiences
        WHERE session_id = ?
        ORDER BY style_number ASC
        """,
        (session["id"],),
    ).fetchall()

    styles: Dict[str, Any] = {}
    for row in styles_rows:
        styles[str(row["style_number"])] = {
            "style_number": row["style_number"],
            "completed": bool(row["completed"]),
            "score": row["score"],
            "max_score": row["max_score"],
            "duration_seconds": row["duration_seconds"],
            "attempts_count": row["attempts_count"],
            "hints_used": row["hints_used"],
            "reflection_text": row["reflection_text"] or "",
            "metadata": _parse_json_safe(row["metadata_json"], {}),
            "completed_at": row["completed_at"],
        }

    style2_attempts = conn.execute(
        """
        SELECT question_key, submitted_answer, is_correct, hint_used, attempt_number, created_at
        FROM attempts
        WHERE session_id = ? AND activity_code = 'style_2_guided'
        ORDER BY id ASC
        """,
        (session["id"],),
    ).fetchall()

    style3_attempts = conn.execute(
        """
        SELECT question_key, submitted_answer, is_correct, hint_used, attempt_number, created_at
        FROM attempts
        WHERE session_id = ? AND activity_code = 'style_3_autonomous'
        ORDER BY id ASC
        """,
        (session["id"],),
    ).fetchall()

    latest_assessment = conn.execute(
        """
        SELECT id, score, total_questions, percentage, correct_count, incorrect_count,
               duration_seconds, created_at
        FROM final_assessments
        WHERE session_id = ?
        ORDER BY id DESC
        LIMIT 1
        """,
        (session["id"],),
    ).fetchone()

    assessment_data = None
    if latest_assessment:
        answers_rows = conn.execute(
            """
            SELECT question_index, question_text, selected_answer, correct_answer, is_correct
            FROM quiz_answers
            WHERE assessment_id = ?
            ORDER BY question_index ASC
            """,
            (latest_assessment["id"],),
        ).fetchall()
        assessment_data = {
            "id": latest_assessment["id"],
            "score": latest_assessment["score"],
            "total_questions": latest_assessment["total_questions"],
            "percentage": latest_assessment["percentage"],
            "correct_count": latest_assessment["correct_count"],
            "incorrect_count": latest_assessment["incorrect_count"],
            "duration_seconds": latest_assessment["duration_seconds"],
            "created_at": latest_assessment["created_at"],
            "answers": [dict(r) for r in answers_rows],
        }

    feedback_row = conn.execute(
        """
        SELECT ratings_json, easiest_style, most_active_style, most_autonomous_style,
               preferred_style, why_preferred, comment, created_at
        FROM experience_feedback
        WHERE session_id = ?
        """,
        (session["id"],),
    ).fetchone()

    feedback_data = None
    if feedback_row:
        feedback_data = {
            "ratings": _parse_json_safe(feedback_row["ratings_json"], {}),
            "easiest_style": feedback_row["easiest_style"],
            "most_active_style": feedback_row["most_active_style"],
            "most_autonomous_style": feedback_row["most_autonomous_style"],
            "preferred_style": feedback_row["preferred_style"],
            "why_preferred": feedback_row["why_preferred"],
            "comment": feedback_row["comment"] or "",
            "created_at": feedback_row["created_at"],
        }

    report_row = conn.execute(
        "SELECT report_json, generated_at FROM learning_reports WHERE session_id = ?",
        (session["id"],),
    ).fetchone()

    return {
        "learner": dict(learner),
        "session": {
            "id": session["id"],
            "current_stage": session["current_stage"],
            "completed_stages": _parse_json_safe(session["completed_stages_json"], []),
            "intro_choice": session["intro_choice"],
            "intro_correct": bool(session["intro_correct"]),
            "started_at": session["started_at"],
            "updated_at": session["updated_at"],
            "completed_at": session["completed_at"],
        },
        "styles": styles,
        "style_2_attempts": [dict(r) for r in style2_attempts],
        "style_3_attempts": [dict(r) for r in style3_attempts],
        "assessment": assessment_data,
        "feedback": feedback_data,
        "report": _parse_json_safe(report_row["report_json"], None) if report_row else None,
    }


def _mark_stage_completed(conn, session_id: int, completed_stage: str, next_stage: Optional[str] = None) -> None:
    row = conn.execute(
        "SELECT current_stage, completed_stages_json FROM learning_sessions WHERE id = ?",
        (session_id,),
    ).fetchone()
    if not row:
        raise ApiError("Session introuvable.", 404)
    completed = _parse_json_safe(row["completed_stages_json"], [])
    if completed_stage not in completed:
        completed.append(completed_stage)
    target_stage = next_stage if next_stage in JOURNEY_STAGES else row["current_stage"]
    is_finished = "report" in completed
    conn.execute(
        """
        UPDATE learning_sessions
        SET completed_stages_json = ?,
            current_stage = ?,
            updated_at = datetime('now'),
            completed_at = CASE WHEN ? = 1 AND completed_at IS NULL THEN datetime('now') ELSE completed_at END
        WHERE id = ?
        """,
        (json.dumps(completed), target_stage, 1 if is_finished else 0, session_id),
    )


def _generate_and_save_report(conn, learner_id: int, session_id: int) -> Dict[str, Any]:
    state = _build_learner_state(conn, learner_id)
    completed_stages = state["session"]["completed_stages"]
    required_stages = ["onboarding", "discovery", "style_1", "style_2", "style_3", "comparison", "assessment", "feedback"]
    completed_count = sum(1 for st in required_stages if st in completed_stages)
    progress_pct = round((completed_count / len(required_stages)) * 100)

    report = {
        "learner_name": state["learner"]["display_name"],
        "learner_code": state["learner"]["learner_code"],
        "generated_at": state["session"]["updated_at"],
        "progress_percentage": progress_pct,
        "completed_stages": completed_stages,
        "styles": state["styles"],
        "assessment": state["assessment"],
        "feedback": state["feedback"],
    }

    conn.execute(
        """
        INSERT INTO learning_reports (learner_id, session_id, report_json, generated_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(session_id) DO UPDATE SET
            report_json = excluded.report_json,
            generated_at = datetime('now')
        """,
        (learner_id, session_id, json.dumps(report, ensure_ascii=False)),
    )
    _mark_stage_completed(conn, session_id, "report", "report")
    return report


def handle_api_request(
    method: str,
    raw_path: str,
    body: Optional[Dict[str, Any]] = None,
    db_path: Optional[Path] = None,
    headers: Optional[Dict[str, str]] = None,
) -> Tuple[int, Any, Optional[str]]:
    """Dispatche les requêtes REST vers SQLite. Retourne (status_code, payload, content_type_override)."""
    parsed = urlparse(raw_path)
    path = parsed.path.rstrip("/") or "/"
    query = parse_qs(parsed.query)
    payload = body or {}

    try:
        if method == "GET" and path == "/api/health":
            with db_session(db_path) as conn:
                conn.execute("SELECT 1").fetchone()
            return 200, {"status": "ok", "database": "sqlite"}, None

        if method == "GET" and path == "/api/curriculum":
            safe_style2 = [
                {
                    k: v
                    for k, v in q.items()
                    if k not in ("correct", "correct_values", "accepted_keywords")
                }
                for q in STYLE_2_QUESTIONS
            ]
            safe_assessment = [
                {k: v for k, v in q.items() if k not in ("correct_index", "explanation")}
                for q in FINAL_ASSESSMENT_QUESTIONS
            ]
            safe_style1 = [
                {k: v for k, v in q.items() if k not in ("correct_index", "explanation")}
                for q in STYLE_1_QUIZ
            ]
            return 200, {
                "style_1_quiz": safe_style1,
                "style_2_questions": safe_style2,
                "final_assessment": safe_assessment,
            }, None

        if method == "POST" and path == "/api/learners":
            mode = str(payload.get("mode", "auto")).strip().lower()
            has_split_names = ("first_name" in payload) or ("last_name" in payload)
            password = str(payload.get("password", ""))

            if has_split_names:
                first_name = _clean_name_part(payload.get("first_name", ""), "nom personnel")
                last_name = _clean_name_part(payload.get("last_name", ""), "nom de famille")
                raw_name = f"{first_name} {last_name}"
                learner_code = f"{last_name.lower()}::{first_name.lower()}"
                if mode == "register" and len(password) < 4:
                    raise ApiError("Le mot de passe doit contenir au moins 4 caractères.", 400)
                if mode == "login" and not password:
                    raise ApiError("Veuillez saisir votre mot de passe.", 400)
                if mode == "auto" and not password:
                    raise ApiError("Veuillez saisir un mot de passe (minimum 4 caractères).", 400)
            else:
                raw_name = str(payload.get("display_name", "")).strip()
                if not raw_name or len(raw_name) > 80:
                    raise ApiError("Veuillez saisir votre prénom ou identifiant (1 à 80 caractères).", 400)
                parts = raw_name.split(None, 1)
                first_name = parts[0]
                last_name = parts[1] if len(parts) > 1 else ""
                learner_code = _normalize_learner_code(raw_name)

            with db_session(db_path) as conn:
                existing = conn.execute(
                    "SELECT id, password_hash FROM learners WHERE learner_code = ?",
                    (learner_code,),
                ).fetchone()

                if mode == "register" and existing:
                    raise ApiError(
                        "Un compte étudiant existe déjà avec ce nom de famille et ce nom personnel. Utilisez « Se connecter ».",
                        409,
                    )
                if mode == "login" and not existing:
                    raise ApiError("Nom de famille, nom personnel ou mot de passe incorrect.", 401)

                if existing:
                    stored_hash = existing["password_hash"] or ""
                    if stored_hash:
                        if not verify_password(password, stored_hash):
                            raise ApiError("Nom de famille, nom personnel ou mot de passe incorrect.", 401)
                    elif mode == "login":
                        raise ApiError("Ce compte ne dispose pas encore de mot de passe valide.", 401)
                    elif password:
                        conn.execute(
                            "UPDATE learners SET password_hash = ?, first_name = ?, last_name = ? WHERE id = ?",
                            (hash_password(password), first_name, last_name, existing["id"]),
                        )

                    learner_id = existing["id"]
                    conn.execute(
                        "UPDATE learners SET last_active_at = datetime('now') WHERE id = ?",
                        (learner_id,),
                    )
                    resumed = True
                else:
                    pw_hash = hash_password(password) if password else ""
                    cur = conn.execute(
                        """
                        INSERT INTO learners (learner_code, first_name, last_name, display_name, password_hash)
                        VALUES (?, ?, ?, ?, ?)
                        """,
                        (learner_code, first_name, last_name, raw_name, pw_hash),
                    )
                    learner_id = cur.lastrowid
                    conn.execute(
                        "INSERT INTO learning_sessions (learner_id, current_stage, completed_stages_json) VALUES (?, 'discovery', '[\"onboarding\"]')",
                        (learner_id,),
                    )
                    resumed = False

                state = _build_learner_state(conn, learner_id)
                if not resumed:
                    _mark_stage_completed(conn, state["session"]["id"], "onboarding", "discovery")
                    state = _build_learner_state(conn, learner_id)

                token = create_token({
                    "role": "learner",
                    "learner_id": learner_id,
                    "display_name": state["learner"]["display_name"],
                })
                return 200 if resumed else 201, {"resumed": resumed, "token": token, **state}, None

        m_state = re.fullmatch(r"/api/learners/(\d+)/state", path)
        if method == "GET" and m_state:
            learner_id = int(m_state.group(1))
            _require_learner_or_teacher(headers, learner_id)
            with db_session(db_path) as conn:
                state = _build_learner_state(conn, learner_id)
            return 200, state, None

        m_prog = re.fullmatch(r"/api/sessions/(\d+)/progress", path)
        if method == "POST" and m_prog:
            session_id = int(m_prog.group(1))
            stage = payload.get("current_stage")
            if stage not in JOURNEY_STAGES:
                raise ApiError("Étape de parcours invalide.", 400)
            completed_stage = payload.get("completed_stage")
            with db_session(db_path) as conn:
                row = conn.execute("SELECT learner_id FROM learning_sessions WHERE id = ?", (session_id,)).fetchone()
                if not row:
                    raise ApiError("Session introuvable.", 404)
                _require_learner_or_teacher(headers, row["learner_id"], conn, session_id)
                if completed_stage and completed_stage in JOURNEY_STAGES:
                    _mark_stage_completed(conn, session_id, completed_stage, stage)
                else:
                    conn.execute(
                        "UPDATE learning_sessions SET current_stage = ?, updated_at = datetime('now') WHERE id = ?",
                        (stage, session_id),
                    )
                return 200, _build_learner_state(conn, row["learner_id"]), None

        if method == "POST" and path == "/api/activities/intro":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            choice = str(payload.get("choice", ""))
            if choice not in INTRO_OPTIONS:
                raise ApiError("Choix de réponse invalide.", 400)
            info = INTRO_OPTIONS[choice]
            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                conn.execute(
                    """
                    INSERT INTO attempts (learner_id, session_id, activity_code, question_key, submitted_answer, is_correct, hint_used, attempt_number)
                    VALUES (?, ?, 'intro_problem', 'intro_q1', ?, ?, 0, 1)
                    """,
                    (learner_id, session_id, choice, 1 if info["correct"] else 0),
                )
                conn.execute(
                    "UPDATE learning_sessions SET intro_choice = ?, intro_correct = ?, updated_at = datetime('now') WHERE id = ?",
                    (choice, 1 if info["correct"] else 0, session_id),
                )
                if info["correct"]:
                    _mark_stage_completed(conn, session_id, "discovery", "style_1")
                return 200, {
                    "correct": info["correct"],
                    "feedback": info["feedback"],
                    "state": _build_learner_state(conn, learner_id),
                }, None

        if method == "POST" and path == "/api/styles/1/progress":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            if not learner_id or not session_id:
                raise ApiError("Identifiant apprenant ou session manquant.", 400)
            current_step = max(1, min(9, int(payload.get("current_step", 1))))
            highest_step = max(current_step, min(9, int(payload.get("highest_step", current_step))))
            completed_steps = payload.get("completed_steps", [])
            tokens_explored = payload.get("tokens_explored", [])
            mini_checks = payload.get("mini_checks", {})
            duration_seconds = max(0, int(payload.get("duration_seconds", 0)))

            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                existing_row = conn.execute(
                    "SELECT metadata_json, completed FROM style_experiences WHERE session_id = ? AND style_number = 1",
                    (session_id,),
                ).fetchone()
                prev_meta = _parse_json_safe(existing_row["metadata_json"], {}) if existing_row else {}
                merged_meta = {
                    **prev_meta,
                    "current_step": current_step,
                    "highest_step": max(int(prev_meta.get("highest_step", 1)), highest_step),
                    "completed_steps": completed_steps if isinstance(completed_steps, list) else prev_meta.get("completed_steps", []),
                    "tokens_explored": tokens_explored if isinstance(tokens_explored, list) else prev_meta.get("tokens_explored", []),
                    "mini_checks": mini_checks if isinstance(mini_checks, dict) else prev_meta.get("mini_checks", {}),
                }
                conn.execute(
                    """
                    INSERT INTO style_experiences (
                        learner_id, session_id, style_number, completed, score, max_score,
                        duration_seconds, attempts_count, hints_used, reflection_text, metadata_json
                    ) VALUES (?, ?, 1, 0, 0, 100, ?, 0, 0, '', ?)
                    ON CONFLICT(session_id, style_number) DO UPDATE SET
                        duration_seconds = CASE
                            WHEN style_experiences.completed = 1 THEN style_experiences.duration_seconds
                            ELSE MAX(style_experiences.duration_seconds, excluded.duration_seconds)
                        END,
                        metadata_json = excluded.metadata_json
                    """,
                    (learner_id, session_id, duration_seconds, json.dumps(merged_meta, ensure_ascii=False)),
                )
                return 200, {"saved": True, "state": _build_learner_state(conn, learner_id)}, None

        if method == "POST" and path == "/api/styles/1/complete":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            answers = payload.get("answers", {})
            challenge_results = payload.get("challenge_results")
            duration_seconds = max(0, int(payload.get("duration_seconds", 0)))
            tokens_explored = payload.get("tokens_explored", [])

            correct_count = 0
            details = []
            attempt_rows = []

            if isinstance(challenge_results, dict) and len(challenge_results) > 0:
                challenge_keys = ["mq_1", "mq_2", "mq_3", "mq_4", "mq_5"]
                total_items = len(challenge_keys)
                for key in challenge_keys:
                    is_ok = bool(challenge_results.get(key, False))
                    if is_ok:
                        correct_count += 1
                    details.append({
                        "id": key,
                        "is_correct": is_ok,
                        "correct_index": 0,
                        "explanation": "",
                    })
                    attempt_rows.append((key, "ok" if is_ok else "err", 1 if is_ok else 0))
            else:
                total_items = len(STYLE_1_QUIZ)
                for q in STYLE_1_QUIZ:
                    chosen = answers.get(q["id"])
                    is_ok = chosen == q["correct_index"]
                    if is_ok:
                        correct_count += 1
                    details.append({
                        "id": q["id"],
                        "is_correct": is_ok,
                        "correct_index": q["correct_index"],
                        "explanation": q["explanation"],
                    })
                    attempt_rows.append((q["id"], str(answers.get(q["id"], "")), 1 if is_ok else 0))

            score_pct = round((correct_count / max(1, total_items)) * 100, 1)
            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                existing_row = conn.execute(
                    "SELECT metadata_json FROM style_experiences WHERE session_id = ? AND style_number = 1",
                    (session_id,),
                ).fetchone()
                prev_meta = _parse_json_safe(existing_row["metadata_json"], {}) if existing_row else {}
                final_meta = {
                    **prev_meta,
                    "tokens_explored": tokens_explored,
                    "correct_count": correct_count,
                    "highest_step": 9,
                }
                if isinstance(challenge_results, dict) and len(challenge_results) > 0:
                    final_meta["mini_checks"] = {
                        **(prev_meta.get("mini_checks") or {}),
                        **{k: bool(v) for k, v in challenge_results.items()},
                    }
                for q_key, sub_ans, is_ok_int in attempt_rows:
                    conn.execute(
                        """
                        INSERT INTO attempts (learner_id, session_id, activity_code, question_key, submitted_answer, is_correct, hint_used, attempt_number)
                        VALUES (?, ?, 'style_1_demo', ?, ?, ?, 0, 1)
                        """,
                        (learner_id, session_id, q_key, sub_ans, is_ok_int),
                    )
                conn.execute(
                    """
                    INSERT INTO style_experiences (
                        learner_id, session_id, style_number, completed, score, max_score,
                        duration_seconds, attempts_count, hints_used, reflection_text, metadata_json, completed_at
                    ) VALUES (?, ?, 1, 1, ?, 100, ?, ?, 0, '', ?, datetime('now'))
                    ON CONFLICT(session_id, style_number) DO UPDATE SET
                        completed = 1,
                        score = excluded.score,
                        duration_seconds = CASE
                            WHEN style_experiences.completed = 1 AND style_experiences.duration_seconds > 0
                                THEN style_experiences.duration_seconds
                            ELSE MAX(style_experiences.duration_seconds, excluded.duration_seconds)
                        END,
                        attempts_count = excluded.attempts_count,
                        metadata_json = excluded.metadata_json,
                        completed_at = datetime('now')
                    """,
                    (
                        learner_id,
                        session_id,
                        score_pct,
                        duration_seconds,
                        total_items,
                        json.dumps(final_meta, ensure_ascii=False),
                    ),
                )
                _mark_stage_completed(conn, session_id, "style_1", "style_2")
                return 200, {
                    "score": score_pct,
                    "correct_count": correct_count,
                    "total": total_items,
                    "details": details,
                    "state": _build_learner_state(conn, learner_id),
                }, None

        if method == "POST" and path == "/api/styles/2/attempt":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            question_index = int(payload.get("question_index", 0))
            answer = payload.get("answer")
            hint_used = bool(payload.get("hint_used", False))

            try:
                evaluation = evaluate_style_2_question(question_index, answer)
            except ValueError as exc:
                raise ApiError(str(exc), 400)

            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                prev_count = conn.execute(
                    """
                    SELECT COUNT(*) AS cnt FROM attempts
                    WHERE session_id = ? AND activity_code = 'style_2_guided' AND question_key = ?
                    """,
                    (session_id, f"q_{question_index}"),
                ).fetchone()["cnt"]

                conn.execute(
                    """
                    INSERT INTO attempts (
                        learner_id, session_id, activity_code, question_key,
                        submitted_answer, is_correct, hint_used, attempt_number
                    ) VALUES (?, ?, 'style_2_guided', ?, ?, ?, ?, ?)
                    """,
                    (
                        learner_id,
                        session_id,
                        f"q_{question_index}",
                        json.dumps(answer, ensure_ascii=False),
                        1 if evaluation["is_correct"] else 0,
                        1 if hint_used else 0,
                        prev_count + 1,
                    ),
                )
                return 200, evaluation, None

        if method == "POST" and path == "/api/styles/2/progress":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            if not learner_id or not session_id:
                raise ApiError("Identifiant apprenant ou session manquant.", 400)
            duration_seconds = max(0, int(payload.get("duration_seconds", 0)))
            hints_by_step = payload.get("hints_by_step", {})
            if not isinstance(hints_by_step, dict):
                hints_by_step = {}
            hints_total = sum(
                len(v) if isinstance(v, list) else int(bool(v))
                for v in hints_by_step.values()
            )
            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                existing_row = conn.execute(
                    "SELECT metadata_json FROM style_experiences WHERE session_id = ? AND style_number = 2",
                    (session_id,),
                ).fetchone()
                prev_meta = _parse_json_safe(existing_row["metadata_json"], {}) if existing_row else {}
                merged_meta = {
                    **prev_meta,
                    "mode": "socratic_journey",
                    "current_step_id": str(payload.get("current_step_id", prev_meta.get("current_step_id", "p1_observe"))),
                    "completed_step_ids": payload.get("completed_step_ids", prev_meta.get("completed_step_ids", [])),
                    "hints_by_step": hints_by_step,
                    "reframed_steps": payload.get("reframed_steps", prev_meta.get("reframed_steps", [])),
                    "saved_answers": payload.get("saved_answers", prev_meta.get("saved_answers", {})),
                }
                conn.execute(
                    """
                    INSERT INTO style_experiences (
                        learner_id, session_id, style_number, completed, score, max_score,
                        duration_seconds, attempts_count, hints_used, reflection_text, metadata_json
                    ) VALUES (?, ?, 2, 0, 0, 100, ?, 0, ?, '', ?)
                    ON CONFLICT(session_id, style_number) DO UPDATE SET
                        duration_seconds = CASE
                            WHEN style_experiences.completed = 1 THEN style_experiences.duration_seconds
                            ELSE MAX(style_experiences.duration_seconds, excluded.duration_seconds)
                        END,
                        hints_used = MAX(style_experiences.hints_used, excluded.hints_used),
                        metadata_json = excluded.metadata_json
                    """,
                    (
                        learner_id,
                        session_id,
                        duration_seconds,
                        hints_total,
                        json.dumps(merged_meta, ensure_ascii=False),
                    ),
                )
                return 200, {"saved": True, "state": _build_learner_state(conn, learner_id)}, None

        if method == "POST" and path == "/api/styles/2/step-attempt":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            step_id = str(payload.get("step_id", "")).strip()
            answer = payload.get("answer")
            hint_used = bool(payload.get("hint_used", False))
            hints_level = max(0, int(payload.get("hints_level", 1 if hint_used else 0)))

            try:
                evaluation = evaluate_socratic_step(step_id, answer)
            except ValueError as exc:
                raise ApiError(str(exc), 400)

            question_key = f"s2_{step_id}"
            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                prev_count = conn.execute(
                    """
                    SELECT COUNT(*) AS cnt FROM attempts
                    WHERE session_id = ? AND activity_code = 'style_2_guided' AND question_key = ?
                    """,
                    (session_id, question_key),
                ).fetchone()["cnt"]

                stored_payload = {
                    "answer": answer,
                    "error_code": evaluation.get("error_code"),
                    "hints_level": hints_level,
                }
                conn.execute(
                    """
                    INSERT INTO attempts (
                        learner_id, session_id, activity_code, question_key,
                        submitted_answer, is_correct, hint_used, attempt_number
                    ) VALUES (?, ?, 'style_2_guided', ?, ?, ?, ?, ?)
                    """,
                    (
                        learner_id,
                        session_id,
                        question_key,
                        json.dumps(stored_payload, ensure_ascii=False),
                        1 if evaluation["is_correct"] else 0,
                        1 if (hint_used or hints_level > 0) else 0,
                        prev_count + 1,
                    ),
                )
                state = _build_learner_state(conn, learner_id)
                return 200, {**evaluation, "attempt_number": prev_count + 1, "state": state}, None

        if method == "POST" and path == "/api/styles/2/complete":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            duration_seconds = max(0, int(payload.get("duration_seconds", 0)))
            reflection = str(payload.get("reflection_text", "")).strip()
            hints_used = max(0, int(payload.get("hints_used", 0)))
            mode = str(payload.get("mode", "")).strip()

            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                if mode == "socratic_journey":
                    existing_row = conn.execute(
                        "SELECT metadata_json FROM style_experiences WHERE session_id = ? AND style_number = 2",
                        (session_id,),
                    ).fetchone()
                    prev_meta = _parse_json_safe(existing_row["metadata_json"], {}) if existing_row else {}
                    hints_by_step = payload.get("hints_by_step", prev_meta.get("hints_by_step", {}))
                    if not isinstance(hints_by_step, dict):
                        hints_by_step = {}
                    reframed_steps = payload.get("reframed_steps", prev_meta.get("reframed_steps", []))
                    if not isinstance(reframed_steps, list):
                        reframed_steps = []

                    attempt_rows = conn.execute(
                        """
                        SELECT question_key, submitted_answer, is_correct, hint_used, attempt_number
                        FROM attempts
                        WHERE session_id = ? AND activity_code = 'style_2_guided' AND question_key LIKE 's2_%'
                        ORDER BY id ASC
                        """,
                        (session_id,),
                    ).fetchall()

                    valid_catalog_ids = {s["id"] for s in SOCRATIC_STEPS_CATALOG}
                    solved_step_ids = set()
                    first_try_step_ids = set()
                    error_patterns: List[str] = []
                    difficult_step_ids = set()
                    for r in attempt_rows:
                        sid = r["question_key"].replace("s2_", "", 1)
                        if sid not in valid_catalog_ids:
                            continue
                        if r["is_correct"] == 1:
                            solved_step_ids.add(sid)
                            if r["attempt_number"] == 1:
                                first_try_step_ids.add(sid)
                        else:
                            difficult_step_ids.add(sid)
                            parsed_sub = _parse_json_safe(r["submitted_answer"], {})
                            if isinstance(parsed_sub, dict) and parsed_sub.get("error_code"):
                                error_patterns.append(str(parsed_sub["error_code"]))

                    total_steps = len(SOCRATIC_STEPS_CATALOG)
                    solved_count = len(solved_step_ids)
                    total_attempts = len(attempt_rows)
                    hints_total = max(
                        hints_used,
                        sum(len(v) if isinstance(v, list) else int(bool(v)) for v in hints_by_step.values()),
                    )
                    score_pct = round((solved_count / max(1, total_steps)) * 100, 1)

                    mastered_concepts = [
                        s["concept"] for s in SOCRATIC_STEPS_CATALOG if s["id"] in solved_step_ids
                    ]
                    review_topics = [
                        s["concept"]
                        for s in SOCRATIC_STEPS_CATALOG
                        if s["id"] not in solved_step_ids or s["id"] in difficult_step_ids
                    ]

                    final_meta = {
                        **prev_meta,
                        "mode": "socratic_journey",
                        "solved_count": solved_count,
                        "total_steps": total_steps,
                        "first_try_count": len(first_try_step_ids),
                        "hints_by_step": hints_by_step,
                        "reframed_steps": reframed_steps,
                        "difficult_step_ids": sorted(difficult_step_ids),
                        "error_patterns": sorted(set(error_patterns)),
                        "mastered_concepts": mastered_concepts,
                        "review_topics": review_topics,
                    }
                    conn.execute(
                        """
                        INSERT INTO style_experiences (
                            learner_id, session_id, style_number, completed, score, max_score,
                            duration_seconds, attempts_count, hints_used, reflection_text, metadata_json, completed_at
                        ) VALUES (?, ?, 2, 1, ?, 100, ?, ?, ?, ?, ?, datetime('now'))
                        ON CONFLICT(session_id, style_number) DO UPDATE SET
                            completed = 1,
                            score = excluded.score,
                            duration_seconds = CASE
                                WHEN style_experiences.completed = 1 AND style_experiences.duration_seconds > 0
                                    THEN style_experiences.duration_seconds
                                ELSE MAX(style_experiences.duration_seconds, excluded.duration_seconds)
                            END,
                            attempts_count = excluded.attempts_count,
                            hints_used = excluded.hints_used,
                            reflection_text = excluded.reflection_text,
                            metadata_json = excluded.metadata_json,
                            completed_at = datetime('now')
                        """,
                        (
                            learner_id,
                            session_id,
                            score_pct,
                            duration_seconds,
                            total_attempts,
                            hints_total,
                            reflection,
                            json.dumps(final_meta, ensure_ascii=False),
                        ),
                    )
                    _mark_stage_completed(conn, session_id, "style_2", "style_3")
                    return 200, {
                        "score": score_pct,
                        "solved_count": solved_count,
                        "total_questions": total_steps,
                        "total_attempts": total_attempts,
                        "hints_used": hints_total,
                        "duration_seconds": duration_seconds,
                        "metadata": final_meta,
                        "state": _build_learner_state(conn, learner_id),
                    }, None

                rows = conn.execute(
                    """
                    SELECT question_key, MAX(is_correct) AS solved, COUNT(*) AS attempts_cnt, MAX(hint_used) AS used_hint
                    FROM attempts
                    WHERE session_id = ? AND activity_code = 'style_2_guided'
                    GROUP BY question_key
                    """,
                    (session_id,),
                ).fetchall()
                solved_count = sum(1 for r in rows if r["solved"] == 1)
                total_attempts = sum(r["attempts_cnt"] for r in rows)
                hints_total = max(hints_used, sum(r["used_hint"] for r in rows))
                score_pct = round((solved_count / len(STYLE_2_QUESTIONS)) * 100, 1)

                conn.execute(
                    """
                    INSERT INTO style_experiences (
                        learner_id, session_id, style_number, completed, score, max_score,
                        duration_seconds, attempts_count, hints_used, reflection_text, metadata_json, completed_at
                    ) VALUES (?, ?, 2, 1, ?, 100, ?, ?, ?, ?, ?, datetime('now'))
                    ON CONFLICT(session_id, style_number) DO UPDATE SET
                        completed = 1,
                        score = excluded.score,
                        duration_seconds = CASE
                            WHEN style_experiences.completed = 1 AND style_experiences.duration_seconds > 0
                                THEN style_experiences.duration_seconds
                            ELSE MAX(style_experiences.duration_seconds, excluded.duration_seconds)
                        END,
                        attempts_count = excluded.attempts_count,
                        hints_used = excluded.hints_used,
                        reflection_text = excluded.reflection_text,
                        metadata_json = excluded.metadata_json,
                        completed_at = datetime('now')
                    """,
                    (
                        learner_id,
                        session_id,
                        score_pct,
                        duration_seconds,
                        total_attempts,
                        hints_total,
                        reflection,
                        json.dumps({"solved_count": solved_count, "total_questions": len(STYLE_2_QUESTIONS)}),
                    ),
                )
                _mark_stage_completed(conn, session_id, "style_2", "style_3")
                return 200, {
                    "score": score_pct,
                    "solved_count": solved_count,
                    "total_questions": len(STYLE_2_QUESTIONS),
                    "total_attempts": total_attempts,
                    "hints_used": hints_total,
                    "duration_seconds": duration_seconds,
                    "state": _build_learner_state(conn, learner_id),
                }, None

        if method == "POST" and path == "/api/styles/3/progress":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            if not learner_id or not session_id:
                raise ApiError("Identifiant apprenant ou session manquant.", 400)
            hints_levels = payload.get("hints_levels", [])
            if not isinstance(hints_levels, list):
                hints_levels = []
            hints_count = max(0, int(payload.get("hints_used", len(hints_levels))))
            duration_seconds = max(0, int(payload.get("duration_seconds", 0)))

            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                existing_row = conn.execute(
                    "SELECT metadata_json, completed FROM style_experiences WHERE session_id = ? AND style_number = 3",
                    (session_id,),
                ).fetchone()
                prev_meta = _parse_json_safe(existing_row["metadata_json"], {}) if existing_row else {}
                merged_meta = {
                    **prev_meta,
                    "plan_text": str(payload.get("plan_text", prev_meta.get("plan_text", ""))),
                    "hypothesis_text": str(payload.get("hypothesis_text", prev_meta.get("hypothesis_text", ""))),
                    "code": str(payload.get("code", prev_meta.get("code", ""))),
                    "secondary_code": str(payload.get("secondary_code", prev_meta.get("secondary_code", ""))),
                    "hints_levels": hints_levels,
                    "reflections": payload.get("reflections", prev_meta.get("reflections", {})),
                    "active_tab": str(payload.get("active_tab", prev_meta.get("active_tab", "mission"))),
                }
                conn.execute(
                    """
                    INSERT INTO style_experiences (
                        learner_id, session_id, style_number, completed, score, max_score,
                        duration_seconds, attempts_count, hints_used, reflection_text, metadata_json
                    ) VALUES (?, ?, 3, 0, 0, 100, ?, 0, ?, '', ?)
                    ON CONFLICT(session_id, style_number) DO UPDATE SET
                        duration_seconds = CASE
                            WHEN style_experiences.completed = 1 THEN style_experiences.duration_seconds
                            ELSE MAX(style_experiences.duration_seconds, excluded.duration_seconds)
                        END,
                        hints_used = MAX(style_experiences.hints_used, excluded.hints_used),
                        metadata_json = excluded.metadata_json
                    """,
                    (
                        learner_id,
                        session_id,
                        duration_seconds,
                        hints_count,
                        json.dumps(merged_meta, ensure_ascii=False),
                    ),
                )
                return 200, {"saved": True, "state": _build_learner_state(conn, learner_id)}, None

        if method == "POST" and path == "/api/styles/3/validate":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            code = str(payload.get("code", ""))
            hint_used = bool(payload.get("hint_used", False))
            mode = str(payload.get("mode", "even_2_to_10"))
            raw_test_n = payload.get("test_n")
            test_n = int(raw_test_n) if raw_test_n is not None else None
            run_suite = bool(payload.get("run_suite", True))

            if mode == "sum_squares":
                result = validate_sum_squares_code(code, test_n=test_n, run_suite=run_suite)
                question_key = "sum_squares"
            elif mode == "sum_even":
                result = validate_sum_even_code(code, test_n=test_n, run_suite=run_suite)
                question_key = "sum_even"
            else:
                result = validate_even_numbers_code(code)
                question_key = "even_2_to_10"

            attempts_list: List[Dict[str, Any]] = []
            if learner_id and session_id:
                with db_session(db_path) as conn:
                    _require_learner_or_teacher(headers, learner_id, conn, session_id)
                    prev_count = conn.execute(
                        """
                        SELECT COUNT(*) AS cnt FROM attempts
                        WHERE session_id = ? AND activity_code = 'style_3_autonomous'
                        """,
                        (session_id,),
                    ).fetchone()["cnt"]
                    conn.execute(
                        """
                        INSERT INTO attempts (
                            learner_id, session_id, activity_code, question_key,
                            submitted_answer, is_correct, hint_used, attempt_number
                        ) VALUES (?, ?, 'style_3_autonomous', ?, ?, ?, ?, ?)
                        """,
                        (
                            learner_id,
                            session_id,
                            question_key,
                            code,
                            1 if result["valid"] else 0,
                            1 if hint_used else 0,
                            prev_count + 1,
                        ),
                    )
                    rows = conn.execute(
                        """
                        SELECT question_key, submitted_answer, is_correct, hint_used, attempt_number, created_at
                        FROM attempts
                        WHERE session_id = ? AND activity_code = 'style_3_autonomous'
                        ORDER BY id ASC
                        """,
                        (session_id,),
                    ).fetchall()
                    attempts_list = [dict(r) for r in rows]
            result["attempts"] = attempts_list
            return 200, result, None

        if method == "POST" and path == "/api/styles/3/complete":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            mission = str(payload.get("mission", ""))
            code = str(payload.get("code", ""))
            secondary_code = str(payload.get("secondary_code", ""))
            duration_seconds = max(0, int(payload.get("duration_seconds", 0)))
            hints_used = max(0, int(payload.get("hints_used", 0)))
            hints_levels = payload.get("hints_levels", [])
            if not isinstance(hints_levels, list):
                hints_levels = []
            solution_viewed = bool(payload.get("solution_viewed", False))

            if mission == "sum_squares":
                validation = validate_sum_squares_code(code, test_n=5, run_suite=True)
                secondary_validation = (
                    validate_sum_even_code(secondary_code, test_n=10, run_suite=True)
                    if secondary_code.strip()
                    else None
                )
                base_score = int(validation.get("score", 0))
                if secondary_validation and secondary_validation.get("valid") and base_score < 100:
                    base_score = min(100, base_score + 10)
                reflections_obj = payload.get("reflections", {})
                if not isinstance(reflections_obj, dict):
                    reflections_obj = {}
                combined_reflection = json.dumps(reflections_obj, ensure_ascii=False)
            else:
                validation = validate_even_numbers_code(code)
                secondary_validation = None
                base_score = validation["score"]
                if solution_viewed and base_score > 75:
                    base_score = 75
                reflection_difficulties = str(payload.get("difficulties", "")).strip()
                reflection_strategy = str(payload.get("strategy", "")).strip()
                reflection_hints = str(payload.get("needed_hints", "")).strip()
                combined_reflection = json.dumps(
                    {
                        "difficulties": reflection_difficulties,
                        "strategy": reflection_strategy,
                        "needed_hints": reflection_hints,
                    },
                    ensure_ascii=False,
                )

            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                existing_row = conn.execute(
                    "SELECT metadata_json FROM style_experiences WHERE session_id = ? AND style_number = 3",
                    (session_id,),
                ).fetchone()
                prev_meta = _parse_json_safe(existing_row["metadata_json"], {}) if existing_row else {}
                attempts_cnt = conn.execute(
                    "SELECT COUNT(*) AS cnt FROM attempts WHERE session_id = ? AND activity_code = 'style_3_autonomous'",
                    (session_id,),
                ).fetchone()["cnt"]

                final_meta = {
                    **prev_meta,
                    "mission": mission or "even_2_to_10",
                    "code": code,
                    "secondary_code": secondary_code,
                    "valid": validation["valid"],
                    "passed_count": validation.get("passed_count", 0),
                    "total_tests": validation.get("total_tests", 0),
                    "secondary_valid": bool(secondary_validation and secondary_validation.get("valid")),
                    "hints_levels": hints_levels,
                    "solution_viewed": solution_viewed,
                    "plan_text": str(payload.get("plan_text", prev_meta.get("plan_text", ""))),
                    "hypothesis_text": str(payload.get("hypothesis_text", prev_meta.get("hypothesis_text", ""))),
                    "reflections": payload.get("reflections", prev_meta.get("reflections", {})),
                    "range_understanding": validation.get("range_understanding")
                    or validation.get("diagnostic", {}).get("issue", ""),
                }

                conn.execute(
                    """
                    INSERT INTO style_experiences (
                        learner_id, session_id, style_number, completed, score, max_score,
                        duration_seconds, attempts_count, hints_used, reflection_text, metadata_json, completed_at
                    ) VALUES (?, ?, 3, 1, ?, 100, ?, ?, ?, ?, ?, datetime('now'))
                    ON CONFLICT(session_id, style_number) DO UPDATE SET
                        completed = 1,
                        score = excluded.score,
                        duration_seconds = CASE
                            WHEN style_experiences.completed = 1 AND style_experiences.duration_seconds > 0
                                THEN style_experiences.duration_seconds
                            ELSE MAX(style_experiences.duration_seconds, excluded.duration_seconds)
                        END,
                        attempts_count = excluded.attempts_count,
                        hints_used = excluded.hints_used,
                        reflection_text = excluded.reflection_text,
                        metadata_json = excluded.metadata_json,
                        completed_at = datetime('now')
                    """,
                    (
                        learner_id,
                        session_id,
                        base_score,
                        duration_seconds,
                        max(1, attempts_cnt),
                        max(hints_used, len(hints_levels)),
                        combined_reflection,
                        json.dumps(final_meta, ensure_ascii=False),
                    ),
                )
                _mark_stage_completed(conn, session_id, "style_3", "comparison")
                return 200, {
                    "score": base_score,
                    "validation": validation,
                    "secondary_validation": secondary_validation,
                    "state": _build_learner_state(conn, learner_id),
                }, None

        if method == "POST" and path == "/api/assessment/submit":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            answers = payload.get("answers", {})
            duration_seconds = max(0, int(payload.get("duration_seconds", 0)))

            if not isinstance(answers, dict):
                raise ApiError("Format des réponses invalide.", 400)

            correct_count = 0
            corrections = []
            for q in FINAL_ASSESSMENT_QUESTIONS:
                qid = str(q["id"])
                sel_idx = answers.get(qid)
                is_ok = isinstance(sel_idx, int) and sel_idx == q["correct_index"]
                if is_ok:
                    correct_count += 1
                selected_text = (
                    q["options"][sel_idx]
                    if isinstance(sel_idx, int) and 0 <= sel_idx < len(q["options"])
                    else "Non répondu"
                )
                correct_text = q["options"][q["correct_index"]]
                corrections.append({
                    "id": q["id"],
                    "category": q["category"],
                    "question": q["question"],
                    "selected_index": sel_idx,
                    "correct_index": q["correct_index"],
                    "selected_answer": selected_text,
                    "correct_answer": correct_text,
                    "is_correct": is_ok,
                    "explanation": q["explanation"],
                })

            total = len(FINAL_ASSESSMENT_QUESTIONS)
            incorrect_count = total - correct_count
            percentage = round((correct_count / total) * 100, 1)

            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                cur = conn.execute(
                    """
                    INSERT INTO final_assessments (
                        learner_id, session_id, score, total_questions, percentage,
                        correct_count, incorrect_count, duration_seconds
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (learner_id, session_id, correct_count, total, percentage, correct_count, incorrect_count, duration_seconds),
                )
                assessment_id = cur.lastrowid

                for idx, c in enumerate(corrections):
                    conn.execute(
                        """
                        INSERT INTO quiz_answers (
                            learner_id, assessment_id, question_index, question_text,
                            selected_answer, correct_answer, is_correct
                        ) VALUES (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            learner_id,
                            assessment_id,
                            idx,
                            c["question"],
                            c["selected_answer"],
                            c["correct_answer"],
                            1 if c["is_correct"] else 0,
                        ),
                    )
                _mark_stage_completed(conn, session_id, "assessment", "feedback")
                return 200, {
                    "assessment_id": assessment_id,
                    "score": correct_count,
                    "total_questions": total,
                    "percentage": percentage,
                    "correct_count": correct_count,
                    "incorrect_count": incorrect_count,
                    "duration_seconds": duration_seconds,
                    "corrections": corrections,
                    "state": _build_learner_state(conn, learner_id),
                }, None

        if method == "POST" and path == "/api/feedback":
            learner_id = int(payload.get("learner_id", 0))
            session_id = int(payload.get("session_id", 0))
            ratings = payload.get("ratings", {})
            easiest = str(payload.get("easiest_style", "")).strip()
            most_active = str(payload.get("most_active_style", "")).strip()
            most_autonomous = str(payload.get("most_autonomous_style", "")).strip()
            preferred = str(payload.get("preferred_style", "")).strip()
            why_preferred = str(payload.get("why_preferred", "")).strip()
            comment = str(payload.get("comment", "")).strip()

            valid_styles = {"style_1", "style_2", "style_3"}
            if not ({easiest, most_active, most_autonomous, preferred} <= valid_styles):
                raise ApiError("Veuillez sélectionner un style pour chacune des questions comparatives.", 400)
            if not why_preferred:
                raise ApiError("Veuillez expliquer brièvement pourquoi vous avez préféré ce style.", 400)

            with db_session(db_path) as conn:
                _require_learner_or_teacher(headers, learner_id, conn, session_id)
                conn.execute(
                    """
                    INSERT INTO experience_feedback (
                        learner_id, session_id, ratings_json, easiest_style, most_active_style,
                        most_autonomous_style, preferred_style, why_preferred, comment
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(session_id) DO UPDATE SET
                        ratings_json = excluded.ratings_json,
                        easiest_style = excluded.easiest_style,
                        most_active_style = excluded.most_active_style,
                        most_autonomous_style = excluded.most_autonomous_style,
                        preferred_style = excluded.preferred_style,
                        why_preferred = excluded.why_preferred,
                        comment = excluded.comment,
                        created_at = datetime('now')
                    """,
                    (
                        learner_id,
                        session_id,
                        json.dumps(ratings, ensure_ascii=False),
                        easiest,
                        most_active,
                        most_autonomous,
                        preferred,
                        why_preferred,
                        comment,
                    ),
                )
                _mark_stage_completed(conn, session_id, "feedback", "report")
                report = _generate_and_save_report(conn, learner_id, session_id)
                return 200, {
                    "saved": True,
                    "report": report,
                    "state": _build_learner_state(conn, learner_id),
                }, None

        m_rep = re.fullmatch(r"/api/report/(\d+)(?:/generate)?", path)
        if m_rep and method in ("GET", "POST"):
            learner_id = int(m_rep.group(1))
            _require_learner_or_teacher(headers, learner_id)
            with db_session(db_path) as conn:
                session = conn.execute(
                    "SELECT id FROM learning_sessions WHERE learner_id = ? ORDER BY id DESC LIMIT 1",
                    (learner_id,),
                ).fetchone()
                if not session:
                    raise ApiError("Session introuvable.", 404)
                report = _generate_and_save_report(conn, learner_id, session["id"])
                return 200, {"report": report, "state": _build_learner_state(conn, learner_id)}, None

        if method == "GET" and path == "/api/teacher/auth-status":
            with db_session(db_path) as conn:
                status_info = get_teacher_auth_status(conn)
            return 200, status_info, None

        if method == "POST" and path == "/api/teacher/setup":
            username = _clean_name_part(payload.get("username", ""), "identifiant enseignant")
            if len(username) < 2:
                raise ApiError("L'identifiant enseignant doit contenir au moins 2 caractères.", 400)
            password = str(payload.get("password", ""))
            if len(password) < 6:
                raise ApiError("Le mot de passe enseignant doit contenir au moins 6 caractères.", 400)

            with db_session(db_path) as conn:
                status_info = get_teacher_auth_status(conn)
                if status_info["configured"]:
                    raise ApiError("Le compte privé enseignant unique est déjà configuré.", 409)
                pw_hash = hash_password(password)
                conn.execute(
                    "INSERT INTO teacher_account (id, username, password_hash) VALUES (1, ?, ?)",
                    (username, pw_hash),
                )
            token = create_token({"role": "teacher", "username": username})
            return 201, {"token": token, "username": username}, None

        if method == "POST" and path == "/api/teacher/login":
            username = re.sub(r"\s+", " ", str(payload.get("username", "")).strip())
            password = str(payload.get("password", ""))
            if not username or not password:
                raise ApiError("Veuillez saisir votre identifiant et votre mot de passe enseignant.", 400)

            env_creds = get_env_teacher_credentials()
            if env_creds:
                env_user, env_pass = env_creds
                user_ok = hmac.compare_digest(username.lower(), env_user.lower())
                pass_ok = hmac.compare_digest(password, env_pass)
                if not (user_ok and pass_ok):
                    raise ApiError("Identifiant ou mot de passe enseignant incorrect.", 401)
                matched_username = env_user
            else:
                with db_session(db_path) as conn:
                    row = conn.execute(
                        "SELECT username, password_hash FROM teacher_account WHERE id = 1"
                    ).fetchone()
                if not row:
                    raise ApiError(
                        "Aucun compte enseignant n'est encore créé. Veuillez initialiser le compte privé.",
                        403,
                    )
                user_ok = hmac.compare_digest(username.lower(), row["username"].lower())
                pass_ok = verify_password(password, row["password_hash"])
                if not (user_ok and pass_ok):
                    raise ApiError("Identifiant ou mot de passe enseignant incorrect.", 401)
                matched_username = row["username"]

            token = create_token({"role": "teacher", "username": matched_username})
            return 200, {"token": token, "username": matched_username}, None

        if method == "GET" and path == "/api/teacher/dashboard":
            _require_teacher(headers)
            search = (query.get("search", [""])[0] or "").strip().lower()
            status_filter = (query.get("status", ["all"])[0] or "all").strip()
            pref_filter = (query.get("preferred", ["all"])[0] or "all").strip()

            with db_session(db_path) as conn:
                learners_rows = conn.execute(
                    """
                    SELECT l.id, l.first_name, l.last_name, l.display_name, l.learner_code,
                           l.created_at, l.last_active_at,
                           s.id AS session_id, s.current_stage, s.completed_stages_json,
                           s.started_at, s.completed_at, s.intro_choice, s.intro_correct
                    FROM learners l
                    JOIN learning_sessions s ON s.learner_id = l.id
                    ORDER BY l.last_active_at DESC
                    """
                ).fetchall()

                learner_list = []
                for lr in learners_rows:
                    sid = lr["session_id"]
                    style_rows = conn.execute(
                        """
                        SELECT style_number, score, duration_seconds, completed, attempts_count, hints_used
                        FROM style_experiences WHERE session_id = ?
                        """,
                        (sid,),
                    ).fetchall()
                    styles_map = {r["style_number"]: dict(r) for r in style_rows}

                    assess = conn.execute(
                        "SELECT percentage, score, total_questions, duration_seconds, created_at FROM final_assessments WHERE session_id = ? ORDER BY id DESC LIMIT 1",
                        (sid,),
                    ).fetchone()

                    fb = conn.execute(
                        "SELECT preferred_style, easiest_style, most_active_style, most_autonomous_style, why_preferred, comment, created_at FROM experience_feedback WHERE session_id = ?",
                        (sid,),
                    ).fetchone()

                    attempts_total = conn.execute(
                        "SELECT COUNT(*) AS cnt FROM attempts WHERE session_id = ?",
                        (sid,),
                    ).fetchone()["cnt"]

                    completed_stages = _parse_json_safe(lr["completed_stages_json"], [])
                    required_stages = ["onboarding", "discovery", "style_1", "style_2", "style_3", "comparison", "assessment", "feedback"]
                    completed_required_count = sum(1 for st in required_stages if st in completed_stages)
                    progress_pct = round((completed_required_count / len(required_stages)) * 100)
                    all_stages_completed = completed_required_count == len(required_stages)
                    is_completed = lr["completed_at"] is not None or all_stages_completed or (
                        "feedback" in completed_stages and "assessment" in completed_stages
                    )

                    item = {
                        "learner_id": lr["id"],
                        "first_name": lr["first_name"] or "",
                        "last_name": lr["last_name"] or "",
                        "display_name": lr["display_name"],
                        "current_stage": lr["current_stage"],
                        "completed_stages": completed_stages,
                        "progress_percentage": progress_pct,
                        "all_stages_completed": all_stages_completed,
                        "is_completed": is_completed,
                        "started_at": lr["started_at"],
                        "last_active_at": lr["last_active_at"],
                        "completed_at": lr["completed_at"],
                        "intro_correct": bool(lr["intro_correct"]),
                        "total_attempts": attempts_total,
                        "style_1_score": styles_map.get(1, {}).get("score"),
                        "style_1_duration": styles_map.get(1, {}).get("duration_seconds"),
                        "style_2_score": styles_map.get(2, {}).get("score"),
                        "style_2_duration": styles_map.get(2, {}).get("duration_seconds"),
                        "style_3_score": styles_map.get(3, {}).get("score"),
                        "style_3_duration": styles_map.get(3, {}).get("duration_seconds"),
                        "assessment_percentage": assess["percentage"] if assess else None,
                        "assessment_score": assess["score"] if assess else None,
                        "assessment_total": assess["total_questions"] if assess else None,
                        "preferred_style": fb["preferred_style"] if fb else None,
                        "feedback": dict(fb) if fb else None,
                    }

                    searchable = f"{item['last_name']} {item['first_name']} {item['display_name']}".lower()
                    if search and search not in searchable:
                        continue
                    if status_filter == "all_completed" and not all_stages_completed:
                        continue
                    if status_filter == "completed" and not is_completed:
                        continue
                    if status_filter == "in_progress" and is_completed:
                        continue
                    if pref_filter != "all" and item["preferred_style"] != pref_filter:
                        continue

                    learner_list.append(item)

                total_learners = len(learners_rows)
                completed_journeys = sum(
                    1 for lr in learners_rows
                    if lr["completed_at"] is not None or (
                        "feedback" in _parse_json_safe(lr["completed_stages_json"], [])
                        and "assessment" in _parse_json_safe(lr["completed_stages_json"], [])
                    )
                )

                avg_assess_row = conn.execute(
                    """
                    SELECT AVG(latest.percentage) AS avg_pct
                    FROM (
                        SELECT session_id, percentage
                        FROM final_assessments
                        WHERE id IN (SELECT MAX(id) FROM final_assessments GROUP BY session_id)
                    ) latest
                    """
                ).fetchone()
                avg_assessment = round(avg_assess_row["avg_pct"], 1) if avg_assess_row and avg_assess_row["avg_pct"] is not None else None

                style_avgs = {}
                for st in (1, 2, 3):
                    r = conn.execute(
                        "SELECT AVG(score) AS avg_score, AVG(duration_seconds) AS avg_dur, COUNT(*) AS cnt FROM style_experiences WHERE style_number = ? AND completed = 1",
                        (st,),
                    ).fetchone()
                    style_avgs[f"style_{st}"] = {
                        "avg_score": round(r["avg_score"], 1) if r["avg_score"] is not None else None,
                        "avg_duration": round(r["avg_dur"]) if r["avg_dur"] is not None else None,
                        "completions": r["cnt"],
                    }

                pref_rows = conn.execute(
                    "SELECT preferred_style, COUNT(*) AS cnt FROM experience_feedback GROUP BY preferred_style"
                ).fetchall()
                preferred_counts = {"style_1": 0, "style_2": 0, "style_3": 0}
                for pr in pref_rows:
                    if pr["preferred_style"] in preferred_counts:
                        preferred_counts[pr["preferred_style"]] = pr["cnt"]

                challenging_rows = conn.execute(
                    """
                    SELECT activity_code, question_key,
                           COUNT(*) AS total_attempts,
                           SUM(CASE WHEN is_correct = 0 THEN 1 ELSE 0 END) AS failed_attempts
                    FROM attempts
                    GROUP BY activity_code, question_key
                    HAVING total_attempts > 0
                    ORDER BY (CAST(failed_attempts AS REAL) / total_attempts) DESC, failed_attempts DESC
                    LIMIT 5
                    """
                ).fetchall()
                challenging_activities = [
                    {
                        "activity_code": r["activity_code"],
                        "question_key": r["question_key"],
                        "total_attempts": r["total_attempts"],
                        "failed_attempts": r["failed_attempts"],
                        "error_rate": round((r["failed_attempts"] / r["total_attempts"]) * 100, 1),
                    }
                    for r in challenging_rows
                ]

                feedback_rows = conn.execute(
                    """
                    SELECT l.display_name, l.first_name, l.last_name, f.preferred_style, f.easiest_style,
                           f.most_active_style, f.most_autonomous_style, f.why_preferred, f.comment, f.created_at
                    FROM experience_feedback f
                    JOIN learners l ON l.id = f.learner_id
                    ORDER BY f.created_at DESC
                    """
                ).fetchall()

                return 200, {
                    "kpis": {
                        "total_learners": total_learners,
                        "completed_journeys": completed_journeys,
                        "avg_assessment_score": avg_assessment,
                        "style_averages": style_avgs,
                    },
                    "preferred_styles": preferred_counts,
                    "challenging_activities": challenging_activities,
                    "learners": learner_list,
                    "feedback_entries": [dict(r) for r in feedback_rows],
                }, None

        if method == "GET" and path == "/api/teacher/export.csv":
            _require_teacher(headers)
            with db_session(db_path) as conn:
                rows = conn.execute(
                    """
                    SELECT l.id, l.last_name, l.first_name, l.display_name, s.current_stage, s.started_at, s.completed_at,
                           (SELECT score FROM style_experiences WHERE session_id = s.id AND style_number = 1) AS style_1_score,
                           (SELECT score FROM style_experiences WHERE session_id = s.id AND style_number = 2) AS style_2_score,
                           (SELECT score FROM style_experiences WHERE session_id = s.id AND style_number = 3) AS style_3_score,
                           (SELECT percentage FROM final_assessments WHERE session_id = s.id ORDER BY id DESC LIMIT 1) AS final_score,
                           (SELECT preferred_style FROM experience_feedback WHERE session_id = s.id) AS preferred_style
                    FROM learners l
                    JOIN learning_sessions s ON s.learner_id = l.id
                    ORDER BY l.id ASC
                    """
                ).fetchall()

            buf = io.StringIO()
            writer = csv.writer(buf)
            writer.writerow([
                "ID",
                "Nom de famille",
                "Nom personnel",
                "Nom complet",
                "Étape courante",
                "Début",
                "Fin",
                "Score Style 1 (%)",
                "Score Style 2 (%)",
                "Score Style 3 (%)",
                "Évaluation finale (%)",
                "Style préféré",
            ])
            for r in rows:
                writer.writerow([
                    r["id"],
                    r["last_name"] or "",
                    r["first_name"] or "",
                    r["display_name"],
                    r["current_stage"],
                    r["started_at"],
                    r["completed_at"] or "En cours",
                    r["style_1_score"] if r["style_1_score"] is not None else "",
                    r["style_2_score"] if r["style_2_score"] is not None else "",
                    r["style_3_score"] if r["style_3_score"] is not None else "",
                    r["final_score"] if r["final_score"] is not None else "",
                    r["preferred_style"] or "",
                ])
            return 200, buf.getvalue(), "text/csv; charset=utf-8"

        return 404, {"error": "Endpoint introuvable."}, None

    except ApiError as exc:
        return exc.status_code, {"error": exc.message}, None
    except ValueError as exc:
        return 400, {"error": f"Paramètre invalide : {exc}"}, None
    except Exception as exc:
        return 500, {"error": "Erreur interne du serveur.", "detail": str(exc)}, None
