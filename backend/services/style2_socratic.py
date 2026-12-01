"""Moteur pédagogique adaptatif et validation sécurisée pour Style 2 (Questionnement guidé)."""
import ast
import re
from typing import Any, Dict, List, Optional

from backend.services.ast_validator import _run_controlled_ast_program

SOCRATIC_STEPS_CATALOG: List[Dict[str, Any]] = [
    {
        "id": "p1_observe",
        "phase": 1,
        "phase_title": "Découvrir le problème",
        "title": "Envoyer un message à 5 étudiants",
        "concept": "Identifier une répétition dans une situation concrète",
        "hints": [
            "Regardez le verbe d'action au début de chaque instruction : est-ce la même action à chaque fois ?",
            "Sur les 5 lignes, l'action d'envoi reste identique ; seul le numéro ou le destinataire change.",
            "L'action répétée est l'envoi du message « Bienvenue » à chaque étudiant, 5 fois de suite.",
        ],
        "reframe": {
            "analogy": "Imaginez que vous deviez écrire à la main 5 invitations identiques sur des enveloppes : seul le prénom sur l'enveloppe change, le geste d'écrire la lettre reste le même.",
            "simpler_question": "Dans ces 5 lignes, qu'est-ce qui est copié-collé à l'identique ?",
            "example": "Envoyer('Bienvenue', Etudiant_1) ... Envoyer('Bienvenue', Etudiant_5)",
        },
    },
    {
        "id": "p1_automate",
        "phase": 1,
        "phase_title": "Découvrir le problème",
        "title": "Éviter d'écrire 5 fois la même ligne",
        "concept": "Formuler le besoin d'automatisation",
        "hints": [
            "Si vous deviez écrire à 500 étudiants, vous ne voudriez pas copier 500 lignes.",
            "Cherchez comment formuler une règle unique du type : « Pour chaque étudiant, faire... ».",
            "L'idée clé est de demander à l'ordinateur de répéter automatiquement une seule instruction.",
        ],
        "reframe": {
            "analogy": "Plutôt que d'appeler un ascenseur étage par étage à la main, vous lui donnez une consigne automatique : « Parcours ces étages un par un ».",
            "simpler_question": "Quelle consigne courte donneriez-vous à un assistant pour qu'il envoie le message aux 5 étudiants sans le réécrire 5 fois ?",
            "example": "« Répète cette action pour chacun des 5 étudiants »",
        },
    },
    {
        "id": "p2_repetition",
        "phase": 2,
        "phase_title": "Principe de répétition",
        "title": "Structurer une répétition automatisée",
        "concept": "Distinguer exécution manuelle et répétition automatisée",
        "hints": [
            "Avant de répéter quoi que ce soit, il faut savoir quoi faire et combien de fois.",
            "Commencez par fixer le cadre (combien de tours et quelle action), puis l'ordinateur enchaîne les tours jusqu'à la fin.",
            "Ordre logique : 1) Fixer le nombre de tours, 2) Préciser l'action, 3) Répéter automatiquement, 4) S'arrêter à la limite.",
        ],
        "reframe": {
            "analogy": "Un coach sportif dit : « Fais 5 tours de piste, cours à chaque tour, et arrête-toi après le 5e ».",
            "simpler_question": "Dans quel ordre prépare-t-on une répétition avant qu'elle s'arrête ?",
            "example": "Définir la cible (5) → Décrire l'action → Exécuter chaque tour → Terminer.",
        },
    },
    {
        "id": "p3_keyword",
        "phase": 3,
        "phase_title": "Découvrir la boucle for",
        "title": "Le mot-clé Python de la répétition",
        "concept": "Rôle du mot-clé for",
        "hints": [
            "En français, on lit : « POUR chaque tour de 1 à 5, afficher Bonjour ».",
            "Python utilise des mots-clés anglais très courts : « pour » se traduit par un mot de 3 lettres.",
            "C'est le mot-clé `for` qui ouvre une boucle bornée en Python.",
        ],
        "reframe": {
            "analogy": "`if` veut dire « si » (pour poser une condition). Quel mot anglais veut dire « pour » ?",
            "simpler_question": "Quel mot de 3 lettres traduit « pour » en anglais ?",
            "example": "POUR chaque élève → FOR each student",
        },
    },
    {
        "id": "p4_indent",
        "phase": 4,
        "phase_title": "Découvrir la syntaxe",
        "title": "Pourquoi ce décalage vers la droite ?",
        "concept": "Rôle de l'indentation Python",
        "hints": [
            "En Python, il n'y a pas d'accolades `{ }` autour des boucles.",
            "Ce décalage (4 espaces) sert de repère visuel et logique pour savoir quelles lignes sont DANS la boucle.",
            "Sans décalage, Python ne sait pas que `print(\"Bonjour\")` doit être répété et affiche une IndentationError.",
        ],
        "reframe": {
            "analogy": "Dans un plan de texte avec des puces, les sous-points décalés vers la droite appartiennent au titre juste au-dessus.",
            "simpler_question": "Si on enlève les 4 espaces devant `print(...)`, comment Python sait-il si l'instruction appartient à la boucle ?",
            "example": "Décalé = dans la boucle ; Aligné à gauche = en dehors de la boucle.",
        },
    },
    {
        "id": "p5_range_5",
        "phase": 5,
        "phase_title": "Découvrir range()",
        "title": "Explorer range(5) sur la ligne numérique",
        "concept": "Départ à 0 par défaut dans range(n)",
        "hints": [
            "Combien de nombres compte-t-on si l'on part de 0 et qu'on s'arrête juste avant 5 ?",
            "En informatique, on commence très souvent à compter à l'indice 0 (0, 1, 2, 3, 4 = 5 valeurs !).",
            "Sélectionnez exactement les 5 valeurs : 0, 1, 2, 3 et 4 (le 5 est exclu).",
        ],
        "reframe": {
            "analogy": "Au rez-de-chaussée (étage 0), si un immeuble a 5 niveaux numérotés à partir de 0, les niveaux sont 0, 1, 2, 3, 4.",
            "simpler_question": "En partant de 0, quels sont les 5 premiers nombres entiers ?",
            "example": "0, 1, 2, 3, 4 → il y en a bien 5, et 5 n'en fait pas partie !",
        },
    },
    {
        "id": "p5_range_1_6",
        "phase": 5,
        "phase_title": "Découvrir range()",
        "title": "Préciser un début et une fin : range(1, 6)",
        "concept": "Borne de départ incluse et borne de fin exclue",
        "hints": [
            "Le premier nombre (1) indique où démarrer : il est toujours inclus.",
            "Le second nombre (6) joue le rôle de barrière d'arrêt : on s'arrête juste avant lui.",
            "Cliquez sur 1, 2, 3, 4 et 5 sur la ligne numérique (sans inclure 6).",
        ],
        "reframe": {
            "analogy": "Si une course commence au kilomètre 1 et s'arrête avant d'atteindre la ligne 6, vous validez les bornes 1, 2, 3, 4 et 5.",
            "simpler_question": "Entre 1 (inclus) et 6 (exclu), quels entiers obtient-on ?",
            "example": "range(1, 6) → [1, 2, 3, 4, 5]",
        },
    },
    {
        "id": "p5_range_step",
        "phase": 5,
        "phase_title": "Découvrir range()",
        "title": "Maîtriser le pas : range(0, 10, 2)",
        "concept": "Les 3 paramètres start, stop, step",
        "hints": [
            "Le 1er nombre (0) est le départ, le 2e (10) est la limite exclue, le 3e (2) indique de combien on saute à chaque pas.",
            "En partant de 0 et en ajoutant +2 à chaque fois, on passe par 0, 2, 4, 6, 8... puis on s'arrête avant 10.",
            "Sélectionnez 0, 2, 4, 6, 8 et associez : start = départ, stop = limite exclue, step = pas.",
        ],
        "reframe": {
            "analogy": "Vous montez un escalier de 10 marches en sautant 2 marches à la fois depuis la marche 0, sans poser le pied sur la 10e.",
            "simpler_question": "Si on part de 0 en ajoutant 2 à chaque saut et qu'on doit rester strictement sous 10, où pose-t-on le pied ?",
            "example": "0 → +2 → 2 → +2 → 4 → +2 → 6 → +2 → 8 (le saut suivant 10 est exclu).",
        },
    },
    {
        "id": "p6_predict",
        "phase": 6,
        "phase_title": "Fonctionnement de la boucle",
        "title": "Prédire avant de simuler la boucle",
        "concept": "Trace mentale d'exécution et condition d'arrêt",
        "hints": [
            "Lisez `range(1, 6)` : il génère 1, 2, 3, 4, 5. La variable `i` prend chaque valeur dans l'ordre.",
            "À la 1re itération, `i` vaut 1. Au total, il y a 5 nombres dans `range(1, 6)` donc 5 exécutions.",
            "La dernière valeur est 5, et la boucle s'arrête dès que toutes les valeurs de `range(1, 6)` ont été parcourues.",
        ],
        "reframe": {
            "analogy": "Suivez une playlist de 5 chansons numérotées de 1 à 5 : la 1re est la n°1, il y a 5 lectures, la dernière est la n°5, puis le lecteur s'arrête.",
            "simpler_question": "Listez les nombres de `range(1, 6)` : quel est le premier, combien y en a-t-il, et quel est le dernier ?",
            "example": "1, 2, 3, 4, 5 → premier = 1, total = 5, dernier = 5.",
        },
    },
    {
        "id": "p7_pb3_sum",
        "phase": 7,
        "phase_title": "Application guidée",
        "title": "Calculer la somme de 1 à 5",
        "concept": "Accumulation progressive dans une boucle for",
        "hints": [
            "Pour additionner au fil des tours, il faut d'abord préparer une boîte `somme` vide (= 0) AVANT la boucle.",
            "À chaque tour de `range(1, 6)`, on ajoute `i` à `somme`. L'affichage final se fait APRÈS la boucle.",
            "La somme vaut 1 + 2 + 3 + 4 + 5 = 15, et l'ordre est : Initialiser → Boucler → Ajouter `i` → Afficher.",
        ],
        "reframe": {
            "analogy": "Une tirelire commence à 0€. Chaque jour du jour 1 au jour 5, vous ajoutez `i` euros dedans, et vous regardez le total à la fin des 5 jours.",
            "simpler_question": "Que vaut 1 + 2 + 3 + 4 + 5, et doit-on vider la tirelire (somme = 0) avant la boucle ou à chaque tour ?",
            "example": "somme = 0 avant la boucle, puis somme += i dedans.",
        },
    },
]


