export interface Style1StepMeta {
  step: number;
  shortTitle: string;
  title: string;
  objective: string;
  summary: string;
}

export const STYLE1_STEPS: Style1StepMeta[] = [
  {
    step: 1,
    shortTitle: '1. Le problème',
    title: 'Découvrir le problème avant la solution',
    objective: 'Comprendre pourquoi répéter manuellement une même action devient vite ingérable.',
    summary: 'Identifier une répétition et le besoin d’automatisation.',
  },
  {
    step: 2,
    shortTitle: '2. La boucle',
    title: 'Comprendre ce qu’est une boucle',
    objective: 'Visualiser une boucle comme un circuit qui répète une instruction un nombre précis de fois.',
    summary: 'Maîtriser les mots : boucle, répétition, instruction, itération.',
  },
  {
    step: 3,
    shortTitle: '3. Boucle for',
    title: 'Découvrir la boucle for en Python',
    objective: 'Distinguer une instruction exécutée une seule fois d’une instruction répétée par for.',
    summary: 'Comprendre à quoi sert la boucle for et quand l’utiliser.',
  },
  {
    step: 4,
    shortTitle: '4. La syntaxe',
    title: 'Décomposer la syntaxe de la boucle for',
    objective: 'Connaître le rôle exact de chaque élément : for, variable, in, sequence, : et indentation.',
    summary: 'Explorer chaque mot-clé et comprendre l’indentation obligatoire.',
  },
  {
    step: 5,
    shortTitle: '5. range()',
    title: 'Comprendre la fonction range()',
    objective: 'Maîtriser début (start), fin exclue (stop) et pas (step) sur une ligne numérique.',
    summary: 'Tester range(5), range(1, 6) et range(0, 10, 2) en direct.',
  },
  {
    step: 6,
    shortTitle: '6. Pas à pas',
    title: 'Observer l’exécution étape par étape',
    objective: 'Suivre l’évolution de i, la ligne exécutée et la sortie console tour après tour.',
    summary: 'Piloter l’exécution de for i in range(1, 6): print(i).',
  },
  {
    step: 7,
    shortTitle: '7. Exemples',
    title: 'Explorer différents types d’utilisation',
    objective: 'Voir comment for s’applique aux messages, suites, sommes, listes et textes.',
    summary: 'Simuler 5 cas concrets de la vie d’un programmeur Python.',
  },
  {
    step: 8,
    shortTitle: '8. Erreurs',
    title: 'Attention aux erreurs fréquentes !',
    objective: 'Repérer et corriger les 6 pièges les plus courants des débutants.',
    summary: 'Comparer code erroné, explication claire et code corrigé.',
  },
  {
    step: 9,
    shortTitle: '9. Compréhension',
    title: 'Vérifier sa compréhension',
    objective: 'Valider vos acquis avec des mini-défis variés et le contrôle du Style 1.',
    summary: 'QCM, Vrai/Faux, prédiction, code à compléter et diagnostic.',
  },
];

export interface VocabularyItem {
  id: string;
  term: string;
  definition: string;
  example: string;
}

export const LOOP_VOCABULARY: VocabularyItem[] = [
  {
    id: 'instruction',
    term: 'Instruction',
    definition: 'Un ordre précis donné à l’ordinateur, comme afficher un message à l’écran.',
    example: 'print("Bonjour !") est une instruction.',
  },
  {
    id: 'repetition',
    term: 'Répétition',
    definition: 'Le fait d’exécuter une même action plusieurs fois de suite.',
    example: 'Saluer 5 étudiants les uns après les autres.',
  },
  {
    id: 'boucle',
    term: 'Boucle',
    definition: 'Une structure de programmation qui automatise la répétition sans réécrire le code.',
    example: 'Une boucle for qui salue 5 personnes en seulement 2 lignes.',
  },
  {
    id: 'iteration',
    term: 'Itération',
    definition: 'Un tour complet de boucle : l’ordinateur prend une valeur et exécute le bloc une fois.',
    example: 'Saluer le 1er étudiant = 1re itération ; le 2e = 2e itération.',
  },
];

