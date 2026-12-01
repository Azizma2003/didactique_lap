"""Données pédagogiques autoritaires et moteur de correction côté serveur."""
from typing import Any, Dict, List

INTRO_OPTIONS = {
    "manual_copy": {
        "correct": False,
        "feedback": "Copier-coller fonctionne pour 5 nombres, mais imaginez s'il fallait afficher les nombres de 1 à 10 000 ! L'algorithmique cherche justement à éviter cette répétition manuelle.",
    },
    "automate_structure": {
        "correct": True,
        "feedback": "Excellente intuition ! En informatique, lorsqu'une même action se répète avec une valeur qui évolue, on utilise une structure itérative (une boucle) pour demander à l'ordinateur de répéter automatiquement l'instruction.",
    },
    "impossible": {
        "correct": False,
        "feedback": "C'est tout à fait possible : automatiser les tâches répétitives est précisément l'une des grandes forces de la programmation.",
    },
}

STYLE_1_QUIZ = [
    {
        "id": "s1_q1",
        "question": "Dans `for i in range(1, 6):`, combien d'itérations seront exécutées ?",
        "options": ["4 itérations", "5 itérations", "6 itérations"],
        "correct_index": 1,
        "explanation": "range(1, 6) génère 1, 2, 3, 4 et 5 (la borne 6 est exclue), soit exactement 5 itérations.",
    },
    {
        "id": "s1_q2",
        "question": "Quel est le rôle de la variable `i` dans cette boucle ?",
        "options": [
            "Elle reste figée à la valeur 1",
            "Elle reçoit successivement chaque valeur générée par range(1, 6)",
            "Elle sert uniquement à nommer la fonction print()",
        ],
        "correct_index": 1,
        "explanation": "À chaque tour de boucle, la variable d'itération `i` prend la valeur suivante de la séquence.",
    },
    {
        "id": "s1_q3",
        "question": "Pourquoi l'instruction `print(i)` est-elle décalée vers la droite (indentée) ?",
        "options": [
            "Pour indiquer qu'elle appartient au bloc répété par la boucle for",
            "Pour des raisons purement esthétiques sans effet",
            "Pour arrêter la boucle dès le premier tour",
        ],
        "correct_index": 0,
        "explanation": "En Python, l'indentation délimite le bloc d'instructions exécuté à chaque itération de la boucle.",
    },
]