def get_socratic_catalog() -> List[Dict[str, Any]]:
    """Renvoie les métadonnées publiques du parcours socratique."""
    return SOCRATIC_STEPS_CATALOG


def _error_response(
    step_id: str,
    error_code: str,
    feedback: str,
    encouragement: str = "Essayez d'ajuster votre raisonnement et validez à nouveau.",
) -> Dict[str, Any]:
    step_meta = next((s for s in SOCRATIC_STEPS_CATALOG if s["id"] == step_id), None)
    return {
        "step_id": step_id,
        "is_correct": False,
        "error_code": error_code,
        "feedback": feedback,
        "encouragement": encouragement,
        "hints": step_meta["hints"] if step_meta else [],
        "reframe": step_meta["reframe"] if step_meta else None,
    }


def _success_response(step_id: str, feedback: str, takeaway: str) -> Dict[str, Any]:
    step_meta = next((s for s in SOCRATIC_STEPS_CATALOG if s["id"] == step_id), None)
    return {
        "step_id": step_id,
        "is_correct": True,
        "error_code": None,
        "feedback": feedback,
        "takeaway": takeaway,
        "concept": step_meta["concept"] if step_meta else "",
        "hints": step_meta["hints"] if step_meta else [],
        "reframe": step_meta["reframe"] if step_meta else None,
    }