export interface SyntaxTokenInfo {
  key: string;
  label: string;
  role: string;
  simpleExplanation: string;
  example: string;
  visualDemo: string[];
}

export const SYNTAX_TOKENS: SyntaxTokenInfo[] = [
  {
    key: 'for',
    label: 'for',
    role: 'Mot-clé d’ouverture',
    simpleExplanation:
      '« for » signifie « pour » en anglais. C’est le signal qui indique à Python : prépare-toi à répéter une action.',
    example: 'for i in range(1, 4):  # Pour chaque valeur de i...',
    visualDemo: ['Python lit "for"', 'Mode répétition activé'],
  },
  {
    key: 'variable',
    label: 'variable',
    role: 'Boîte temporaire (ex. i, nom)',
    simpleExplanation:
      'C’est un nom que vous choisissez (souvent i, x ou nom). À chaque tour, cette boîte reçoit la nouvelle valeur.',
    example: 'for prenom in ["Ali", "Sara"]:  # prenom vaut "Ali", puis "Sara"',
    visualDemo: ['Tour 1 : variable = "Ali"', 'Tour 2 : variable = "Sara"'],
  },
  {
    key: 'in',
    label: 'in',
    role: 'Mot-clé de liaison (« dans »)',
    simpleExplanation:
      '« in » relie la variable à la source des valeurs. On le lit simplement : « prendre chaque élément DANS... ».',
    example: 'for i in range(3):  # i prend chaque valeur DANS range(3)',
    visualDemo: ['variable  ←  élément pris DANS  séquence'],
  },
  {
    key: 'sequence',
    label: 'sequence',
    role: 'Source des valeurs à parcourir',
    simpleExplanation:
      'C’est la collection d’éléments que Python va parcourir un par un : un range(), une liste ou même un mot.',
    example: 'range(1, 6)  ou  ["Ali", "Sara"]  ou  "PYTHON"',
    visualDemo: ['[1] → [2] → [3] → [4] → [5]'],
  },
  {
    key: 'colon',
    label: ':',
    role: 'Deux-points d’annonce de bloc',
    simpleExplanation:
      'Les deux-points « : » sont obligatoires à la fin de la ligne for. Ils annoncent : « Voici maintenant les actions à répéter ».',
    example: 'for i in range(3):  # Ne jamais oublier le :',
    visualDemo: ['Fin de l’en-tête → Ouverture du bloc répété'],
  },
  {
    key: 'indentation',
    label: '    (4 espaces)',
    role: 'Décalage vers la droite',
    simpleExplanation:
      'En Python, ce décalage de 4 espaces indique quelles lignes appartiennent à la boucle. Sans indentation, Python affiche une erreur.',
    example: 'for i in range(3):\n    print(i)  # Dans la boucle',
    visualDemo: ['4 espaces = Dedans la boucle', '0 espace = En dehors de la boucle'],
  },
];

export interface UsageExampleDef {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  title: string;
  subtitle: string;
  codeLines: string[];
  steps: Array<{
    iteration: number;
    activeLine: number;
    variables: Record<string, string | number>;
    outputAppend?: string;
    note: string;
  }>;
  finalSummary: string;
}

