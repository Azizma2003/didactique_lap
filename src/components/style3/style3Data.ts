export interface ProgressiveHint {
  level: number;
  title: string;
  body: string;
  snippet?: string;
}

export interface ResourceSheet {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  points: string[];
  codeExample: string;
}

export interface ReflectionPrompt {
  key: string;
  question: string;
  placeholder: string;
  quickOptions: string[];
}

export const PRIMARY_STARTER_CODE = `# Mission : somme des carrés de 1 jusqu'à N
N = 5

# Écris ton algorithme ci-dessous
`;

export const SECONDARY_STARTER_CODE = `# Défi secondaire : somme des nombres pairs entre 1 et N
N = 10

# Écris ton programme ci-dessous
`;

export const MISSION_EXAMPLES = [
  { n: 1, formula: '1²', total: 1 },
  { n: 2, formula: '1² + 2² = 1 + 4', total: 5 },
  { n: 3, formula: '1² + 2² + 3² = 1 + 4 + 9', total: 14 },
  { n: 5, formula: '1² + 2² + 3² + 4² + 5² = 1 + 4 + 9 + 16 + 25', total: 55 },
];

export const PROGRESSIVE_HINTS: ProgressiveHint[] = [
  {
    level: 1,
    title: 'Indice 1 · Orientation générale',
    body: 'Pour additionner les carrés de 1 jusqu’à N, vous devez répéter une même opération (calculer un carré puis l’ajouter à un total) pour chaque nombre successif. Pensez au mécanisme Python adapté aux répétitions sur un intervalle connu.',
  },
  {
    level: 2,
    title: 'Indice 2 · Piste algorithmique',
    body: 'Il faut parcourir les entiers de 1 jusqu’à N inclus. Attention à la règle de range() en Python : la borne de fin est toujours exclue, donc pour s’arrêter à N inclus, jusqu’où doit aller range(1, ...) ?',
  },
  {
    level: 3,
    title: 'Indice 3 · Structure de la solution',
    body: 'Deux briques travaillent ensemble : 1) une variable accumulatrice initialisée à 0 avant la boucle (ex. somme = 0) pour conserver le total progressif ; 2) une boucle for qui calcule le carré (i ** 2 ou i * i) à chaque tour et l’ajoute à cette variable.',
  },
  {
    level: 4,
    title: 'Indice 4 · Exemple partiel de structure',
    body: 'Voici l’architecture générale à compléter et adapter avec vos propres expressions :',
    snippet: `somme = 0
for i in range(1, ...):
    # Ajouter le carré de i à somme
print(somme)`,
  },
  {
    level: 5,
    title: 'Indice 5 · Accompagnement avancé',
    body: 'Pensez aussi au cas où N serait inférieur ou égal à 0, puis complétez l’accumulation et l’affichage final :',
    snippet: `N = 5
somme = 0
for i in range(1, N + 1):
    somme = somme + ...  # Comment écrire le carré de i ?
print("La somme des carrés de 1 à", N, "est :", ...)`,
  },
];

export const ON_DEMAND_RESOURCES: ResourceSheet[] = [
  {
    id: 'for_loop',
    title: 'La boucle for',
    subtitle: 'Répéter un bloc pour chaque valeur',
    summary:
      'La boucle for parcourt une suite de valeurs et exécute les instructions indentées une fois pour chaque élément.',
    points: [
      'Commence toujours par for <variable> in <sequence>:',
      'Les deux-points « : » à la fin de la ligne sont obligatoires.',
      'La variable reçoit automatiquement la valeur suivante à chaque tour.',
    ],
    codeExample: `for i in range(1, 4):
    print("Tour :", i)`,
  },
  {
    id: 'range_fn',
    title: 'La fonction range()',
    subtitle: 'Générer une suite d’entiers',
    summary:
      'range(debut, fin_exclue, pas) crée les entiers de debut jusqu’à fin_exclue - 1.',
    points: [
      'range(5) génère 0, 1, 2, 3, 4.',
      'range(1, N + 1) génère 1, 2, ..., N (N inclus !).',
      'range(2, N + 1, 2) avance de 2 en 2 (2, 4, 6...).',
    ],
    codeExample: `N = 5
for i in range(1, N + 1):
    print(i)  # Affiche 1, 2, 3, 4, 5`,
  },
  {
    id: 'variables',
    title: 'Les variables',
    subtitle: 'Mémoriser et modifier une valeur',
    summary:
      'Une variable est une boîte nommée qui conserve une donnée (un entier, un résultat intermédiaire) en mémoire.',
    points: [
      'Le signe = affecte une nouvelle valeur (ex. N = 5).',
      'somme = somme + x lit l’ancienne valeur de somme, y ajoute x, et enregistre le nouveau total.',
      'Raccourci équivalent : somme += x.',
    ],
    codeExample: `total = 10
total = total + 4  # total vaut maintenant 14
total += 9         # total vaut maintenant 23`,
  },
  {
    id: 'operators',
    title: 'Opérateurs arithmétiques',
    subtitle: 'Calculer un carré ou un reste',
    summary:
      'Python dispose d’opérateurs directs pour calculer des puissances, produits ou tester la parité.',
    points: [
      'Carré d’un nombre : i ** 2 ou i * i.',
      'Addition / Soustraction : + et -.',
      'Reste d’une division (modulo) : i % 2 vaut 0 si i est pair.',
    ],
    codeExample: `i = 4
carre = i ** 2     # 16 (équivalent à i * i)
est_pair = (i % 2 == 0)  # True`,
  },
  {
    id: 'initialization',
    title: 'Initialisation d’un accumulateur',
    subtitle: 'Pourquoi écrire somme = 0 avant la boucle ?',
    summary:
      'Avant d’ajouter des valeurs à une variable somme, celle-ci doit déjà exister avec une valeur neutre de départ (0).',
    points: [
      'Sans initialisation, Python renvoie une erreur NameError.',
      'Si vous mettez somme = 0 à l’intérieur de la boucle, elle sera remise à 0 à chaque tour !',
      'Initialisez donc toujours somme = 0 juste avant le for.',
    ],
    codeExample: `somme = 0          # Avant la boucle !
for i in range(1, 4):
    somme += i
print(somme)       # 6`,
  },
  {
    id: 'loop_examples',
    title: 'Exemples de boucles',
    subtitle: 'Modèles courants à adapter',
    summary:
      'Deux schémas classiques : accumuler des nombres ou filtrer selon une condition.',
    points: [
      'Accumulation directe : ajouter à chaque tour.',
      'Accumulation conditionnelle : ajouter seulement si if ... est vrai.',
    ],
    codeExample: `# Compter un total progressif
total = 0
for k in range(1, 5):
    if k % 2 == 0:
        total += k`,
  },
  {
    id: 'indentation',
    title: 'Indentation Python',
    subtitle: 'Délimiter ce qui se répète',
    summary:
      'En Python, 4 espaces au début d’une ligne indiquent qu’elle appartient au bloc de la boucle for.',
    points: [
      'Toute ligne indentée de 4 espaces sous for est répétée à chaque tour.',
      'Une ligne alignée à gauche (0 espace) s’exécute une seule fois après la fin de la boucle.',
      'Placez le print() final hors de la boucle pour n’afficher que le total final.',
    ],
    codeExample: `for i in range(1, 4):
    print("Tour", i)   # Répété 3 fois
print("Calcul fini !") # Affiché 1 fois`,
  },
];