# Les 10 questions séquentielles du Style 2 — Questionnement guidé
STYLE_2_QUESTIONS: List[Dict[str, Any]] = [
    {
        "index": 1,
        "phase": "Observation",
        "situation": "Observez attentivement ces cinq lignes de code : print(1), print(2), print(3), print(4), print(5).",
        "question": "Que remarquez-vous dans les cinq instructions print() ?",
        "type": "mcq",
        "options": [
            "Elles réalisent des opérations différentes.",
            "Elles répètent la même instruction avec des valeurs différentes.",
            "Elles ne sont pas liées.",
        ],
        "correct": "Elles répètent la même instruction avec des valeurs différentes.",
        "hint": "Comparez le nom de la fonction appelée sur chaque ligne et ce qui change entre les parenthèses.",
        "success_feedback": "Excellent raisonnement ! L'action `print(...)` est identique, seule la valeur affichée progresse de 1 à 5.",
        "retry_feedback": "Bonne tentative. Réfléchissons encore : regardez ce qui reste identique sur chaque ligne et ce qui change.",
    },
    {
        "index": 2,
        "phase": "Identification du problème",
        "situation": "Si nous devions afficher les nombres de 1 à 1 000 selon la même méthode, le fichier deviendrait immense.",
        "question": "Quel est l'inconvénient d'écrire cinq instructions séparées ?",
        "type": "mcq",
        "options": [
            "Le code devient répétitif.",
            "Le programme devient impossible à exécuter.",
            "Python ne reconnaît pas print().",
        ],
        "correct": "Le code devient répétitif.",
        "hint": "Python exécute très bien cinq `print()`, le véritable souci concerne la lisibilité et la maintenance du code.",
        "success_feedback": "Exactement ! Le code devient répétitif, long à écrire et difficile à modifier si l'intervalle change.",
        "retry_feedback": "Pas tout à fait. Python exécute sans problème ces lignes, le problème se situe au niveau de la structure du programme.",
    },
    {
        "index": 3,
        "phase": "Formulation d'hypothèse",
        "situation": "Vous avez identifié que la répétition manuelle pose problème. Imaginons maintenant une solution algorithmique.",
        "question": "Comment pourrait-on demander à l'ordinateur de répéter automatiquement une instruction ?",
        "type": "open_keywords",
        "placeholder": "Ex. : Utiliser une boucle qui répète l'action pour chaque nombre...",
        "accepted_keywords": ["boucle", "répéter", "repeter", "itérer", "iterer", "for", "compteur", "automatique", "tour", "parcourir"],
        "hint": "Pensez à un mécanisme qui « tourne » ou « répète » une instruction tant qu'il reste des valeurs à parcourir.",
        "success_feedback": "Excellente hypothèse ! L'idée d'une boucle (ou répétition automatique avec un compteur) est exactement la clé.",
        "retry_feedback": "Voici un indice pour avancer : essayez de décrire l'idée de « répétition » ou de « boucle » qui parcourt des nombres automatiquement.",
    },
    {
        "index": 4,
        "phase": "Découverte du mot-clé",
        "situation": "En Python, un mot-clé anglais très court signifie « pour » et permet d'introduire une boucle bornée.",
        "question": "Quel mot-clé pourrait permettre de parcourir plusieurs valeurs successivement ?",
        "type": "keyword_select",
        "options": ["if", "for", "def", "return"],
        "correct": "for",
        "hint": "En français, on dirait : « POUR chaque valeur dans la liste, afficher la valeur ». Traduisez « POUR » en anglais.",
        "success_feedback": "Bravo ! Le mot-clé `for` permet de parcourir successivement chaque élément d'une séquence.",
        "retry_feedback": "Bonne tentative. Réfléchissons encore : `if` sert aux conditions et `def` aux fonctions. Cherchez l'équivalent de « pour ».",
    },
    {
        "index": 5,
        "phase": "Compréhension de la variable",
        "situation": "Observez la structure : `for i in range(1, 6):` suivi de `    print(i)`.",
        "question": "Quel est le rôle de la variable i ?",
        "type": "mcq",
        "options": [
            "Elle prend successivement les valeurs générées pendant la boucle.",
            "Elle fixe le nombre maximum de fichiers Python.",
            "Elle efface la valeur précédente à l'écran.",
        ],
        "correct": "Elle prend successivement les valeurs générées pendant la boucle.",
        "hint": "À chaque tour, Python place la valeur courante dans `i` pour que `print(i)` puisse l'afficher.",
        "success_feedback": "Parfait ! `i` est la variable d'itération : son contenu évolue à chaque tour de boucle.",
        "retry_feedback": "Bonne tentative. Observez que `print(i)` affiche à chaque fois un nombre différent : qu'est-ce que cela implique pour `i` ?",
    },
    {
        "index": 6,
        "phase": "Exploration de range()",
        "situation": "Intéressons-nous maintenant à la fonction `range(1, 6)` qui fournit les nombres à la boucle.",
        "question": "Quelles valeurs sont générées par range(1, 6) ?",
        "type": "number_set",
        "choices": [0, 1, 2, 3, 4, 5, 6, 7],
        "correct": [1, 2, 3, 4, 5],
        "hint": "La séquence commence à la première valeur (1), mais s'arrête juste avant la seconde valeur (6).",
        "success_feedback": "Excellent ! `range(1, 6)` produit exactement les entiers 1, 2, 3, 4 et 5.",
        "retry_feedback": "Pas encore tout à fait. Vérifiez le point de départ (1) et souvenez-vous que le nombre de fin (6) n'est pas inclus.",
    },
    {
        "index": 7,
        "phase": "Raisonnement sur la borne",
        "situation": "Vous venez de constater que `range(1, 6)` s'arrête à 5 et n'inclut pas le nombre 6.",
        "question": "Pourquoi le nombre 6 n'est-il pas affiché ?",
        "type": "mcq",
        "options": [
            "Parce que la borne supérieure de range() est exclue.",
            "Parce que Python ne peut pas afficher plus de 5 nombres.",
            "Parce que 6 est un nombre pair.",
        ],
        "correct": "Parce que la borne supérieure de range() est exclue.",
        "hint": "En Python, dans `range(début, fin)`, la valeur `début` est incluse tandis que la valeur `fin` sert de limite d'arrêt.",
        "success_feedback": "Très juste ! En Python, l'intervalle de `range(a, b)` est semi-ouvert `[a, b[` : `b` est toujours exclu.",
        "retry_feedback": "Réfléchissons encore : cette règle est propre au fonctionnement de `range(début, fin)` en Python.",
    },
    {
        "index": 8,
        "phase": "Prédiction d'exécution",
        "situation": "On ajoute maintenant un troisième paramètre : `for i in range(2, 8, 2): print(i)`.",
        "question": "Quelle suite de nombres sera affichée par ce programme ?",
        "type": "prediction",
        "placeholder": "Ex. : 2, 4, 6",
        "correct_values": [2, 4, 6],
        "hint": "On démarre à 2, on avance par pas de +2 (donc 2, 4, 6, 8...), et on s'arrête avant 8 (exclu).",
        "success_feedback": "Superbe prédiction ! On obtient 2, 4, 6 car 8 est exclu par la borne supérieure.",
        "retry_feedback": "Vérifiez bien le pas (+2 à chaque tour) et rappelez-vous que 8 est exclu.",
    },
    {
        "index": 9,
        "phase": "Construction guidée",
        "situation": "Complétez les trois paramètres de `range(__, __, __)` pour afficher les nombres de 1 à 5.",
        "question": "Quels trois entiers devez-vous placer dans `for i in range(__, __, __):` ?",
        "type": "triple_fill",
        "correct": [1, 6, 1],
        "hint": "Départ = 1 ; Fin exclue pour atteindre 5 = 6 ; Pas pour avancer de 1 en 1 = 1.",
        "success_feedback": "Construction réussie ! `range(1, 6, 1)` affiche bien 1, 2, 3, 4, 5.",
        "retry_feedback": "Vérifiez chaque paramètre : point de départ (1), borne juste après 5 (6), et pas de progression (1).",
    },
    {
        "index": 10,
        "phase": "Synthèse personnelle",
        "situation": "Vous avez observé, émis des hypothèses, prédit et construit une boucle FOR étape par étape.",
        "question": "Pouvez-vous expliquer avec vos propres mots comment fonctionne une boucle FOR ?",
        "type": "reflection",
        "placeholder": "Rédigez votre synthèse personnelle en 1 à 3 phrases...",
        "min_length": 15,
        "hint": "Mentionnez la répétition automatique, la variable d'itération (comme `i`) et la séquence de valeurs (`range`).",
        "success_feedback": "Excellente synthèse ! Vous avez formulé le mécanisme complet de la boucle FOR avec vos propres mots.",
        "retry_feedback": "Prenez le temps d'écrire une phrase complète (au moins 15 caractères) expliquant le rôle de la boucle et de sa variable.",
    },
]