export const USAGE_EXAMPLES: UsageExampleDef[] = [
  {
    id: 'A',
    title: 'Exemple A · Afficher un message plusieurs fois',
    subtitle: 'Répéter une phrase 3 fois avec range(3)',
    codeLines: ['for i in range(3):', '    print("Bonjour")'],
    steps: [
      {
        iteration: 1,
        activeLine: 1,
        variables: { i: 0 },
        outputAppend: 'Bonjour',
        note: 'Tour 1 : i vaut 0. La boucle exécute print("Bonjour").',
      },
      {
        iteration: 2,
        activeLine: 1,
        variables: { i: 1 },
        outputAppend: 'Bonjour',
        note: 'Tour 2 : i vaut 1. La boucle répète print("Bonjour").',
      },
      {
        iteration: 3,
        activeLine: 1,
        variables: { i: 2 },
        outputAppend: 'Bonjour',
        note: 'Tour 3 : i vaut 2. Dernière valeur de range(3), puis la boucle s’arrête.',
      },
    ],
    finalSummary: 'Même si on n’affiche pas i, la variable i sert à compter les 3 passages (0, 1, 2).',
  },
  {
    id: 'B',
    title: 'Exemple B · Afficher les nombres de 1 à 10',
    subtitle: 'Utiliser range(1, 11) pour inclure 10',
    codeLines: ['for i in range(1, 11):', '    print(i)'],
    steps: Array.from({ length: 10 }, (_, idx) => ({
      iteration: idx + 1,
      activeLine: 1,
      variables: { i: idx + 1 },
      outputAppend: String(idx + 1),
      note: `Tour ${idx + 1} : i vaut ${idx + 1}, donc print(i) affiche ${idx + 1}.`,
    })),
    finalSummary: 'Pour atteindre 10 inclus, la borne de fin est 11 (car 11 est exclu).',
  },
  {
    id: 'C',
    title: 'Exemple C · Calculer une somme',
    subtitle: 'Accumuler les nombres de 1 à 5 dans une variable somme',
    codeLines: ['somme = 0', 'for i in range(1, 6):', '    somme = somme + i', 'print(somme)'],
    steps: [
      {
        iteration: 0,
        activeLine: 0,
        variables: { somme: 0, i: '—' },
        note: 'Avant la boucle : on initialise l’accumulateur somme à 0.',
      },
      {
        iteration: 1,
        activeLine: 2,
        variables: { i: 1, somme: 1 },
        note: 'Tour 1 : i = 1. somme devient 0 + 1 = 1.',
      },
      {
        iteration: 2,
        activeLine: 2,
        variables: { i: 2, somme: 3 },
        note: 'Tour 2 : i = 2. somme devient 1 + 2 = 3.',
      },
      {
        iteration: 3,
        activeLine: 2,
        variables: { i: 3, somme: 6 },
        note: 'Tour 3 : i = 3. somme devient 3 + 3 = 6.',
      },
      {
        iteration: 4,
        activeLine: 2,
        variables: { i: 4, somme: 10 },
        note: 'Tour 4 : i = 4. somme devient 6 + 4 = 10.',
      },
      {
        iteration: 5,
        activeLine: 2,
        variables: { i: 5, somme: 15 },
        note: 'Tour 5 : i = 5. somme devient 10 + 5 = 15.',
      },
      {
        iteration: 6,
        activeLine: 3,
        variables: { i: 5, somme: 15 },
        outputAppend: '15',
        note: 'Boucle terminée ! print(somme) (non indenté) s’exécute une seule fois et affiche 15.',
      },
    ],
    finalSummary: 'Remarquez que print(somme) n’est pas indenté : il n’affiche le résultat final qu’une seule fois après la boucle.',
  },
  {
    id: 'D',
    title: 'Exemple D · Parcourir une liste',
    subtitle: 'La variable nom reçoit successivement chaque prénom',
    codeLines: ['noms = ["Ali", "Sara", "Youssef"]', 'for nom in noms:', '    print(nom)'],
    steps: [
      {
        iteration: 0,
        activeLine: 0,
        variables: { noms: '["Ali", "Sara", "Youssef"]', nom: '—' },
        note: 'Création de la liste noms contenant 3 prénoms.',
      },
      {
        iteration: 1,
        activeLine: 2,
        variables: { nom: '"Ali"' },
        outputAppend: 'Ali',
        note: 'Tour 1 : nom reçoit le 1er élément ("Ali") et l’affiche.',
      },
      {
        iteration: 2,
        activeLine: 2,
        variables: { nom: '"Sara"' },
        outputAppend: 'Sara',
        note: 'Tour 2 : nom reçoit le 2e élément ("Sara") et l’affiche.',
      },
      {
        iteration: 3,
        activeLine: 2,
        variables: { nom: '"Youssef"' },
        outputAppend: 'Youssef',
        note: 'Tour 3 : nom reçoit le 3e élément ("Youssef") et l’affiche.',
      },
    ],
    finalSummary: 'La boucle for fonctionne aussi directement sur des listes de mots, sans avoir besoin de range().',
  },
  {
    id: 'E',
    title: 'Exemple E · Parcourir une chaîne de caractères',
    subtitle: 'Parcourir lettre par lettre le mot "PYTHON"',
    codeLines: ['for lettre in "PYTHON":', '    print(lettre)'],
    steps: ['P', 'Y', 'T', 'H', 'O', 'N'].map((ch, idx) => ({
      iteration: idx + 1,
      activeLine: 1,
      variables: { lettre: `"${ch}"` },
      outputAppend: ch,
      note: `Tour ${idx + 1} : lettre reçoit le caractère "${ch}".`,
    })),
    finalSummary: 'Une chaîne de caractères est une séquence de lettres : for la parcourt caractère par caractère.',
  },
];