def evaluate_socratic_step(step_id: str, answer: Any) -> Dict[str, Any]:
    """Évalue de façon déterministe et diagnostique chaque étape du Questionnement guidé."""
    step_meta = next((s for s in SOCRATIC_STEPS_CATALOG if s["id"] == step_id), None)
    if not step_meta:
        raise ValueError(f"Étape socratique inconnue : {step_id}")

    # PHASE 1.1 : Observation
    if step_id == "p1_observe":
        choice = str(answer or "").strip()
        if choice == "same_action_diff_student":
            return _success_response(
                step_id,
                "Exactement ! L'instruction d'envoi reste identique 5 fois, seul le destinataire change d'une ligne à l'autre.",
                "Lorsqu'une même action se répète avec un élément qui varie, un schéma répétitif apparaît.",
            )
        if choice == "different_actions":
            return _error_response(
                step_id,
                "misread_similarity",
                "Observez bien le début de chaque ligne : est-ce vraiment 5 actions différentes, ou toujours la même action d'envoi ?",
            )
        return _error_response(
            step_id,
            "incomplete_observation",
            "Regardez attentivement ce qui est identique sur les 5 lignes et ce qui évolue entre parenthèses.",
        )

    # PHASE 1.2 : Hypothèse ouverte / choix d'automatisation
    if step_id == "p1_automate":
        if isinstance(answer, dict):
            strategy = str(answer.get("strategy", "")).strip()
            note = str(answer.get("note", "")).strip().lower()
        else:
            strategy = ""
            note = str(answer or "").strip().lower()

        keywords = [
            "boucle", "répéter", "repeter", "répétition", "repetition",
            "automat", "chaque", "tous", "étudiant", "etudiant", "for",
            "compteur", "une seule", "une fois", "parcourir",
        ]
        if strategy == "repeat_once" and (len(note) == 0 or len(note) >= 6):
            return _success_response(
                step_id,
                "Excellente intuition ! Au lieu de copier 5 lignes, il suffit d'écrire l'instruction une fois et d'indiquer à l'ordinateur de la répéter.",
                "Automatiser consiste à décrire une règle générale plutôt que de dupliquer manuellement.",
            )
        if not strategy and len(note) >= 10 and any(k in note for k in keywords):
            return _success_response(
                step_id,
                "Très belle hypothèse ! Vous avez formulé le principe d'une répétition automatique appliquée à chaque étudiant.",
                "Automatiser consiste à décrire une règle générale plutôt que de dupliquer manuellement.",
            )
        if strategy == "copy_faster":
            return _error_response(
                step_id,
                "manual_copy_bias",
                "Copier-coller reste manuel : que se passerait-il s'il y avait 2 000 étudiants ou si le message changeait d'une virgule ?",
            )
        return _error_response(
            step_id,
            "vague_hypothesis",
            "Précisez votre idée en expliquant comment exécuter une même instruction plusieurs fois automatiquement (ex. « répéter pour chaque étudiant »).",
        )

    # PHASE 2 : Ordre de répétition automatisée
    if step_id == "p2_repetition":
        expected = [
            "Définir le nombre de répétitions (5)",
            "Écrire l'instruction à répéter",
            "Laisser l'ordinateur exécuter les tours automatiquement",
            "Arrêter l'exécution une fois les 5 tours terminés",
        ]
        norm_answer = [str(x).replace("’", "'").strip() for x in answer] if isinstance(answer, list) else []
        if norm_answer == expected:
            return _success_response(
                step_id,
                "Parfait ! C'est exactement ainsi qu'une répétition automatisée fonctionne : cadre défini, action exécutée à chaque tour, arrêt automatique.",
                "Contrairement à la répétition manuelle, l'ordinateur gère le compteur et l'arrêt tout seul.",
            )
        if len(norm_answer) == 4 and norm_answer[-1] != expected[-1]:
            return _error_response(
                step_id,
                "order_stop_misplaced",
                "Attention à la fin du processus : à quel moment la répétition doit-elle s'arrêter ?",
            )
        return _error_response(
            step_id,
            "order_mismatch",
            "Reclassez les étapes : d'abord ce que l'on prépare avant de lancer les tours, puis l'exécution automatique, et enfin l'arrêt.",
        )

    # PHASE 3.1 : Informations nécessaires pour Python
    if step_id == "p3_count":
        selected = sorted(answer) if isinstance(answer, list) else []
        expected = sorted(["count_or_seq", "instruction"])
        if selected == expected:
            return _success_response(
                step_id,
                "Très juste ! L'ordinateur a uniquement besoin de la suite/du nombre de répétitions et de l'instruction à exécuter.",
                "Une boucle bornée repose sur 2 piliers : combien de fois (ou sur quoi) itérer, et quoi faire.",
            )
        if "screen_size" in selected or "speed" in selected:
            return _error_response(
                step_id,
                "irrelevant_hardware_detail",
                "La taille de l'écran ou la vitesse du PC ne changent pas la logique de l'algorithme : demandez-vous ce qui définit la tâche elle-même.",
            )
        return _error_response(
            step_id,
            "missing_loop_requirement",
            "Sélectionnez exactement les deux informations indispensables : la quantité de répétitions et l'action à répéter.",
        )

    # PHASE 3.2 : Découverte du mot-clé for
    if step_id == "p3_keyword":
        choice = str(answer or "").strip()
        if choice == "for":
            return _success_response(
                step_id,
                "Bravo ! `for` (qui signifie « pour ») introduit en Python une boucle qui parcourt un nombre connu d'éléments.",
                "La boucle `for` automatise la répétition sans dupliquer les lignes.",
            )
        if choice == "if":
            return _error_response(
                step_id,
                "if_vs_for",
                "`if` signifie « si » : il sert à tester une condition une fois, pas à répéter une action plusieurs fois.",
            )
        if choice == "def":
            return _error_response(
                step_id,
                "def_vs_for",
                "`def` sert à créer une fonction réutilisable, mais pas directement à lancer une boucle de répétition.",
            )
        return _error_response(
            step_id,
            "wrong_keyword",
            "Cherchez le mot anglais qui signifie « pour » (comme dans : « pour chaque tour, affiche Bonjour »).",
        )

    # PHASE 4.1 : Cliquer sur la variable i + son rôle
    if step_id == "p4_var":
        token = str((answer or {}).get("token", "")).strip() if isinstance(answer, dict) else ""
        role = str((answer or {}).get("role", "")).strip() if isinstance(answer, dict) else ""
        if token == "i" and role == "takes_each_value":
            return _success_response(
                step_id,
                "Excellent ! `i` est la variable de boucle : elle sert d'étiquette temporaire et prend successivement chaque valeur générée.",
                "`i` évolue automatiquement à chaque tour de boucle.",
            )
        if token and token != "i":
            return _error_response(
                step_id,
                "wrong_token_clicked",
                f"Vous avez cliqué sur `{token}`, qui est un élément fixe du langage Python. Cliquez sur la lettre qui représente le nom de variable après `for`.",
            )
        if token == "i" and role != "takes_each_value":
            return _error_response(
                step_id,
                "wrong_variable_role",
                "Vous avez bien repéré `i`, mais attention à son rôle : elle ne reste pas figée, son contenu change à chaque itération.",
            )
        return _error_response(
            step_id,
            "incomplete_token_step",
            "Cliquez d'abord sur la variable dans le code ci-dessus, puis choisissez son rôle.",
        )

    # PHASE 4.2 : Cliquer sur : et rôle de in range(5)
    if step_id == "p4_in_range":
        token = str((answer or {}).get("token", "")).strip() if isinstance(answer, dict) else ""
        role = str((answer or {}).get("role", "")).strip() if isinstance(answer, dict) else ""
        if token == "colon" and role == "in_iterates_range":
            return _success_response(
                step_id,
                "Bravo ! `in` indique que `i` puise ses valeurs dans `range(5)`, et `:` ouvre le bloc d'instructions à répéter.",
                "`in` relie la variable à la séquence, et `:` annonce le bloc indenté.",
            )
        if token != "colon":
            return _error_response(
                step_id,
                "missing_colon_focus",
                "Regardez tout à la fin de la première ligne : quel signe de ponctuation annonce ce qui va suivre ?",
            )
        return _error_response(
            step_id,
            "wrong_in_range_role",
            "Vous avez bien identifié les deux-points `:`. Pour `in range(5)`, demandez-vous d'où proviennent les valeurs prises par `i`.",
        )

    # PHASE 4.3 : Indentation
    if step_id == "p4_indent":
        choice = str(answer or "").strip()
        if choice == "belongs_to_loop":
            return _success_response(
                step_id,
                "Parfait ! En Python, l'indentation (le décalage de 4 espaces) délimite exactement quelles lignes font partie du bloc répété.",
                "Toute ligne indentée sous `for` est répétée ; une ligne alignée à gauche s'exécute après la boucle.",
            )
        if choice == "aesthetic_only":
            return _error_response(
                step_id,
                "indentation_myth",
                "Contrairement à d'autres langages, en Python le décalage n'est jamais décoratif : si on l'enlève, Python refuse d'exécuter la boucle !",
            )
        return _error_response(
            step_id,
            "wrong_indentation_reason",
            "Testez l'interrupteur visuel ci-dessus : que se passe-t-il quand `print(...)` est aligné à gauche vs décalé ?",
        )

    # PHASE 5.1 : range(5) sur ligne numérique
    if step_id == "p5_range_5":
        nums = sorted({int(x) for x in (answer or {}).get("numbers", [])}) if isinstance(answer, dict) else []
        why_zero = str((answer or {}).get("why_zero", "")).strip() if isinstance(answer, dict) else ""
        if nums == [0, 1, 2, 3, 4] and why_zero == "five_values_from_zero":
            return _success_response(
                step_id,
                "Exact ! `range(5)` génère 5 valeurs en partant de 0 par défaut : 0, 1, 2, 3, 4 (5 est exclu).",
                "`range(n)` démarre toujours à 0 et génère exactement `n` entiers de `0` à `n - 1`.",
            )
        if nums == [1, 2, 3, 4, 5]:
            return _error_response(
                step_id,
                "one_based_confusion",
                "Piège classique ! En Python, quand on donne un seul nombre `range(5)`, le comptage commence à 0 (et non à 1), et 5 est exclu.",
            )
        if nums == [0, 1, 2, 3, 4, 5]:
            return _error_response(
                step_id,
                "stop_included_confusion",
                "Vous avez bien démarré à 0, mais cela ferait 6 valeurs ! En Python, la borne 5 est exclue : on s'arrête à 4.",
            )
        if nums == [0, 1, 2, 3, 4] and why_zero != "five_values_from_zero":
            return _error_response(
                step_id,
                "why_zero_unclear",
                "Les 5 valeurs sur la ligne numérique sont justes ! Complétez la justification sur le fait que compter 5 valeurs depuis 0 mène à 4.",
            )
        return _error_response(
            step_id,
            "range_5_mismatch",
            "Sélectionnez exactement les valeurs générées par `range(5)` sur la ligne numérique (départ à 0, arrêt avant 5).",
        )

    # PHASE 5.2 : range(1, 6)
    if step_id == "p5_range_1_6":
        nums = sorted({int(x) for x in (answer or {}).get("numbers", [])}) if isinstance(answer, dict) else []
        rule = str((answer or {}).get("rule", "")).strip() if isinstance(answer, dict) else ""
        if nums == [1, 2, 3, 4, 5] and rule == "stop_excluded":
            return _success_response(
                step_id,
                "Bravo ! `range(1, 6)` inclut le point de départ 1, mais s'arrête juste avant la borne de fin 6.",
                "Dans `range(start, stop)`, `start` est inclus et `stop` est toujours exclu.",
            )
        if 6 in nums:
            return _error_response(
                step_id,
                "stop_included_in_1_6",
                "Attention : vous avez sélectionné 6 ! En Python, la deuxième valeur `6` sert de limite d'arrêt et n'est jamais produite.",
            )
        if 0 in nums:
            return _error_response(
                step_id,
                "started_at_zero_instead_of_one",
                "Ici, le premier paramètre est `1` (et non 0) : la séquence commence donc à 1.",
            )
        return _error_response(
            step_id,
            "range_1_6_mismatch",
            "Vérifiez les bornes sur la ligne numérique : on démarre à 1 (inclus) et on s'arrête juste avant 6.",
        )

    # PHASE 5.3 : range(0, 10, 2)
    if step_id == "p5_range_step":
        nums = sorted({int(x) for x in (answer or {}).get("numbers", [])}) if isinstance(answer, dict) else []
        step_meaning = str((answer or {}).get("step_meaning", "")).strip() if isinstance(answer, dict) else ""
        if nums == [0, 2, 4, 6, 8] and step_meaning == "jump_size":
            return _success_response(
                step_id,
                "Maîtrise complète ! `range(0, 10, 2)` part de 0, saute de +2 en +2 et s'arrête avant 10 : 0, 2, 4, 6, 8.",
                "`start` = début, `stop` = limite exclue, `step` = pas d'avancement.",
            )
        if 10 in nums:
            return _error_response(
                step_id,
                "ten_included_in_step",
                "Presque ! 10 est égal à la borne `stop = 10` : comme `stop` est toujours exclu, 10 n'est pas généré.",
            )
        if nums == [0, 2, 4, 6, 8] and step_meaning != "jump_size":
            return _error_response(
                step_id,
                "step_meaning_confusion",
                "Votre sélection sur la ligne numérique est exacte ! Précisez maintenant que le 3e nombre (`2`) indique l'écart entre deux valeurs.",
            )
        return _error_response(
            step_id,
            "range_step_mismatch",
            "Partez de 0, ajoutez +2 à chaque saut, et arrêtez-vous strictement avant 10.",
        )

    # PHASE 6 : Prédiction avant simulation
    if step_id == "p6_predict":
        if not isinstance(answer, dict):
            return _error_response(step_id, "invalid_payload", "Complétez toutes les prédictions avant de lancer la simulation.")
        try:
            first_i = int(answer.get("first_i"))
            exec_count = int(answer.get("exec_count"))
            last_printed = int(answer.get("last_printed"))
        except (TypeError, ValueError):
            return _error_response(step_id, "missing_numeric_prediction", "Indiquez des nombres entiers pour vos prédictions.")
        stop_reason = str(answer.get("stop_reason", "")).strip()

        errors = []
        if first_i != 1:
            errors.append("la première valeur de `i` est 1 (car `range(1, 6)` commence à 1)")
        if exec_count != 5:
            errors.append("le nombre d'exécutions est 5 (pour les valeurs 1, 2, 3, 4, 5)")
        if last_printed != 5:
            errors.append("la dernière valeur affichée est 5 (car la borne 6 est exclue)")
        if stop_reason != "sequence_exhausted":
            errors.append("la boucle s'arrête d'elle-même dès que toutes les valeurs de `range(1, 6)` ont été parcourues")

        if not errors:
            return _success_response(
                step_id,
                "Toutes vos prédictions sont exactes ! Lancez maintenant la simulation pas à pas ci-dessous pour observer chaque itération en direct.",
                "Une boucle `for` suit un cycle précis : affectation de `i` → exécution du bloc → valeur suivante jusqu'à épuisement.",
            )
        return _error_response(
            step_id,
            "prediction_mismatch",
            "Ajustez votre prédiction avant l'animation : " + " ; ".join(errors) + ".",
        )

    # PHASE 7.1 : Bienvenue 3 fois
    if step_id == "p7_pb1_welcome":
        var_name = str((answer or {}).get("var", "")).strip() if isinstance(answer, dict) else ""
        arg = str((answer or {}).get("arg", "")).strip() if isinstance(answer, dict) else ""
        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", var_name) or var_name in ("for", "in", "range", "print"):
            return _error_response(
                step_id,
                "invalid_loop_var",
                "Le nom après `for` doit être un nom de variable valide (ex. `i`, `tour` ou `_`), jamais un mot-clé réservé.",
            )
        normalized_arg = arg.replace(" ", "")
        if normalized_arg in ("3", "0,3", "1,4", "0,3,1", "1,4,1"):
            return _success_response(
                step_id,
                f"Bravo ! `for {var_name} in range({arg}):` exécute `print(\"Bienvenue\")` exactement 3 fois.",
                "Même lorsque la variable de boucle n'est pas affichée, `range(3)` contrôle le nombre exact de répétitions.",
            )
        return _error_response(
            step_id,
            "wrong_repeat_count",
            f"`range({arg or '...'})` ne produit pas exactement 3 tours. Pour 3 répétitions, utilisez `range(3)` (ou `range(1, 4)`).",
        )

    # PHASE 7.2 : Nombres de 1 à 10
    if step_id == "p7_pb2_1_to_10":
        start_raw = str((answer or {}).get("start", "")).strip() if isinstance(answer, dict) else ""
        stop_raw = str((answer or {}).get("stop", "")).strip() if isinstance(answer, dict) else ""
        try:
            start_v = int(start_raw)
            stop_v = int(stop_raw)
        except ValueError:
            return _error_response(step_id, "non_integer_bounds", "Entrez deux nombres entiers pour les bornes de `range()`.")
        if start_v == 1 and stop_v == 11:
            return _success_response(
                step_id,
                "Exactement ! `range(1, 11)` démarre à 1 et inclut 10 en plaçant la borne exclue à 11.",
                "Pour aller de 1 à N inclus, on écrit toujours `range(1, N + 1)`.",
            )
        if start_v == 1 and stop_v == 10:
            return _error_response(
                step_id,
                "off_by_one_10",
                "Attention ! `range(1, 10)` s'arrête à 9 et oublie 10. Rappelez-vous que le second argument est exclu.",
            )
        if start_v == 0:
            return _error_response(
                step_id,
                "starts_at_0",
                "On demande les nombres de 1 à 10 (sans le 0). Le premier paramètre doit donc valoir 1.",
            )
        return _error_response(
            step_id,
            "wrong_bounds_1_to_10",
            f"`range({start_v}, {stop_v})` génère de {start_v} à {stop_v - 1}. Ajustez le début à 1 et la fin juste après 10.",
        )

    # PHASE 7.3 : Somme de 1 à 5
    if step_id == "p7_pb3_sum":
        expected_order = [
            "somme = 0",
            "for i in range(1, 6):",
            "    somme = somme + i",
            "print(somme)",
        ]
        order = (answer or {}).get("order", []) if isinstance(answer, dict) else []
        predicted_raw = str((answer or {}).get("total", "")).strip() if isinstance(answer, dict) else ""
        if order != expected_order:
            if isinstance(order, list) and len(order) == 4 and order[0] != "somme = 0":
                return _error_response(
                    step_id,
                    "init_not_first",
                    "Avant d'ajouter quoi que ce soit dans `somme`, la variable doit être initialisée à 0 tout au début (avant `for`).",
                )
            if isinstance(order, list) and len(order) == 4 and order[-1] != "print(somme)":
                return _error_response(
                    step_id,
                    "print_before_end",
                    "Pour afficher uniquement le total final de la somme, `print(somme)` doit être placé en dernier, hors de la boucle.",
                )
            return _error_response(
                step_id,
                "sum_order_mismatch",
                "Vérifiez l'enchaînement logique : initialisation → boucle `for` → ligne indentée d'addition → affichage final.",
            )
        if predicted_raw != "15":
            return _error_response(
                step_id,
                "wrong_sum_prediction",
                "L'ordre du code est parfait ! Calculez maintenant 1 + 2 + 3 + 4 + 5 pour trouver la valeur finale affichée.",
            )
        return _success_response(
            step_id,
            "Magnifique ! `somme` démarre à 0, accumule 1 + 2 + 3 + 4 + 5 tour après tour, puis affiche 15 une fois la boucle terminée.",
            "Le motif « accumulateur = 0 avant la boucle, puis ajout à chaque tour » est fondamental en algorithmique.",
        )

    # PHASE 7.4 : Parcourir une liste
    if step_id == "p7_pb4_list":
        var_name = str((answer or {}).get("var", "")).strip() if isinstance(answer, dict) else ""
        target = str((answer or {}).get("target", "")).strip() if isinstance(answer, dict) else ""
        printed = str((answer or {}).get("printed", "")).strip() if isinstance(answer, dict) else ""
        if target != "etudiants":
            return _error_response(
                step_id,
                "wrong_iterable_list",
                "Après `in`, indiquez le nom exact de la liste définie plus haut (`etudiants`), sans guillemets ni `range()`.",
            )
        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", var_name) or var_name == "etudiants":
            return _error_response(
                step_id,
                "bad_item_var",
                "Choisissez un nom singulier clair pour l'élément courant (ex. `nom` ou `etudiant`), différent du nom de la liste.",
            )
        if printed != var_name:
            return _error_response(
                step_id,
                "printed_mismatch_list",
                f"Dans `print(...)`, vous devez afficher la variable de boucle `{var_name}` (et non `{printed or '...'}`), pour afficher un prénom différent à chaque tour.",
            )
        return _success_response(
            step_id,
            f"Parfait ! `for {var_name} in etudiants:` attribue tour à tour \"Ali\", \"Sara\" et \"Youssef\" à `{var_name}`.",
            "La boucle `for` fonctionne directement sur les listes sans avoir besoin d'indices ni de `range()`.",
        )

    # PHASE 7.5 : Parcourir un mot
    if step_id == "p7_pb5_string":
        var_name = str((answer or {}).get("var", "")).strip() if isinstance(answer, dict) else ""
        seq = str((answer or {}).get("seq", "")).strip() if isinstance(answer, dict) else ""
        printed = str((answer or {}).get("printed", "")).strip() if isinstance(answer, dict) else ""
        if seq not in ('"PYTHON"', "'PYTHON'"):
            return _error_response(
                step_id,
                "wrong_string_seq",
                "Après `in`, placez la chaîne de caractères `\"PYTHON\"` entre guillemets.",
            )
        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", var_name):
            return _error_response(
                step_id,
                "bad_char_var",
                "Utilisez un nom de variable valide après `for`, par exemple `lettre` ou `car`.",
            )
        if printed != var_name:
            return _error_response(
                step_id,
                "printed_mismatch_str",
                f"N'oubliez pas d'afficher `{var_name}` dans `print({var_name})` pour afficher chaque lettre une par une.",
            )
        return _success_response(
            step_id,
            f"Bravo ! `for {var_name} in \"PYTHON\":` parcourt automatiquement les 6 caractères P, Y, T, H, O, N un par un.",
            "Une chaîne de caractères est itérable : chaque tour de boucle extrait la lettre suivante.",
        )

    # PHASE 10 : Défi final complet (AST sécurisé + diagnostic + prédiction + synthèse)
    if step_id == "p10_challenge":
        if not isinstance(answer, dict):
            return _error_response(step_id, "invalid_payload", "Complétez toutes les parties du défi final.")
        bug_reason = str(answer.get("bug_reason", "")).strip()
        old_output_raw = str(answer.get("old_output", "")).strip()
        fixed_code = str(answer.get("fixed_code", ""))
        personal_rule = str(answer.get("personal_rule", "")).strip()

        if bug_reason != "ten_excluded":
            return _error_response(
                step_id,
                "challenge_bug_misidentified",
                "Partie 1 : Dans `range(2, 10, 2)`, pourquoi 10h n'apparaît-il pas ? Souvenez-vous de la règle sur le 2e paramètre de `range()`.",
            )

        nums_parts = [p.strip() for p in old_output_raw.replace(";", ",").replace(" ", ",").split(",") if p.strip()]
        try:
            old_nums = [int(p) for p in nums_parts]
        except ValueError:
            old_nums = []
        if old_nums != [2, 4, 6, 8]:
            return _error_response(
                step_id,
                "challenge_old_prediction_wrong",
                "Partie 2 : Que produit exactement `range(2, 10, 2)` ? Partez de 2 par pas de +2 en vous arrêtant avant 10.",
            )

        # Simulation AST sécurisée sans eval/exec
        sim = _run_controlled_ast_program(fixed_code)
        if not sim["syntax_ok"] or not sim["runtime_ok"]:
            return _error_response(
                step_id,
                "challenge_code_syntax_or_runtime",
                f"Partie 3 (Code) : {sim['error_message'] or 'Vérifiez la syntaxe de votre boucle for.'}",
            )
        if not sim["ast_meta"].get("uses_for") or not sim["ast_meta"].get("uses_range"):
            return _error_response(
                step_id,
                "challenge_missing_for_range",
                "Partie 3 (Code) : Utilisez bien une boucle `for` combinée à `range(...)` pour résoudre le défi.",
            )
        if sim["stdout_lines"] != ["2", "4", "6", "8", "10"]:
            return _error_response(
                step_id,
                "challenge_wrong_output",
                f"Partie 3 (Code) : Votre programme affiche {sim['stdout_lines'] or 'rien'}, alors qu'il doit afficher 2, 4, 6, 8, 10 (un par ligne).",
            )

        if len(personal_rule) < 15:
            return _error_response(
                step_id,
                "challenge_reflection_too_short",
                "Partie 4 : Rédigez une phrase d'au moins 15 caractères pour résumer avec vos propres mots le fonctionnement de la boucle `for`.",
            )

        return _success_response(
            step_id,
            "Défi final entièrement réussi ! Vous avez identifié l'erreur de borne, prédit l'ancien résultat, corrigé le code Python et formulé la règle.",
            "Vous maîtrisez l'observation, l'anticipation, le débogage et l'écriture d'une boucle `for`.",
        )

    raise ValueError(f"Étape non gérée : {step_id}")