# 15 questions d'évaluation finale
FINAL_ASSESSMENT_QUESTIONS: List[Dict[str, Any]] = [
    {
        "id": 1,
        "category": "Compréhension générale",
        "question": "À quoi sert principalement une boucle `for` en Python ?",
        "options": [
            "À répéter un bloc d'instructions pour chaque élément d'une séquence",
            "À déclarer une nouvelle bibliothèque externe",
            "À exécuter du code uniquement si une erreur survient",
            "À supprimer des variables en mémoire",
        ],
        "correct_index": 0,
        "explanation": "La boucle `for` itère sur une séquence et exécute son bloc indenté pour chaque élément.",
    },
    {
        "id": 2,
        "category": "Compréhension de range()",
        "question": "Quels nombres génère `range(5)` ?",
        "options": ["1, 2, 3, 4, 5", "0, 1, 2, 3, 4", "0, 1, 2, 3, 4, 5", "1, 2, 3, 4"],
        "correct_index": 1,
        "explanation": "Avec un seul argument `range(n)`, le départ vaut 0 par défaut et `n` est exclu : 0, 1, 2, 3, 4.",
    },
    {
        "id": 3,
        "category": "Compréhension de range()",
        "question": "Dans `range(1, 6)`, quelle est la dernière valeur générée ?",
        "options": ["6", "5", "4", "1"],
        "correct_index": 1,
        "explanation": "La borne supérieure 6 est exclue, la dernière valeur entière générée est donc 5.",
    },
    {
        "id": 4,
        "category": "Prédiction de sortie",
        "question": "Qu'affiche le code suivant ?\n```python\nfor i in range(2, 7):\n    print(i)\n```",
        "options": ["2, 3, 4, 5, 6, 7", "2, 3, 4, 5, 6", "3, 4, 5, 6", "2, 4, 6"],
        "correct_index": 1,
        "explanation": "`range(2, 7)` commence à 2 (inclus) et s'arrête avant 7 (exclu) avec un pas de 1.",
    },
    {
        "id": 5,
        "category": "Prédiction de sortie",
        "question": "Qu'affiche ce programme ?\n```python\nfor k in range(1, 10, 3):\n    print(k)\n```",
        "options": ["1, 4, 7", "1, 4, 7, 10", "3, 6, 9", "1, 3, 6, 9"],
        "correct_index": 0,
        "explanation": "Départ à 1, pas de +3 : 1, 4, 7. Le suivant serait 10, qui n'est pas strictement inférieur à 10.",
    },
    {
        "id": 6,
        "category": "Lecture de code",
        "question": "Combien de fois le mot « Bonjour » est-il affiché ?\n```python\nfor _ in range(4):\n    print('Bonjour')\n```",
        "options": ["3 fois", "4 fois", "5 fois", "0 fois"],
        "correct_index": 1,
        "explanation": "`range(4)` contient 4 éléments (0, 1, 2, 3), la boucle tourne donc exactement 4 fois.",
    },
    {
        "id": 7,
        "category": "Construction de boucle",
        "question": "Quelle instruction permet d'afficher les nombres pairs de 2 à 10 inclus ?",
        "options": [
            "for i in range(2, 10, 2):",
            "for i in range(2, 11, 2):",
            "for i in range(0, 10, 2):",
            "for i in range(2, 12, 1):",
        ],
        "correct_index": 1,
        "explanation": "Pour inclure 10, la borne de fin doit être au moins 11 (ex. 11 ou 12), avec départ 2 et pas 2.",
    },
    {
        "id": 8,
        "category": "Prédiction de sortie",
        "question": "Quelle est la valeur finale de `total` après exécution ?\n```python\ntotal = 0\nfor n in range(1, 5):\n    total = total + n\nprint(total)\n```",
        "options": ["10", "15", "4", "6"],
        "correct_index": 0,
        "explanation": "`range(1, 5)` vaut 1, 2, 3, 4. Leur somme est 1 + 2 + 3 + 4 = 10.",
    },
    {
        "id": 9,
        "category": "Compréhension de range()",
        "question": "Que produit `range(5, 0, -1)` ?",
        "options": ["5, 4, 3, 2, 1", "5, 4, 3, 2, 1, 0", "0, 1, 2, 3, 4", "Rien (séquence vide)"],
        "correct_index": 0,
        "explanation": "Un pas négatif (-1) permet de décompter de 5 jusqu'à 1 (0 étant exclu).",
    },
    {
        "id": 10,
        "category": "Lecture de code",
        "question": "Que fait ce programme ?\n```python\nfor x in range(3, 3):\n    print(x)\n```",
        "options": [
            "Il affiche 3 une seule fois",
            "Il n'affiche rien du tout",
            "Il provoque une boucle infinie",
            "Il affiche 0, 1, 2, 3",
        ],
        "correct_index": 1,
        "explanation": "Lorsque le départ est égal à la borne de fin (avec un pas positif), `range(3, 3)` est vide.",
    },
    {
        "id": 11,
        "category": "Syntaxe Python",
        "question": "Quelle syntaxe de boucle `for` est valide en Python ?",
        "options": [
            "for i in range(1, 4) print(i)",
            "for (i = 1; i < 4; i++):",
            "for i in range(1, 4):\n    print(i)",
            "for i from 1 to 4:\n    print(i)",
        ],
        "correct_index": 2,
        "explanation": "En Python, l'en-tête se termine par `:` et le corps de la boucle est indenté.",
    },
    {
        "id": 12,
        "category": "Application pratique",
        "question": "Pour afficher la table de multiplication de 5 (de 5×1 à 5×10), quelle boucle est la plus adaptée ?",
        "options": [
            "for i in range(1, 11): print(5 * i)",
            "for i in range(1, 10): print(5 * i)",
            "for i in range(5, 10): print(i)",
            "for i in range(0, 10, 5): print(i)",
        ],
        "correct_index": 0,
        "explanation": "`range(1, 11)` génère les multiplicateurs de 1 à 10 inclus.",
    },
    {
        "id": 13,
        "category": "Prédiction de sortie",
        "question": "Qu'affiche ce code ?\n```python\nfor i in range(1, 4):\n    print(i * 10)\n```",
        "options": ["10, 20, 30", "10, 20, 30, 40", "1, 2, 3", "0, 10, 20, 30"],
        "correct_index": 0,
        "explanation": "`i` vaut 1, 2, 3 ; multiplié par 10, cela affiche 10, 20 et 30.",
    },
    {
        "id": 14,
        "category": "Diagnostic d'erreur",
        "question": "Un élève veut afficher 10, 8, 6, 4, 2 mais écrit `for i in range(10, 2, 2):`. Pourquoi cela n'affiche-t-il rien ?",
        "options": [
            "Le pas est positif (+2) alors qu'il faut descendre (-2) et mettre la fin à 0 ou 1",
            "On ne peut pas commencer range() à 10",
            "La variable i est interdite avec des nombres pairs",
            "print() ne fonctionne pas avec des nombres décroissants",
        ],
        "correct_index": 0,
        "explanation": "Pour décroître de 10 vers 2, il faut un pas négatif (-2) et une borne inférieure < 2 (ex. `range(10, 1, -2)`).",
    },
    {
        "id": 15,
        "category": "Application pratique",
        "question": "Quel code compte combien de nombres pairs existent dans `range(1, 7)` ?",
        "options": [
            "nb = 0\nfor i in range(1, 7):\n    if i % 2 == 0:\n        nb += 1",
            "for i in range(1, 7):\n    nb = 1",
            "nb = 0\nfor i in range(1, 6):\n    nb += i",
            "for i in range(2, 6, 2):\n    nb = i",
        ],
        "correct_index": 0,
        "explanation": "On initialise un compteur `nb = 0`, on parcourt `range(1, 7)` et on incrémente `nb` chaque fois que `i % 2 == 0`.",
    },
]