export interface FrequentErrorItem {
  id: string;
  title: string;
  badge: string;
  wrongCode: string;
  whyItFails: string;
  fixedCode: string;
  expectedOutput: string;
}

export const FREQUENT_ERRORS: FrequentErrorItem[] = [
  {
    id: 'missing_colon',
    title: '1. Oublier les deux-points « : »',
    badge: 'SyntaxError',
    wrongCode: 'for i in range(1, 4)\n    print(i)',
    whyItFails:
      'Sans les deux-points « : » à la fin de l’en-tête, Python ne sait pas où commence le bloc répété et bloque immédiatement.',
    fixedCode: 'for i in range(1, 4):\n    print(i)',
    expectedOutput: '1\n2\n3',
  },
  {
    id: 'missing_indent',
    title: '2. Oublier l’indentation',
    badge: 'IndentationError',
    wrongCode: 'for i in range(1, 4):\nprint(i)',
    whyItFails:
      'En Python, les 4 espaces devant print(i) sont obligatoires pour indiquer que l’instruction est à l’intérieur de la boucle.',
    fixedCode: 'for i in range(1, 4):\n    print(i)',
    expectedOutput: '1\n2\n3',
  },
  {
    id: 'range_confusion',
    title: '3. Confondre range(5) et range(1, 5)',
    badge: 'Piège de bornes',
    wrongCode: '# L’élève veut afficher 1 à 5 :\nfor i in range(5):\n    print(i)',
    whyItFails:
      'range(5) commence à 0 par défaut et s’arrête à 4 (0, 1, 2, 3, 4). Et range(1, 5) s’arrête à 4 également !',
    fixedCode: 'for i in range(1, 6):\n    print(i)',
    expectedOutput: '1\n2\n3\n4\n5',
  },
  {
    id: 'stop_included',
    title: '4. Croire que la borne finale est incluse',
    badge: 'Borne exclue',
    wrongCode: '# L’élève veut afficher jusqu’à 10 :\nfor i in range(1, 10):\n    print(i)',
    whyItFails:
      'La deuxième valeur de range() est toujours exclue. range(1, 10) s’arrête donc à 9 et n’affiche jamais 10.',
    fixedCode: 'for i in range(1, 11):\n    print(i)',
    expectedOutput: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10',
  },
  {
    id: 'string_var',
    title: '5. Mettre des guillemets autour de la variable',
    badge: 'Erreur logique',
    wrongCode: 'for i in range(1, 4):\n    print("i")',
    whyItFails:
      'print("i") affiche littéralement la lettre i trois fois au lieu d’afficher la valeur contenue dans la variable i.',
    fixedCode: 'for i in range(1, 4):\n    print(i)',
    expectedOutput: '1\n2\n3',
  },
  {
    id: 'wrong_limits',
    title: '6. Mal choisir les limites (séquence vide)',
    badge: 'Aucune sortie',
    wrongCode: '# L’élève veut compter à rebours :\nfor i in range(5, 1):\n    print(i)',
    whyItFails:
      'Par défaut le pas est +1. En partant de 5 en avançant de +1, on s’éloigne de 1 : la boucle ne fait donc aucun tour !',
    fixedCode: 'for i in range(5, 0, -1):\n    print(i)',
    expectedOutput: '5\n4\n3\n2\n1',
  },
];

