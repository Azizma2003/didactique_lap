"""Suite de tests automatisés pour DIDACTIC LAB (Backend Python + SQLite)."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.database.db import get_connection, init_db
from backend.routes.api import handle_api_request
from backend.services.ast_validator import (
    validate_even_numbers_code,
    validate_sum_even_code,
    validate_sum_squares_code,
)
from backend.services.curriculum import FINAL_ASSESSMENT_QUESTIONS


class DidacticLabBackendTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp_dir.name) / "test_didactic_lab.db"
        init_db(self.db_path)

    def tearDown(self) -> None:
        self.tmp_dir.cleanup()

    def _register_student(self, first_name: str, last_name: str, password: str = "secret123"):
        code, data, _ = handle_api_request(
            "POST",
            "/api/learners",
            {
                "mode": "register",
                "first_name": first_name,
                "last_name": last_name,
                "password": password,
            },
            self.db_path,
        )
        self.assertEqual(code, 201)
        headers = {"Authorization": f"Bearer {data['token']}"}
        return data, headers

    def test_01_database_initialization(self) -> None:
        conn = get_connection(self.db_path)
        tables = {
            row["name"]
            for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            ).fetchall()
        }
        expected = {
            "learners",
            "teacher_account",
            "learning_sessions",
            "activities",
            "attempts",
            "quiz_answers",
            "style_experiences",
            "experience_feedback",
            "learning_reports",
        }
        self.assertTrue(expected.issubset(tables))
        activities_count = conn.execute("SELECT COUNT(*) AS c FROM activities").fetchone()["c"]
        self.assertGreaterEqual(activities_count, 8)
        conn.close()

    def test_02_learner_registration_and_resume(self) -> None:
        code, data, _ = handle_api_request(
            "POST",
            "/api/learners",
            {
                "mode": "register",
                "first_name": "Nadia",
                "last_name": "Benali",
                "password": "pass-nadia",
            },
            self.db_path,
        )
        self.assertEqual(code, 201)
        self.assertFalse(data["resumed"])
        self.assertEqual(data["learner"]["first_name"], "Nadia")
        self.assertEqual(data["learner"]["last_name"], "Benali")
        self.assertNotIn("password_hash", data["learner"])
        learner_id = data["learner"]["id"]

        # Doublon interdit en mode register
        dup_code, _, _ = handle_api_request(
            "POST",
            "/api/learners",
            {
                "mode": "register",
                "first_name": "nadia",
                "last_name": "benali",
                "password": "autre",
            },
            self.db_path,
        )
        self.assertEqual(dup_code, 409)

        # Mauvais mot de passe refusé en mode login
        bad_pw_code, _, _ = handle_api_request(
            "POST",
            "/api/learners",
            {
                "mode": "login",
                "first_name": "Nadia",
                "last_name": "Benali",
                "password": "wrong",
            },
            self.db_path,
        )
        self.assertEqual(bad_pw_code, 401)

        # Reprise du profil existant avec le bon mot de passe
        code2, data2, _ = handle_api_request(
            "POST",
            "/api/learners",
            {
                "mode": "login",
                "first_name": "nadia",
                "last_name": "benali",
                "password": "pass-nadia",
            },
            self.db_path,
        )
        self.assertEqual(code2, 200)
        self.assertTrue(data2["resumed"])
        self.assertEqual(data2["learner"]["id"], learner_id)
        self.assertTrue(data2.get("token"))

    def test_03_saving_learning_progress_and_discovery(self) -> None:
        learner_data, headers = self._register_student("Youssef", "Alami")
        lid = learner_data["learner"]["id"]
        sid = learner_data["session"]["id"]

        # Accès refusé sans jeton
        unauth_code, _, _ = handle_api_request(
            "POST",
            "/api/activities/intro",
            {"learner_id": lid, "session_id": sid, "choice": "automate_structure"},
            self.db_path,
        )
        self.assertEqual(unauth_code, 401)

        code, resp, _ = handle_api_request(
            "POST",
            "/api/activities/intro",
            {"learner_id": lid, "session_id": sid, "choice": "automate_structure"},
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code, 200)
        self.assertTrue(resp["correct"])
        self.assertIn("discovery", resp["state"]["session"]["completed_stages"])

    def test_04_style1_demonstration_completion(self) -> None:
        learner_data, headers = self._register_student("Salma", "Idrissi")
        lid = learner_data["learner"]["id"]
        sid = learner_data["session"]["id"]

        code, resp, _ = handle_api_request(
            "POST",
            "/api/styles/1/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "answers": {"s1_q1": 1, "s1_q2": 1, "s1_q3": 0},
                "duration_seconds": 95,
                "tokens_explored": ["for", "i", "in", "range()", "print()"],
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code, 200)
        self.assertEqual(resp["score"], 100.0)
        self.assertTrue(resp["state"]["styles"]["1"]["completed"])

    def test_04b_style1_step_progress_checkpoint(self) -> None:
        learner_data, headers = self._register_student("Meriem", "Tazi")
        lid = learner_data["learner"]["id"]
        sid = learner_data["session"]["id"]

        code_p, resp_p, _ = handle_api_request(
            "POST",
            "/api/styles/1/progress",
            {
                "learner_id": lid,
                "session_id": sid,
                "current_step": 6,
                "highest_step": 6,
                "completed_steps": [1, 2, 3, 4, 5],
                "tokens_explored": ["for", "variable", "in", "sequence"],
                "mini_checks": {"step1_micro": True},
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code_p, 200)
        self.assertTrue(resp_p["saved"])
        s1_meta = resp_p["state"]["styles"]["1"]["metadata"]
        self.assertEqual(s1_meta["current_step"], 6)
        self.assertEqual(s1_meta["highest_step"], 6)
        self.assertFalse(resp_p["state"]["styles"]["1"]["completed"])

        code_c, resp_c, _ = handle_api_request(
            "POST",
            "/api/styles/1/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "answers": {"s1_q1": 1, "s1_q2": 1, "s1_q3": 0},
                "duration_seconds": 140,
                "tokens_explored": ["for", "variable", "in", "sequence", "colon", "indentation"],
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code_c, 200)
        self.assertTrue(resp_c["state"]["styles"]["1"]["completed"])
        self.assertEqual(resp_c["state"]["styles"]["1"]["metadata"]["highest_step"], 9)
        self.assertTrue(resp_c["state"]["styles"]["1"]["metadata"]["mini_checks"]["step1_micro"])

    def test_04c_style1_challenges_completion(self) -> None:
        learner_data, headers = self._register_student("Nour", "Mansouri")
        lid = learner_data["learner"]["id"]
        sid = learner_data["session"]["id"]

        code, resp, _ = handle_api_request(
            "POST",
            "/api/styles/1/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "challenge_results": {
                    "mq_1": True,
                    "mq_2": True,
                    "mq_3": False,
                    "mq_4": True,
                    "mq_5": True,
                },
                "duration_seconds": 180,
                "tokens_explored": ["for", "variable", "in", "sequence", "colon", "indentation"],
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code, 200)
        self.assertEqual(resp["correct_count"], 4)
        self.assertEqual(resp["total"], 5)
        self.assertEqual(resp["score"], 80.0)
        self.assertTrue(resp["state"]["styles"]["1"]["completed"])
        self.assertIn("style_1", resp["state"]["session"]["completed_stages"])

    def test_05_guided_question_answers_style2(self) -> None:
        learner_data, headers = self._register_student("Karim", "Ziani")
        lid = learner_data["learner"]["id"]
        sid = learner_data["session"]["id"]

        sample_answers = {
            1: "Elles répètent la même instruction avec des valeurs différentes.",
            2: "Le code devient répétitif.",
            3: "Utiliser une boucle pour répéter automatiquement l'affichage",
            4: "for",
            5: "Elle prend successivement les valeurs générées pendant la boucle.",
            6: [1, 2, 3, 4, 5],
            7: "Parce que la borne supérieure de range() est exclue.",
            8: "2, 4, 6",
            9: [1, 6, 1],
            10: "La boucle for répète une instruction en faisant varier i sur chaque valeur de range().",
        }
        for q_idx, ans in sample_answers.items():
            code, eval_res, _ = handle_api_request(
                "POST",
                "/api/styles/2/attempt",
                {
                    "learner_id": lid,
                    "session_id": sid,
                    "question_index": q_idx,
                    "answer": ans,
                    "hint_used": q_idx == 8,
                },
                self.db_path,
                headers=headers,
            )
            self.assertEqual(code, 200)
            self.assertTrue(eval_res["is_correct"], f"Question {q_idx} devrait réussir")

        code_c, comp, _ = handle_api_request(
            "POST",
            "/api/styles/2/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "duration_seconds": 210,
                "reflection_text": sample_answers[10],
                "hints_used": 1,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code_c, 200)
        self.assertEqual(comp["score"], 100.0)
        self.assertEqual(comp["solved_count"], 10)

    def test_05b_style2_socratic_journey_and_diagnostics(self) -> None:
        ld, headers = self._register_student("Sami", "Berrada")
        lid, sid = ld["learner"]["id"], ld["session"]["id"]

        cp_code, cp_res, _ = handle_api_request(
            "POST",
            "/api/styles/2/progress",
            {
                "learner_id": lid,
                "session_id": sid,
                "current_step_id": "p5_range_5",
                "completed_step_ids": ["p1_observe"],
                "hints_by_step": {"p5_range_5": 2},
                "reframed_steps": ["p5_range_5"],
                "duration_seconds": 35,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(cp_code, 200)
        self.assertTrue(cp_res["saved"])

        c_err1, r_err1, _ = handle_api_request(
            "POST",
            "/api/styles/2/step-attempt",
            {
                "learner_id": lid,
                "session_id": sid,
                "step_id": "p5_range_5",
                "answer": {"numbers": [1, 2, 3, 4, 5], "why_zero": "five_values_from_zero"},
                "hint_used": True,
                "hints_level": 2,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(c_err1, 200)
        self.assertFalse(r_err1["is_correct"])
        self.assertEqual(r_err1["error_code"], "one_based_confusion")

        c_err2, r_err2, _ = handle_api_request(
            "POST",
            "/api/styles/2/step-attempt",
            {
                "learner_id": lid,
                "session_id": sid,
                "step_id": "p7_pb3_sum",
                "answer": {
                    "order": ["for i in range(1, 6):", "somme = 0", "    somme = somme + i", "print(somme)"],
                    "total": "15",
                },
                "hint_used": False,
                "hints_level": 0,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(c_err2, 200)
        self.assertFalse(r_err2["is_correct"])
        self.assertEqual(r_err2["error_code"], "init_not_first")

        valid_steps = [
            ("p1_observe", "same_action_diff_student"),
            ("p1_automate", {"strategy": "repeat_once", "note": "répéter une fois pour chaque"}),
            (
                "p2_repetition",
                [
                    "Définir le nombre de répétitions (5)",
                    "Écrire l’instruction à répéter",
                    "Laisser l’ordinateur exécuter les tours automatiquement",
                    "Arrêter l’exécution une fois les 5 tours terminés",
                ],
            ),
            ("p3_keyword", "for"),
            ("p4_indent", "belongs_to_loop"),
            ("p5_range_5", {"numbers": [0, 1, 2, 3, 4], "why_zero": "five_values_from_zero"}),
            ("p5_range_1_6", {"numbers": [1, 2, 3, 4, 5], "rule": "stop_excluded"}),
            ("p5_range_step", {"numbers": [0, 2, 4, 6, 8], "step_meaning": "jump_size"}),
            (
                "p6_predict",
                {"first_i": 1, "exec_count": 5, "last_printed": 5, "stop_reason": "sequence_exhausted"},
            ),
            (
                "p7_pb3_sum",
                {
                    "order": ["somme = 0", "for i in range(1, 6):", "    somme = somme + i", "print(somme)"],
                    "total": "15",
                },
            ),
        ]

        for step_id, ans in valid_steps:
            code_s, res_s, _ = handle_api_request(
                "POST",
                "/api/styles/2/step-attempt",
                {
                    "learner_id": lid,
                    "session_id": sid,
                    "step_id": step_id,
                    "answer": ans,
                    "hint_used": step_id == "p5_range_5",
                    "hints_level": 2 if step_id == "p5_range_5" else 0,
                },
                self.db_path,
                headers=headers,
            )
            self.assertEqual(code_s, 200)
            self.assertTrue(res_s["is_correct"], f"Étape {step_id} devrait réussir : {res_s}")

        code_fin, comp_fin, _ = handle_api_request(
            "POST",
            "/api/styles/2/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "duration_seconds": 320,
                "reflection_text": "La boucle for parcourt chaque valeur de range(début, fin_exclue, pas).",
                "hints_used": 2,
                "mode": "socratic_journey",
                "hints_by_step": {"p5_range_5": 2},
                "reframed_steps": ["p5_range_5"],
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code_fin, 200)
        self.assertEqual(comp_fin["score"], 100.0)
        self.assertEqual(comp_fin["solved_count"], 10)
        self.assertEqual(comp_fin["total_questions"], 10)
        self.assertIn("one_based_confusion", comp_fin["metadata"]["error_patterns"])
        self.assertIn("init_not_first", comp_fin["metadata"]["error_patterns"])
        self.assertIn("style_2", comp_fin["state"]["session"]["completed_stages"])

    def test_06_autonomous_ast_validator_security_and_logic(self) -> None:
        ok = validate_even_numbers_code("for n in range(2, 11, 2):\n    print(n)\n")
        self.assertTrue(ok["valid"])
        self.assertEqual(ok["predicted_output"], [2, 4, 6, 8, 10])
        self.assertEqual(ok["score"], 100)

        almost = validate_even_numbers_code("for n in range(2, 10, 2):\n    print(n)\n")
        self.assertFalse(almost["valid"])
        self.assertEqual(almost["predicted_output"], [2, 4, 6, 8])

        unsafe = validate_even_numbers_code("import os\nos.system('echo hacked')")
        self.assertFalse(unsafe["valid"])
        unsafe_eval = validate_even_numbers_code("eval('1+1')")
        self.assertFalse(unsafe_eval["valid"])

    def test_06b_sum_squares_and_sum_even_ast_lab(self) -> None:
        valid_code = (
            "N = 5\n"
            "somme = 0\n"
            "for i in range(1, N + 1):\n"
            "    somme += i ** 2\n"
            "print('La somme des carrés de 1 à', N, 'est :', somme)\n"
        )
        res_ok = validate_sum_squares_code(valid_code, test_n=5, run_suite=True)
        self.assertTrue(res_ok["valid"])
        self.assertTrue(res_ok["all_tests_passed"])
        self.assertEqual(res_ok["actual_result"], 55)
        self.assertEqual(len(res_ok["trace"]), 5)
        self.assertEqual(res_ok["trace"][-1]["sum"], 55)

        alt_code = (
            "N = 5\n"
            "total = 0\n"
            "for k in range(1, N + 1):\n"
            "    total = total + k * k\n"
            "print(total)\n"
        )
        res_alt = validate_sum_squares_code(alt_code, test_n=5, run_suite=True)
        self.assertTrue(res_alt["valid"])
        self.assertTrue(res_alt["all_tests_passed"])

        off_by_one = (
            "N = 5\n"
            "somme = 0\n"
            "for i in range(1, N):\n"
            "    somme += i ** 2\n"
            "print(somme)\n"
        )
        res_obo = validate_sum_squares_code(off_by_one, test_n=5, run_suite=True)
        self.assertFalse(res_obo["valid"])
        self.assertEqual(res_obo["actual_result"], 30)
        self.assertIn("N", res_obo["diagnostic"]["hint"])

        no_sq = (
            "N = 5\n"
            "somme = 0\n"
            "for i in range(1, N + 1):\n"
            "    somme += i\n"
            "print(somme)\n"
        )
        res_nsq = validate_sum_squares_code(no_sq, test_n=5, run_suite=False)
        self.assertFalse(res_nsq["valid"])
        self.assertEqual(res_nsq["actual_result"], 15)

        overwrite = (
            "N = 5\n"
            "somme = 0\n"
            "for i in range(1, N + 1):\n"
            "    somme = i ** 2\n"
            "print(somme)\n"
        )
        res_ovw = validate_sum_squares_code(overwrite, test_n=5, run_suite=False)
        self.assertFalse(res_ovw["valid"])
        self.assertEqual(res_ovw["actual_result"], 25)

        uninit = "N = 5\nfor i in range(1, N + 1):\n    somme += i ** 2\nprint(somme)\n"
        res_uninit = validate_sum_squares_code(uninit, test_n=5, run_suite=False)
        self.assertFalse(res_uninit["valid"])
        self.assertEqual(res_uninit["error_type"], "NameError")

        res_sec = validate_sum_squares_code("import sys\neval('55')", test_n=5, run_suite=False)
        self.assertFalse(res_sec["valid"])

        even_ok = (
            "N = 10\n"
            "s = 0\n"
            "for i in range(1, N + 1):\n"
            "    if i % 2 == 0:\n"
            "        s += i\n"
            "print(s)\n"
        )
        res_even = validate_sum_even_code(even_ok, test_n=10, run_suite=True)
        self.assertTrue(res_even["valid"])
        self.assertTrue(res_even["all_tests_passed"])
        self.assertEqual(res_even["actual_result"], 30)

    def test_06c_style3_lab_progress_validate_complete_endpoints(self) -> None:
        learner_data, headers = self._register_student("Ines", "Fassi")
        lid = learner_data["learner"]["id"]
        sid = learner_data["session"]["id"]

        code_p, resp_p, _ = handle_api_request(
            "POST",
            "/api/styles/3/progress",
            {
                "learner_id": lid,
                "session_id": sid,
                "plan_text": "Parcourir de 1 à N et additionner les carrés.",
                "hypothesis_text": "Utiliser range(1, N + 1) et somme += i ** 2",
                "code": "N = 5\nsomme = 0\n",
                "hints_levels": [1, 2],
                "duration_seconds": 42,
                "active_tab": "lab",
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code_p, 200)
        self.assertTrue(resp_p["saved"])
        self.assertEqual(resp_p["state"]["styles"]["3"]["metadata"]["hints_levels"], [1, 2])
        self.assertFalse(resp_p["state"]["styles"]["3"]["completed"])

        bad_code = "N = 5\nsomme = 0\nfor i in range(1, N):\n    somme += i ** 2\nprint(somme)\n"
        c1, v1, _ = handle_api_request(
            "POST",
            "/api/styles/3/validate",
            {
                "learner_id": lid,
                "session_id": sid,
                "mode": "sum_squares",
                "code": bad_code,
                "hint_used": True,
                "test_n": 5,
                "run_suite": True,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(c1, 200)
        self.assertFalse(v1["valid"])
        self.assertEqual(len(v1["attempts"]), 1)

        good_code = "N = 5\nsomme = 0\nfor i in range(1, N + 1):\n    somme += i ** 2\nprint(somme)\n"
        c2, v2, _ = handle_api_request(
            "POST",
            "/api/styles/3/validate",
            {
                "learner_id": lid,
                "session_id": sid,
                "mode": "sum_squares",
                "code": good_code,
                "hint_used": True,
                "test_n": 5,
                "run_suite": True,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(c2, 200)
        self.assertTrue(v2["valid"])
        self.assertEqual(len(v2["attempts"]), 2)

        even_code = "N = 10\ns = 0\nfor k in range(2, N + 1, 2):\n    s += k\nprint(s)\n"
        c3, comp, _ = handle_api_request(
            "POST",
            "/api/styles/3/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "mission": "sum_squares",
                "code": good_code,
                "secondary_code": even_code,
                "duration_seconds": 195,
                "hints_used": 2,
                "hints_levels": [1, 2],
                "plan_text": "Parcourir de 1 à N et additionner les carrés.",
                "hypothesis_text": "Utiliser range(1, N + 1)",
                "reflections": {
                    "how_started": "J'ai testé N=5 à la main.",
                    "chosen_strategy": "Boucle for avec accumulateur somme.",
                    "main_difficulty": "Comprendre que range(1, N) exclut N.",
                },
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(c3, 200)
        self.assertEqual(comp["score"], 100)
        self.assertTrue(comp["state"]["styles"]["3"]["completed"])
        self.assertTrue(comp["state"]["styles"]["3"]["metadata"]["secondary_valid"])
        self.assertEqual(len(comp["state"]["style_3_attempts"]), 2)
        self.assertIn("style_3", comp["state"]["session"]["completed_stages"])

    def test_07_final_assessment_scoring(self) -> None:
        learner_data, headers = self._register_student("Amine", "Chraibi")
        lid = learner_data["learner"]["id"]
        sid = learner_data["session"]["id"]

        answers = {str(q["id"]): q["correct_index"] for q in FINAL_ASSESSMENT_QUESTIONS}
        code, res, _ = handle_api_request(
            "POST",
            "/api/assessment/submit",
            {"learner_id": lid, "session_id": sid, "answers": answers, "duration_seconds": 300},
            self.db_path,
            headers=headers,
        )
        self.assertEqual(code, 200)
        self.assertEqual(res["score"], 15)
        self.assertEqual(res["percentage"], 100.0)
        self.assertEqual(len(res["corrections"]), 15)

    def test_08_experience_feedback_and_report_generation(self) -> None:
        learner_data, headers = self._register_student("Lina", "Kabbaj")
        lid = learner_data["learner"]["id"]
        sid = learner_data["session"]["id"]

        fb_payload = {
            "learner_id": lid,
            "session_id": sid,
            "ratings": {
                "style_1": {"comprehension": 5, "clarte": 5, "participation": 2, "motivation": 3, "autonomie": 2, "memorisation": 4, "confiance": 3},
                "style_2": {"comprehension": 5, "clarte": 5, "participation": 5, "motivation": 5, "autonomie": 4, "memorisation": 5, "confiance": 5},
                "style_3": {"comprehension": 3, "clarte": 3, "participation": 5, "motivation": 4, "autonomie": 5, "memorisation": 4, "confiance": 4},
            },
            "easiest_style": "style_1",
            "most_active_style": "style_2",
            "most_autonomous_style": "style_3",
            "preferred_style": "style_2",
            "why_preferred": "Les questions progressives m'ont aidée à comprendre le pourquoi de range().",
            "comment": "Parcours très clair.",
        }
        code, resp, _ = handle_api_request(
            "POST", "/api/feedback", fb_payload, self.db_path, headers=headers
        )
        self.assertEqual(code, 200)
        self.assertEqual(resp["report"]["learner_name"], "Lina Kabbaj")
        self.assertEqual(resp["report"]["feedback"]["preferred_style"], "style_2")

    def test_09_teacher_private_account_dashboard_and_csv(self) -> None:
        # Accès enseignant refusé sans authentification
        c_unauth, _, _ = handle_api_request("GET", "/api/teacher/dashboard", None, self.db_path)
        self.assertEqual(c_unauth, 401)
        c_csv_unauth, _, _ = handle_api_request("GET", "/api/teacher/export.csv", None, self.db_path)
        self.assertEqual(c_csv_unauth, 401)

        # Statut initial avant configuration
        c_status, status_data, _ = handle_api_request(
            "GET", "/api/teacher/auth-status", None, self.db_path
        )
        self.assertEqual(c_status, 200)
        self.assertFalse(status_data["configured"])
        self.assertEqual(status_data["mode"], "setup_required")

        # Création de l'unique compte privé enseignant
        c_setup, setup_data, _ = handle_api_request(
            "POST",
            "/api/teacher/setup",
            {"username": "Prof_Master", "password": "teacher-password-2026"},
            self.db_path,
        )
        self.assertEqual(c_setup, 201)
        self.assertTrue(setup_data["token"])

        # Création d'un deuxième compte enseignant refusée
        c_setup2, _, _ = handle_api_request(
            "POST",
            "/api/teacher/setup",
            {"username": "Intrus", "password": "other-password"},
            self.db_path,
        )
        self.assertEqual(c_setup2, 409)

        # Connexion avec mauvais mot de passe refusée
        c_bad_login, _, _ = handle_api_request(
            "POST",
            "/api/teacher/login",
            {"username": "Prof_Master", "password": "wrong-password"},
            self.db_path,
        )
        self.assertEqual(c_bad_login, 401)

        # Connexion valide
        c_login, login_data, _ = handle_api_request(
            "POST",
            "/api/teacher/login",
            {"username": "Prof_Master", "password": "teacher-password-2026"},
            self.db_path,
        )
        self.assertEqual(c_login, 200)
        teacher_headers = {"Authorization": f"Bearer {login_data['token']}"}

        # Dashboard vide avec authentification enseignant
        code_empty, empty_dash, _ = handle_api_request(
            "GET", "/api/teacher/dashboard", None, self.db_path, headers=teacher_headers
        )
        self.assertEqual(code_empty, 200)
        self.assertEqual(empty_dash["kpis"]["total_learners"], 0)

        # Ajout d'un étudiant complet + vérification IDOR inter-étudiants
        ld, student_headers = self._register_student("Tarik", "El Fassi", "pass-tarik")
        lid, sid = ld["learner"]["id"], ld["session"]["id"]

        ld2, student2_headers = self._register_student("Omar", "Bennani", "pass-omar")
        idor_code, _, _ = handle_api_request(
            "GET", f"/api/learners/{lid}/state", None, self.db_path, headers=student2_headers
        )
        self.assertEqual(idor_code, 403)

        handle_api_request(
            "POST",
            "/api/styles/3/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "code": "for x in range(2, 11, 2):\n    print(x)",
                "duration_seconds": 140,
                "hints_used": 0,
                "solution_viewed": False,
                "difficulties": "Aucune",
                "strategy": "Paramètre pas=2",
                "needed_hints": "Non",
            },
            self.db_path,
            headers=student_headers,
        )

        code_dash, dash, _ = handle_api_request(
            "GET", "/api/teacher/dashboard", None, self.db_path, headers=teacher_headers
        )
        self.assertEqual(code_dash, 200)
        self.assertEqual(dash["kpis"]["total_learners"], 2)
        self.assertEqual(dash["kpis"]["style_averages"]["style_3"]["avg_score"], 100.0)
        tarik_row = next(r for r in dash["learners"] if r["learner_id"] == lid)
        self.assertEqual(tarik_row["first_name"], "Tarik")
        self.assertEqual(tarik_row["last_name"], "El Fassi")

        code_csv, csv_body, ctype = handle_api_request(
            "GET", "/api/teacher/export.csv", None, self.db_path, headers=teacher_headers
        )
        self.assertEqual(code_csv, 200)
        self.assertIn("text/csv", ctype)
        self.assertIn("Nom de famille", csv_body)
        self.assertIn("El Fassi", csv_body)
        self.assertIn("Tarik", csv_body)

    def test_10_teacher_student_full_report_and_all_stages_completion(self) -> None:
        handle_api_request(
            "POST",
            "/api/teacher/setup",
            {"username": "Prof_Bilan", "password": "teacher-password-2026"},
            self.db_path,
        )
        _, login_data, _ = handle_api_request(
            "POST",
            "/api/teacher/login",
            {"username": "Prof_Bilan", "password": "teacher-password-2026"},
            self.db_path,
        )
        teacher_headers = {"Authorization": f"Bearer {login_data['token']}"}

        # Étudiant 1 : parcours partiel
        ld1, h1 = self._register_student("Amina", "Mansour", "pass-amina")
        lid1, sid1 = ld1["learner"]["id"], ld1["session"]["id"]

        # Étudiant 2 : toutes les 8 étapes complétées
        ld2, h2 = self._register_student("Yassine", "Berrada", "pass-yassine")
        lid2, sid2 = ld2["learner"]["id"], ld2["session"]["id"]

        handle_api_request(
            "POST",
            "/api/activities/intro",
            {"learner_id": lid2, "session_id": sid2, "choice": "automate_structure"},
            self.db_path,
            headers=h2,
        )
        handle_api_request(
            "POST",
            "/api/styles/1/complete",
            {
                "learner_id": lid2,
                "session_id": sid2,
                "challenge_results": {"mq_1": True, "mq_2": True, "mq_3": True, "mq_4": True, "mq_5": True},
                "duration_seconds": 120,
            },
            self.db_path,
            headers=h2,
        )
        handle_api_request(
            "POST",
            "/api/styles/2/complete",
            {
                "learner_id": lid2,
                "session_id": sid2,
                "duration_seconds": 180,
                "reflection_text": "La boucle for itère automatiquement sur range().",
            },
            self.db_path,
            headers=h2,
        )
        handle_api_request(
            "POST",
            "/api/styles/3/complete",
            {
                "learner_id": lid2,
                "session_id": sid2,
                "mission": "sum_squares",
                "code": "N = 5\nsomme = 0\nfor i in range(1, N + 1):\n    somme += i ** 2\nprint(somme)\n",
                "duration_seconds": 210,
                "reflections": {
                    "how_started": "Test manuel avec N=5",
                    "chosen_strategy": "Accumulateur somme",
                    "main_difficulty": "Borne N+1",
                },
            },
            self.db_path,
            headers=h2,
        )
        handle_api_request(
            "POST",
            f"/api/sessions/{sid2}/progress",
            {"current_stage": "assessment", "completed_stage": "comparison"},
            self.db_path,
            headers=h2,
        )
        answers = {str(q["id"]): q["correct_index"] for q in FINAL_ASSESSMENT_QUESTIONS}
        handle_api_request(
            "POST",
            "/api/assessment/submit",
            {"learner_id": lid2, "session_id": sid2, "answers": answers, "duration_seconds": 240},
            self.db_path,
            headers=h2,
        )
        handle_api_request(
            "POST",
            "/api/feedback",
            {
                "learner_id": lid2,
                "session_id": sid2,
                "ratings": {
                    "style_1": {"comprehension": 4, "clarte": 5, "participation": 3, "motivation": 4, "autonomie": 3, "memorisation": 4, "confiance": 4},
                    "style_2": {"comprehension": 5, "clarte": 5, "participation": 5, "motivation": 5, "autonomie": 4, "memorisation": 5, "confiance": 5},
                    "style_3": {"comprehension": 4, "clarte": 4, "participation": 5, "motivation": 5, "autonomie": 5, "memorisation": 5, "confiance": 4},
                },
                "easiest_style": "style_1",
                "most_active_style": "style_2",
                "most_autonomous_style": "style_3",
                "preferred_style": "style_2",
                "why_preferred": "Questions progressives très claires.",
                "comment": "Très bon laboratoire.",
            },
            self.db_path,
            headers=h2,
        )

        # Vérification des statuts de progression dans le tableau de bord
        c_dash, dash, _ = handle_api_request(
            "GET", "/api/teacher/dashboard", None, self.db_path, headers=teacher_headers
        )
        self.assertEqual(c_dash, 200)
        r1 = next(r for r in dash["learners"] if r["learner_id"] == lid1)
        r2 = next(r for r in dash["learners"] if r["learner_id"] == lid2)
        self.assertFalse(r1["all_stages_completed"])
        self.assertLess(r1["progress_percentage"], 100)
        self.assertTrue(r2["all_stages_completed"])
        self.assertEqual(r2["progress_percentage"], 100)

        # Vérification du filtre ?status=all_completed
        c_filt, filt_dash, _ = handle_api_request(
            "GET", "/api/teacher/dashboard?status=all_completed", None, self.db_path, headers=teacher_headers
        )
        self.assertEqual(c_filt, 200)
        self.assertEqual(len(filt_dash["learners"]), 1)
        self.assertEqual(filt_dash["learners"][0]["learner_id"], lid2)

        # L'enseignant peut consulter le bilan complet d'un élève sans erreur
        c_state, state_data, _ = handle_api_request(
            "GET", f"/api/learners/{lid2}/state", None, self.db_path, headers=teacher_headers
        )
        self.assertEqual(c_state, 200)
        self.assertEqual(state_data["learner"]["first_name"], "Yassine")
        self.assertIsNotNone(state_data["report"])
        self.assertIsNotNone(state_data["assessment"])
        self.assertIsNotNone(state_data["feedback"])
        self.assertEqual(state_data["assessment"]["percentage"], 100.0)

    def test_11_duration_accuracy_and_freeze_after_completion(self) -> None:
        ld, headers = self._register_student("Rania", "Bensaid", "pass-rania")
        lid, sid = ld["learner"]["id"], ld["session"]["id"]

        # Style 1 : progression enregistre bien duration_seconds, puis finalisation fige la durée
        _, p1, _ = handle_api_request(
            "POST",
            "/api/styles/1/progress",
            {
                "learner_id": lid,
                "session_id": sid,
                "current_step": 4,
                "highest_step": 4,
                "completed_steps": [1, 2, 3],
                "tokens_explored": ["for"],
                "mini_checks": {},
                "duration_seconds": 75,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(p1["state"]["styles"]["1"]["duration_seconds"], 75)

        _, c1, _ = handle_api_request(
            "POST",
            "/api/styles/1/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "challenge_results": {"mq_1": True, "mq_2": True, "mq_3": True, "mq_4": True, "mq_5": True},
                "duration_seconds": 110,
                "tokens_explored": ["for", "range()"],
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(c1["state"]["styles"]["1"]["duration_seconds"], 110)

        # Une sauvegarde ultérieure après complétion ne doit plus gonfler la durée
        _, p1_after, _ = handle_api_request(
            "POST",
            "/api/styles/1/progress",
            {
                "learner_id": lid,
                "session_id": sid,
                "current_step": 9,
                "highest_step": 9,
                "completed_steps": [1, 2, 3, 4, 5, 6, 7, 8, 9],
                "tokens_explored": ["for", "range()"],
                "mini_checks": {},
                "duration_seconds": 999,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(p1_after["state"]["styles"]["1"]["duration_seconds"], 110)

        # Style 2 : même verrouillage après complétion
        handle_api_request(
            "POST",
            "/api/styles/2/progress",
            {
                "learner_id": lid,
                "session_id": sid,
                "current_step_id": "p3_keyword",
                "completed_step_ids": ["p1_observe"],
                "hints_by_step": {},
                "reframed_steps": [],
                "duration_seconds": 90,
            },
            self.db_path,
            headers=headers,
        )
        _, c2, _ = handle_api_request(
            "POST",
            "/api/styles/2/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "duration_seconds": 165,
                "reflection_text": "Synthèse",
                "mode": "socratic_journey",
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(c2["state"]["styles"]["2"]["duration_seconds"], 165)

        _, p2_after, _ = handle_api_request(
            "POST",
            "/api/styles/2/progress",
            {
                "learner_id": lid,
                "session_id": sid,
                "current_step_id": "p1_observe",
                "completed_step_ids": ["p1_observe"],
                "hints_by_step": {},
                "reframed_steps": [],
                "duration_seconds": 5265,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(p2_after["state"]["styles"]["2"]["duration_seconds"], 165)

        # Style 3 : même verrouillage après complétion
        _, c3, _ = handle_api_request(
            "POST",
            "/api/styles/3/complete",
            {
                "learner_id": lid,
                "session_id": sid,
                "mission": "sum_squares",
                "code": "N = 5\nsomme = 0\nfor i in range(1, N + 1):\n    somme += i ** 2\nprint(somme)\n",
                "duration_seconds": 240,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(c3["state"]["styles"]["3"]["duration_seconds"], 240)

        _, p3_after, _ = handle_api_request(
            "POST",
            "/api/styles/3/progress",
            {
                "learner_id": lid,
                "session_id": sid,
                "duration_seconds": 5265,
            },
            self.db_path,
            headers=headers,
        )
        self.assertEqual(p3_after["state"]["styles"]["3"]["duration_seconds"], 240)


if __name__ == "__main__":
    unittest.main(verbosity=2)