export const REFLECTION_PROMPTS: ReflectionPrompt[] = [
  {
    key: 'how_started',
    question: '1. Comment as-tu commencé à résoudre le problème ?',
    placeholder: 'Précision libre (facultatif)...',
    quickOptions: [
      'J’ai vérifié quelques exemples à la main (N = 2, N = 3, N = 5)',
      'J’ai d’abord rédigé un plan étape par étape',
      'J’ai commencé directement à tester dans l’éditeur',
      'J’ai ouvert les ressources Python avant de coder',
    ],
  },
  {
    key: 'chosen_strategy',
    question: '2. Quelle stratégie as-tu choisie ?',
    placeholder: 'Précision libre (facultatif)...',
    quickOptions: [
      'Initialiser somme = 0 puis utiliser for i in range(1, N + 1)',
      'Calculer le carré avec i ** 2 à chaque tour',
      'Calculer le carré avec i * i à chaque tour',
      'Tester progressivement avec des petits N avant la suite complète',
    ],
  },
  {
    key: 'main_difficulty',
    question: '3. Quelle difficulté t’a demandé le plus de réflexion ?',
    placeholder: 'Précision libre (facultatif)...',
    quickOptions: [
      'Penser à écrire N + 1 dans range(1, N + 1)',
      'Initialiser somme = 0 avant la boucle et accumuler (+=)',
      'Placer le print() final en dehors de la boucle',
      'Aucune difficulté particulière, la logique était claire',
    ],
  },
  {
    key: 'instructive_error',
    question: '4. Quelle erreur t’a permis d’apprendre quelque chose ?',
    placeholder: 'Précision libre (facultatif)...',
    quickOptions: [
      'J’avais oublié que range(1, N) exclut N',
      'J’avais écrasé somme au lieu d’additionner (+=)',
      'J’avais oublié le « : » ou l’indentation',
      'J’ai réussi sans erreur bloquante',
    ],
  },
  {
    key: 'hints_usage',
    question: '5. As-tu utilisé des indices ? Pourquoi ?',
    placeholder: 'Précision libre (facultatif)...',
    quickOptions: [
      'Non, j’ai résolu le problème en autonomie complète',
      'Oui, un indice pour vérifier les bornes de range()',
      'Oui, un indice pour structurer l’accumulateur somme',
      'Oui, j’ai consulté les fiches ressources à la demande',
    ],
  },
  {
    key: 'for_explanation',
    question: '6. Comment expliques-tu maintenant le fonctionnement de la boucle for ?',
    placeholder: 'Précision libre (facultatif)...',
    quickOptions: [
      'Elle répète un bloc indenté pour chaque valeur d’une séquence',
      'Elle fait avancer une variable pas à pas jusqu’à la borne exclue',
      'Elle évite de réécrire le même calcul plusieurs fois',
      'Elle permet d’accumuler un résultat tour après tour',
    ],
  },
  {
    key: 'next_time',
    question: '7. Que ferais-tu différemment pour résoudre un problème similaire ?',
    placeholder: 'Précision libre (facultatif)...',
    quickOptions: [
      'Tester d’abord un petit exemple à la main pour vérifier la formule',
      'Vérifier dès le début les bornes de range() et les cas limites (N ≤ 0)',
      'Lire les messages d’erreur pour ajuster mon code pas à pas',
      'Garder exactement la même méthode d’expérimentation',
    ],
  },
];