export interface MiniQuizQuestion {
  id: string;
  formatLabel: string;
  prompt: string;
  codeSnippet?: string;
  inputType: 'choice' | 'fill';
  options?: string[];
  correctAnswer: string;
  acceptedFill?: string[];
  placeholder?: string;
  successFeedback: string;
  errorFeedback: string;
  hint: string;
}

export const FORMATIVE_MINI_QUIZ: MiniQuizQuestion[] = [
  {
    id: 'mq_1',
    formatLabel: 'QCM · Rôle de la boucle',
    prompt: 'À quoi sert principalement une boucle for en Python ?',
    inputType: 'choice',
    options: [
      'À répéter automatiquement un bloc d’instructions sur chaque élément d’une séquence',
      'À exécuter une instruction une seule fois si un test est vrai',
      'À effacer les données d’une liste après affichage',
    ],
    correctAnswer:
      'À répéter automatiquement un bloc d’instructions sur chaque élément d’une séquence',
    successFeedback:
      'Exact ! La boucle for automatise la répétition en parcourant chaque valeur d’une séquence l’une après l’autre.',
    errorFeedback:
      'Pas tout à fait. Une boucle for ne sert ni aux conditions (if) ni à effacer des données.',
    hint: 'Pensez à l’exemple des 5 étudiants : elle sert à répéter une action automatiquement.',
  },
  {
    id: 'mq_2',
    formatLabel: 'Vrai ou Faux · Borne de range()',
    prompt: 'Affirmation : L’instruction range(1, 6) affiche le nombre 6 en dernier.',
    inputType: 'choice',
    options: ['Vrai', 'Faux'],
    correctAnswer: 'Faux',
    successFeedback:
      'Bravo ! C’est bien Faux : en Python, la borne de fin (6) est toujours exclue, donc range(1, 6) s’arrête à 5.',
    errorFeedback:
      'Attention au piège classique ! En Python, la deuxième valeur de range(début, fin) n’est jamais incluse.',
    hint: 'Rappelez-vous la règle d’or : range(1, 6) génère 1, 2, 3, 4 et 5.',
  },
  {
    id: 'mq_3',
    formatLabel: 'Trouver la sortie · Prédiction',
    prompt: 'Quelle sera exactement la sortie affichée par ce programme ?',
    codeSnippet: 'for k in range(0, 8, 2):\n    print(k)',
    inputType: 'choice',
    options: ['0, 2, 4, 6', '0, 2, 4, 6, 8', '2, 4, 6, 8', '0, 1, 2, 3'],
    correctAnswer: '0, 2, 4, 6',
    successFeedback:
      'Parfait ! Départ à 0, pas de +2 (0, 2, 4, 6), et arrêt avant 8 car la borne de fin 8 est exclue.',
    errorFeedback:
      'Vérifiez le point de départ (0), le pas (+2) et n’oubliez pas que 8 est exclu.',
    hint: 'Commencez à 0 et ajoutez 2 tant que vous restez strictement inférieur à 8.',
  },
  {
    id: 'mq_4',
    formatLabel: 'Compléter une instruction',
    prompt:
      'Complétez le mot manquant pour parcourir les nombres de 1 à 4 avec la fonction étudiée :',
    codeSnippet: 'for i in _____(1, 5):\n    print(i)',
    inputType: 'fill',
    correctAnswer: 'range',
    acceptedFill: ['range'],
    placeholder: 'Tapez le nom de la fonction...',
    successFeedback:
      'Exactement ! for i in range(1, 5): génère les entiers 1, 2, 3 et 4.',
    errorFeedback:
      'Ce n’est pas le bon mot. Quelle fonction Python génère une suite d’entiers entre un début et une fin ?',
    hint: 'C’est un mot anglais de 5 lettres qui commence par « r ».',
  },
  {
    id: 'mq_5',
    formatLabel: 'Identifier une erreur',
    prompt: 'Pourquoi ce code déclenche-t-il une erreur en Python ?',
    codeSnippet: 'for nom in ["Ali", "Sara"]:\nprint(nom)',
    inputType: 'choice',
    options: [
      'Il manque l’indentation (4 espaces) devant print(nom)',
      'Il faut utiliser range() à la place de la liste',
      'La variable doit obligatoirement s’appeler i',
    ],
    correctAnswer: 'Il manque l’indentation (4 espaces) devant print(nom)',
    successFeedback:
      'Très bien repéré ! En Python, toute instruction à répéter sous le « : » doit être indentée.',
    errorFeedback:
      'Regardez attentivement le début de la ligne 2 par rapport à la ligne 1.',
    hint: 'On peut tout à fait parcourir une liste avec n’importe quel nom de variable, mais regardez l’alignement de print(nom).',
  },
];

