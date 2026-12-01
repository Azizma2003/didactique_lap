# DIDACTIC LAB — Plateforme interactive de micro-apprentissage

**Learn differently. Understand deeply.**

Plateforme web éducative de niveau Master dédiée à l'étude empirique et expérientielle du thème :
**« Les styles didactiques et l'apprentissage de l'algorithmique »**, appliquée à l'apprentissage de **la boucle `for` en Python**.

---

## 1. Objectif du projet et cadre pédagogique

DIDACTIC LAB permet à un apprenant de vivre successivement **trois approches didactiques différentes** autour d'un même concept algorithmique (`for` et `range()` en Python), puis d'évaluer ses acquis et de comparer son expérience :

1. **Accueil & Onboarding** : présentation du micro-cours et enregistrement minimal de l'apprenant (prénom ou identifiant).
2. **Découverte du problème algorithmique** : comprendre pourquoi automatiser la répétition (`print(1)` à `print(5)`).
3. **Style 1 — Démonstration magistrale** : exposition structurée du code, anatomie interactive cliquable (`for`, `i`, `in`, `range()`, `print()`), simulateur pas à pas (`Itération suivante`), synthèse de l'enseignant et vérification de compréhension.
4. **Style 2 — Questionnement guidé** : séquence progressive de 10 questions enchaînées (observation, problème, hypothèse, mot-clé `for`, variable `i`, `range(1, 6)`, borne exclue, prédiction, construction et synthèse) avec indices progressifs et rétroaction immédiate.
5. **Style 3 — Recherche autonome** : défi Python (*afficher les nombres pairs de 2 à 10*) avec éditeur de code, **validateur syntaxique sécurisé basé sur `ast`** (sans `eval()` ni `exec()`), indices optionnels et réflexion métacognitive.
6. **Comparaison des trois expériences** : grille comparative sur 9 dimensions didactiques et graphiques Chart.js de résultats personnels.
7. **Évaluation finale** : questionnaire de 15 questions variées avec chronomètre, calcul du score et corrections détaillées.
8. **Évaluation de l'expérience** : échelle de Likert (1 à 5) sur 7 critères pédagogiques pour chacun des 3 styles + préférences qualitatives.
9. **Bilan personnalisé** : rapport complet avec graphiques Chart.js et export imprimable / PDF.
10. **Tableau de bord enseignant** : suivi réel des apprenants, taux de réussite, activités les plus difficiles, retours qualitatifs et export CSV depuis SQLite.

---

## 2. Technologies et choix d'architecture

### Frontend
- **HTML5 / CSS3 / Tailwind CSS** (design système sombre bleu nuit + turquoise/cyan avec variables CSS et feuille d'impression `@media print`).
- **JavaScript / TypeScript + React (Vite)** pour une interface modulaire réactive sans rechargement destructif.
- **Chart.js** pour les graphiques comparatifs, radars de perception et statistiques enseignant.
- **Lucide Icons** pour les pictogrammes fonctionnels.

### Backend & Base de données
- **Python 3.11+** (`http.server.ThreadingHTTPServer`, `sqlite3`, `ast`, `csv`, `json`, `unittest`).
- **Choix technique argumenté (Serveur REST Python 3.11 natif / architecture compatible FastAPI)** :
  - L'architecture sépare strictement le routeur REST (`backend/routes/api.py`), la couche de persistance (`backend/database/db.py`), les services métier (`backend/services/ast_validator.py`, `curriculum.py`) et le point d'entrée HTTP (`backend/app.py`).
  - L'implémentation s'appuie sur la bibliothèque standard de Python 3.11 (`ThreadingHTTPServer` + `sqlite3` + `ast`), ce qui garantit une exécution immédiate et reproductible sans dépendance externe bloquante, tout en restant directement portable vers FastAPI (`requirements.txt` fourni).
- **SQLite (`data/didactic_lab.db`)** : base relationnelle normalisée en 9 tables (`learners`, `learning_sessions`, `activities`, `attempts`, `quiz_answers`, `style_experiences`, `experience_feedback`, `final_assessments`, `learning_reports`) avec clés étrangères, index et requêtes paramétrées.

### Sécurité
- **Validation de code Python sans exécution arbitraire** : le module `backend/services/ast_validator.py` analyse uniquement l'arbre syntaxique abstrait (`ast.parse`) et interdit tout `import`, `eval`, `exec`, `open` ou accès aux attributs internes.
- Requêtes SQL strictement paramétrées (`?`) et validation des entrées côté serveur.

---

## 3. Structure du projet

```text
DIDACTIC_LAB/
├── backend/
│   ├── app.py                     # Serveur HTTP REST Python 3.11+
│   ├── config.py                  # Chemins, port et configuration
│   ├── database/
│   │   ├── db.py                  # Connexion SQLite et initialisation
│   │   └── schema.sql             # Schéma relationnel (9 tables)
│   ├── routes/
│   │   └── api.py                 # Endpoints REST (/api/*)
│   └── services/
│       ├── ast_validator.py       # Validateur AST sécurisé (Style 3)
│       └── curriculum.py          # Contenus pédagogiques et corrections
├── src/
│   ├── components/                # LayoutShell, stepper, ChartCanvas
│   ├── pages/                     # 11 vues du parcours et dashboard enseignant
│   ├── services/api.ts            # Client REST frontend
│   ├── types.ts                   # Contrats de données TypeScript
│   └── App.tsx                    # Orchestrateur du parcours et reprise SQLite
├── tests/
│   └── test_backend.py            # Suite de 9 tests automatisés (unittest)
├── server.ts                      # Passerelle Express + Vite lançant le backend Python
├── package.json
├── requirements.txt
└── README.md
```

---

## 4. Installation et lancement

### Prérequis
- **Python 3.11+**
- **Node.js 20+** et **npm**

### Commandes sous Windows PowerShell

```powershell
# 1. Installer les dépendances frontend
npm install

# 2. Compiler l'interface web (optionnel en mode dev, requis pour mode production)
npm run build

# 3. Lancer la plateforme complète (Frontend + passerelle + Backend Python + SQLite)
npm run dev
```

Puis ouvrir dans le navigateur : **http://localhost:3000**

#### Option : lancer le backend Python de manière autonome (Windows PowerShell)

```powershell
# Après avoir exécuté npm run build une première fois :
python backend\app.py
```
Le backend autonome sert alors l'API REST et les fichiers statiques compilés (`dist/`) sur **http://127.0.0.1:8001**.

---

## 5. Exécution des tests automatisés

### Tests Backend Python + SQLite (Windows PowerShell)

```powershell
python -m unittest discover -s tests -v
```

### Vérification TypeScript et Build Frontend

```powershell
npm run lint
npm run build
```

Les tests automatisés vérifient :
1. L'initialisation du schéma SQLite (9 tables et activités par défaut).
2. L'inscription et la reprise d'un apprenant après rafraîchissement.
3. L'enregistrement de la progression et de l'activité de découverte.
4. La complétion et le score du Style 1 (Démonstration).
5. La validation séquentielle des 10 questions du Style 2 (Questionnement guidé).
6. Le validateur AST sécurisé du Style 3 (cas valides, bornes `range()`, rejet des instructions dangereuses).
7. La correction et le score de l'évaluation finale (15 questions).
8. La sauvegarde du questionnaire d'expérience et la génération du bilan personnalisé.
9. Les statistiques réelles du tableau de bord enseignant et l'export CSV.