def evaluate_style_2_question(question_index: int, answer: Any) -> Dict[str, Any]:
    """Valide une réponse du Style 2 côté serveur."""
    q = next((item for item in STYLE_2_QUESTIONS if item["index"] == question_index), None)
    if not q:
        raise ValueError(f"Question inconnue : {question_index}")

    q_type = q["type"]
    is_correct = False

    if q_type in ("mcq", "keyword_select"):
        is_correct = str(answer).strip() == q["correct"]
    elif q_type == "open_keywords":
        text = str(answer or "").strip().lower()
        is_correct = len(text) >= 8 and any(kw in text for kw in q["accepted_keywords"])
    elif q_type == "number_set":
        if isinstance(answer, list):
            try:
                normalized = sorted({int(x) for x in answer})
                is_correct = normalized == q["correct"]
            except (TypeError, ValueError):
                is_correct = False
    elif q_type == "prediction":
        raw = str(answer or "").replace(";", ",").replace(" ", ",")
        parts = [p.strip() for p in raw.split(",") if p.strip()]
        try:
            parsed = [int(p) for p in parts]
            is_correct = parsed == q["correct_values"]
        except ValueError:
            is_correct = False
    elif q_type == "triple_fill":
        if isinstance(answer, list) and len(answer) == 3:
            try:
                parsed = [int(x) for x in answer]
                is_correct = parsed == q["correct"]
            except (TypeError, ValueError):
                is_correct = False
    elif q_type == "reflection":
        text = str(answer or "").strip()
        is_correct = len(text) >= q["min_length"]

    return {
        "question_index": question_index,
        "is_correct": is_correct,
        "feedback": q["success_feedback"] if is_correct else q["retry_feedback"],
        "hint": q["hint"],
    }