export interface MindMapBranch {
  id: string;
  label: string;
  subtitle: string;
  points: string[];
  codeExample: string;
}

export const MIND_MAP_BRANCHES: MindMapBranch[] = [
  {
    id: 'definition',
    label: 'Définition',
    subtitle: 'Automatiser une répétition',
    points: [
      'Évite de copier-coller la même instruction plusieurs fois.',
      'Parcourt les éléments d’une séquence un par un.',
      'Chaque passage s’appelle une itération.',
    ],
    codeExample: 'for i in range(3):\n    print("Bonjour")',
  },
  {
    id: 'syntaxe',
    label: 'Syntaxe',
    subtitle: 'Les 5 briques essentielles',
    points: [
      'for : annonce la boucle.',
      'variable : reçoit la valeur courante.',
      'in : relie à la séquence.',
      'sequence : range(), liste ou texte.',
      ': : ouvre le bloc répété.',
    ],
    codeExample: 'for variable in sequence:\n    instruction',
  },
  {
    id: 'range',
    label: 'range()',
    subtitle: 'Générateur d’entiers',
    points: [
      'range(n) : de 0 à n - 1.',
      'range(début, fin) : fin est toujours exclue !',
      'range(début, fin, pas) : avance selon le pas choisi.',
    ],
    codeExample: 'range(1, 6)    # 1, 2, 3, 4, 5\nrange(0, 10, 2) # 0, 2, 4, 6, 8',
  },
  {
    id: 'indentation',
    label: 'Indentation',
    subtitle: 'La règle d’or Python',
    points: [
      'Décalage obligatoire de 4 espaces sous le « : ».',
      'Toutes les lignes indentées sont répétées.',
      'Une ligne non indentée s’exécute une seule fois après la boucle.',
    ],
    codeExample: 'for i in range(1, 4):\n    print(i)\nprint("Terminé")',
  },
  {
    id: 'usages',
    label: 'Usages clés',
    subtitle: 'Au-delà des nombres',
    points: [
      'Répéter une action N fois.',
      'Calculer une somme ou un compteur (somme = somme + i).',
      'Parcourir une liste ["Ali", "Sara"] ou un mot "PYTHON".',
    ],
    codeExample: 'for nom in ["Ali", "Sara"]:\n    print(nom)',
  },
  {
    id: 'pieges',
    label: 'Pièges à éviter',
    subtitle: 'Vérifications rapides',
    points: [
      'Ne jamais oublier les deux-points « : ».',
      'Ne pas confondre print(i) et print("i").',
      'Penser à ajouter +1 sur la borne de fin pour l’inclure.',
    ],
    codeExample: '# Pour 1 à 10 inclus :\nfor i in range(1, 11):\n    print(i)',
  },
];
