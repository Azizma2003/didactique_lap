export type SocraticInteractionType =
  | 'choice'
  | 'hypothesis'
  | 'order_steps'
  | 'multi_choice'
  | 'code_click'
  | 'indent_choice'
  | 'number_line'
  | 'prediction_sim'
  | 'pb1_fill'
  | 'pb2_bounds'
  | 'pb3_sum_order'
  | 'pb4_list_fill'
  | 'pb5_string_fill'
  | 'final_challenge';

export interface SocraticStepDefinition {
  id: string;
  phase: number;
  phaseLabel: string;
  title: string;
  tutorContext: string;
  question: string;
  interactionType: SocraticInteractionType;
  concept: string;
  options?: Array<{ id: string; label: string; detail?: string }>;
  orderItems?: string[];
  clickQuestionFocus?: 'var' | 'colon';
  roleQuestion?: {
    prompt: string;
    options: Array<{ id: string; label: string }>;
  };
  numberLineConfig?: {
    expression: string;
    min: number;
    max: number;
    followUpPrompt: string;
    followUpOptions: Array<{ id: string; label: string }>;
    explorerDefaults: { start: number; stop: number; step: number };
  };
  hints: [string, string, string];
  reframe: {
    analogy: string;
    simplerQuestion: string;
    example: string;
  };
}

export const ERROR_CODE_LABELS: Record<string, string> = {
  misread_similarity: 'Distinction entre action identique et donnée qui varie',
  incomplete_observation: 'Repérage des éléments invariants dans un code répétitif',
  manual_copy_bias: 'Tendance à dupliquer manuellement plutôt qu’automatiser',
  vague_hypothesis: 'Formulation d’une règle de répétition générale',
  order_stop_misplaced: 'Placement de la condition d’arrêt en fin de boucle',
  order_mismatch: 'Enchaînement logique préparation → répétition → arrêt',
  irrelevant_hardware_detail: 'Distinction entre logique algorithmique et matériel',
  missing_loop_requirement: 'Identification des 2 éléments clés d’une boucle',
  if_vs_for: 'Confusion entre condition (if) et répétition (for)',
  def_vs_for: 'Confusion entre fonction (def) et boucle (for)',
  wrong_keyword: 'Choix du mot-clé for',
  wrong_token_clicked: 'Repérage de la variable de boucle dans l’en-tête',
  wrong_variable_role: 'Rôle dynamique de la variable d’itération',
  missing_colon_focus: 'Rôle syntaxique des deux-points « : »',
  wrong_in_range_role: 'Rôle de « in range(...) »',
  indentation_myth: 'Importance fonctionnelle de l’indentation Python',
  wrong_indentation_reason: 'Délimitation du bloc répété par l’indentation',
  one_based_confusion: 'Départ à 0 par défaut dans range(n)',
  stop_included_confusion: 'Borne de fin exclue dans range(n)',
  why_zero_unclear: 'Compréhension du comptage à partir de 0',
  range_5_mismatch: 'Valeurs générées par range(5)',
  stop_included_in_1_6: 'Borne supérieure exclue dans range(start, stop)',
  started_at_zero_instead_of_one: 'Prise en compte du paramètre start dans range(1, 6)',
  range_1_6_mismatch: 'Lecture de range(1, 6)',
  ten_included_in_step: 'Borne supérieure exclue avec un pas personnalisé',
  step_meaning_confusion: 'Rôle du 3e paramètre (step / pas)',
  range_step_mismatch: 'Lecture de range(0, 10, 2)',
  prediction_mismatch: 'Prédiction de trace d’exécution avant simulation',
  off_by_one_10: 'Ajustement de stop à N + 1 pour inclure N',
  init_not_first: 'Initialisation de l’accumulateur avant la boucle',
  print_before_end: 'Placement de print() hors de la boucle pour le total',
  wrong_sum_prediction: 'Calcul de l’accumulation progressive',
  wrong_iterable_list: 'Parcours direct d’une liste avec for',
  printed_mismatch_list: 'Utilisation de la variable d’itération dans le corps',
  wrong_string_seq: 'Itération directe sur une chaîne de caractères',
  challenge_bug_misidentified: 'Diagnostic de l’exclusion de la borne supérieure',
  challenge_old_prediction_wrong: 'Prédiction de la sortie d’un code erroné',
  challenge_wrong_output: 'Écriture d’une boucle for corrigée',
};

export const SOCRATIC_STEPS: SocraticStepDefinition[] = [
  {
    id: 'p1_observe',
    phase: 1,
    phaseLabel: 'Phase 1 · Découvrir le problème',
    title: 'Envoyer le même message à 5 étudiants',
    tutorContext:
      'Tu es chargé d’envoyer le message « Bienvenue » à 5 étudiants. Regarde le programme naïf ci-contre avant qu’on te parle d’un quelconque outil Python.',
    question: 'En observant ces 5 instructions, que remarques-tu en premier ?',
    interactionType: 'choice',
    concept: 'Identifier une répétition dans une situation concrète',
    options: [
      {
        id: 'same_action_diff_student',
        label: 'L’action d’envoyer est répétée à l’identique ; seul le destinataire change.',
      },
      {
        id: 'different_actions',
        label: 'Chaque ligne réalise une opération mathématique différente.',
      },
      {
        id: 'unrelated',
        label: 'Les cinq instructions n’ont aucun point commun entre elles.',
      },
    ],
    hints: [
      'Compare le début de chaque ligne : quel mot retrouve-t-on partout ?',
      'L’action « Envoyer("Bienvenue", ...) » revient 5 fois ; seul « Etudiant_1 », « Etudiant_2 »... change.',
      'Choisis la proposition qui indique que l’action est identique et que seul le destinataire varie.',
    ],
    reframe: {
      analogy:
        'Imagine que tu écrives 5 invitations identiques à la main : tu rédiges exactement la même phrase 5 fois, en changeant juste le prénom sur l’enveloppe.',
      simplerQuestion: 'Dans ces 5 lignes, qu’est-ce qui est recopié exactement pareil à chaque fois ?',
      example: 'Envoyer("Bienvenue", Etudiant_1) puis Envoyer("Bienvenue", Etudiant_2)...',
    },
  },
  {
    id: 'p1_automate',
    phase: 1,
    phaseLabel: 'Phase 1 · Découvrir le problème',
    title: 'Éviter d’écrire 5 fois (ou 500 fois) la même ligne',
    tutorContext:
      'Parfait, tu as repéré le motif répétitif ! Imagine maintenant que l’école accueille 500 nouveaux étudiants demain matin.',
    question: 'Comment pourrais-tu éviter de réécrire 500 fois la même instruction ?',
    interactionType: 'hypothesis',
    concept: 'Formuler le besoin d’automatisation',
    options: [
      {
        id: 'repeat_once',
        label: 'Écrire l’instruction une seule fois et demander à l’ordinateur de la répéter pour chaque étudiant.',
      },
      {
        id: 'copy_faster',
        label: 'Faire un copier-coller très rapide de 500 lignes dans le fichier.',
      },
    ],
    hints: [
      'Pense à ce qui reste lisible et facile à modifier si le texte du message change demain.',
      'En programmation, on préfère donner une règle unique que l’ordinateur applique plusieurs fois.',
      'Sélectionne l’idée d’écrire l’action une fois et de la faire répéter automatiquement, puis formule-la en quelques mots.',
    ],
    reframe: {
      analogy:
        'Plutôt que d’envoyer 500 SMS un par un, tu crées une liste de diffusion et tu cliques une seule fois sur « Envoyer à chacun ».',
      simplerQuestion:
        'Vaut-il mieux écrire 500 lignes presque identiques, ou écrire 1 consigne répétée automatiquement ?',
      example: '« Pour chaque étudiant de 1 à 500, envoie le message ».',
    },
  },
  {
    id: 'p2_repetition',
    phase: 2,
    phaseLabel: 'Phase 2 · Principe de répétition',
    title: 'Comment fonctionne une répétition automatisée ?',
    tutorContext:
      'Tu viens de découvrir l’idée clé : ne pas répéter le code à la main, mais faire répéter l’exécution par la machine. Observons la différence sur le schéma.',
    question: 'Remets dans l’ordre logique les 4 étapes d’une répétition automatisée :',
    interactionType: 'order_steps',
    concept: 'Distinguer exécution manuelle et répétition automatisée',
    orderItems: [
      'Définir le nombre de répétitions (5)',
      'Écrire l’instruction à répéter',
      'Laisser l’ordinateur exécuter les tours automatiquement',
      'Arrêter l’exécution une fois les 5 tours terminés',
    ],
    hints: [
      'Par quoi commence-t-on avant même que l’ordinateur lance le premier tour ?',
      'On indique d’abord combien de fois (5) et quelle action faire, puis la machine tourne et s’arrête à la fin.',
      'Ordre : 1) Définir le nombre → 2) Écrire l’instruction → 3) Exécuter les tours → 4) Arrêter après 5 tours.',
    ],
    reframe: {
      analogy:
        'Comme un coach qui dit à un coureur : « Fais 5 tours (1), en courant à allure régulière (2), enchaîne les tours (3) et stoppe au 5e (4) ».',
      simplerQuestion: 'Quelle étape arrive forcément tout à la fin : préparer, exécuter ou arrêter ?',
      example: 'Préparer la cible (5) → Décrire le geste → Répéter → S’arrêter.',
    },
  },
  {
    id: 'p3_keyword',
    phase: 3,
    phaseLabel: 'Phase 3 · Découvrir la boucle for',
    title: 'Nommer le mécanisme en Python',
    tutorContext:
      'En algorithmique, on appelle ce mécanisme une boucle : elle « tourne » autant de fois que demandé sans réécrire le code.',
    question:
      'En Python, quel mot-clé anglais signifie « pour » (comme dans « POUR chaque tour de 1 à 5 ») et permet de créer cette boucle ?',
    interactionType: 'choice',
    concept: 'Rôle du mot-clé for',
    options: [
      { id: 'if', label: 'if', detail: 'Tester une condition (« si »)' },
      { id: 'for', label: 'for', detail: 'Parcourir une séquence (« pour »)' },
      { id: 'def', label: 'def', detail: 'Définir une fonction' },
      { id: 'print', label: 'print', detail: 'Afficher du texte' },
    ],
    hints: [
      'Pense au mot anglais pour « pour ».',
      '`if` veut dire « si » et `def` veut dire « définir ». Cherche le mot de 3 lettres qui signifie « pour ».',
      'Il s’agit du mot-clé `for`.',
    ],
    reframe: {
      analogy:
        'On dit souvent « FOR each student » en anglais pour « POUR chaque étudiant ».',
      simplerQuestion: 'Quel mot anglais correspond à « pour » ?',
      example: 'for i in range(5):',
    },
  },
  {
    id: 'p4_indent',
    phase: 4,
    phaseLabel: 'Phase 4 · Découvrir la syntaxe',
    title: 'Le mystère du décalage vers la droite',
    tutorContext:
      'Regarde la deuxième ligne : `    print("Bonjour")` n’est pas collée au bord gauche. Teste l’interrupteur visuel sur le schéma pour voir la différence.',
    question: 'Pourquoi l’instruction `print("Bonjour")` est-elle décalée vers la droite ?',
    interactionType: 'indent_choice',
    concept: 'Rôle de l’indentation Python',
    options: [
      {
        id: 'belongs_to_loop',
        label: 'Pour indiquer à Python que cette instruction fait partie du bloc répété par `for`.',
      },
      {
        id: 'aesthetic_only',
        label: 'Uniquement pour rendre le code plus joli, sans aucun effet sur l’exécution.',
      },
      {
        id: 'stop_loop',
        label: 'Pour arrêter la boucle immédiatement après le premier tour.',
      },
    ],
    hints: [
      'En Python, comment distingue-t-on une ligne qui est DANS la boucle d’une ligne qui vient APRÈS la boucle ?',
      'Sans ce décalage (4 espaces), Python déclenche une erreur d’indentation.',
      'L’indentation sert à délimiter le bloc d’instructions exécuté à chaque tour de boucle.',
    ],
    reframe: {
      analogy:
        'Dans un sommaire, les sous-chapitres décalés vers la droite appartiennent au chapitre principal au-dessus.',
      simplerQuestion: 'Si une ligne n’est PAS décalée sous `for`, appartient-elle à la boucle ?',
      example: 'Décalée = répétée à chaque tour · Alignée à gauche = exécutée après.',
    },
  },
  {
    id: 'p5_range_5',
    phase: 5,
    phaseLabel: 'Phase 5 · Découvrir range()',
    title: 'Explorer `range(5)` sur la ligne numérique',
    tutorContext:
      'Intéressons-nous maintenant aux valeurs exactes générées par `range()`. Commençons avec un seul nombre : `range(5)`.',
    question:
      'Clique sur la ligne numérique pour sélectionner TOUTES les valeurs générées par `range(5)`, puis explique pourquoi cela démarre ainsi :',
    interactionType: 'number_line',
    concept: 'Départ à 0 par défaut dans range(n)',
    numberLineConfig: {
      expression: 'range(5)',
      min: 0,
      max: 8,
      followUpPrompt: 'Pourquoi `range(5)` s’arrête-t-il à 4 et commence-t-il à 0 ?',
      followUpOptions: [
        {
          id: 'five_values_from_zero',
          label: 'Python compte à partir de 0 par défaut : de 0 à 4, il y a bien 5 valeurs (5 est exclu).',
        },
        {
          id: 'python_cant_5',
          label: 'Python ne sait pas afficher le chiffre 5.',
        },
      ],
      explorerDefaults: { start: 0, stop: 5, step: 1 },
    },
    hints: [
      'Combien d’entiers faut-il pour faire 5 tours si l’on commence à compter à 0 ?',
      'En informatique, l’indice 0 est le premier élément : 0, 1, 2, 3, 4 font déjà 5 nombres !',
      'Sélectionne 0, 1, 2, 3, 4 (sans cliquer sur 5).',
    ],
    reframe: {
      analogy:
        'Les étages d’un immeuble en France commencent au niveau 0 (rez-de-chaussée). Si l’immeuble a 5 niveaux (0, 1, 2, 3, 4), le plus haut s’appelle 4 !',
      simplerQuestion: 'Quels sont les 5 premiers entiers en commençant par 0 ?',
      example: '0, 1, 2, 3, 4  (total : 5 nombres)',
    },
  },
  {
    id: 'p5_range_1_6',
    phase: 5,
    phaseLabel: 'Phase 5 · Découvrir range()',
    title: 'Fixer le début et la fin : `range(1, 6)`',
    tutorContext:
      'Et si l’on veut commencer à 1 au lieu de 0 ? On donne deux nombres à `range(début, fin)`. Observons `range(1, 6)`.',
    question:
      'Sélectionne sur la ligne numérique les valeurs générées par `range(1, 6)`, puis déduis la règle sur le 2e nombre :',
    interactionType: 'number_line',
    concept: 'Borne de départ incluse et borne de fin exclue',
    numberLineConfig: {
      expression: 'range(1, 6)',
      min: 0,
      max: 8,
      followUpPrompt: 'Quelle règle découvre-t-on pour les deux paramètres de `range(1, 6)` ?',
      followUpOptions: [
        {
          id: 'stop_excluded',
          label: 'Le début (1) est inclus, mais la borne de fin (6) est toujours exclue.',
        },
        {
          id: 'both_included',
          label: 'Les deux nombres 1 et 6 sont toujours inclus.',
        },
      ],
      explorerDefaults: { start: 1, stop: 6, step: 1 },
    },
    hints: [
      'On démarre cette fois au 1er paramètre (1).',
      'Tout comme 5 était exclu dans `range(5)`, la borne 6 est exclue dans `range(1, 6)`.',
      'Clique sur 1, 2, 3, 4 et 5 (et laisse 6 décoché).',
    ],
    reframe: {
      analogy:
        'Un panneau d’autoroute indique « Zone de travaux du km 1 jusqu’avant le km 6 » : au km 6, les travaux sont déjà finis.',
      simplerQuestion: 'Quels nombres entiers vont de 1 (inclus) jusqu’à juste avant 6 ?',
      example: 'range(1, 6) → 1, 2, 3, 4, 5',
    },
  },
  {
    id: 'p5_range_step',
    phase: 5,
    phaseLabel: 'Phase 5 · Découvrir range()',
    title: 'Ajouter un pas : `range(0, 10, 2)`',
    tutorContext:
      'Maintenant, ajoutons un 3e paramètre : `range(0, 10, 2)`. Après ta réponse, tu pourras manipuler librement les 3 curseurs `start`, `stop` et `step` !',
    question:
      'Sélectionne les valeurs générées par `range(0, 10, 2)` sur la ligne numérique et identifie le rôle du `2` :',
    interactionType: 'number_line',
    concept: 'Les 3 paramètres start, stop, step',
    numberLineConfig: {
      expression: 'range(0, 10, 2)',
      min: 0,
      max: 10,
      followUpPrompt: 'Que contrôle le 3e paramètre (`2`) dans `range(0, 10, 2)` ?',
      followUpOptions: [
        {
          id: 'jump_size',
          label: 'Le pas (`step`) : de combien on avance entre deux valeurs successives (+2).',
        },
        {
          id: 'repeat_count',
          label: 'Le nombre total de valeurs à afficher (seulement 2 valeurs).',
        },
      ],
      explorerDefaults: { start: 0, stop: 10, step: 2 },
    },
    hints: [
      'On part de 0, et au lieu d’avancer de +1, on saute de +2 en +2.',
      'Attention à la règle d’or de `stop = 10` : la borne 10 reste exclue !',
      'Clique sur 0, 2, 4, 6, 8 et choisis que `2` est le pas d’avancement.',
    ],
    reframe: {
      analogy:
        'Tu montes des marches numérotées de 0 à 10 deux par deux, en t’arrêtant avant de poser le pied sur la marche 10.',
      simplerQuestion: 'En partant de 0 et en ajoutant +2 à chaque fois sous 10, quels nombres obtiens-tu ?',
      example: '0, 2, 4, 6, 8',
    },
  },
  {
    id: 'p6_predict',
    phase: 6,
    phaseLabel: 'Phase 6 · Fonctionnement de la boucle',
    title: 'Prédire l’exécution avant de lancer la simulation',
    tutorContext:
      'Regarde le programme `for i in range(1, 6):` suivi de `    print(i)`. Avant de lancer l’animation pas à pas, fais tes 4 prédictions !',
    question: 'Prédis ce que fera la boucle avant de vérifier en animation :',
    interactionType: 'prediction_sim',
    concept: 'Trace mentale d’exécution et condition d’arrêt',
    hints: [
      'Commence par lister dans ta tête les valeurs produites par `range(1, 6)`.',
      'Les valeurs sont 1, 2, 3, 4, 5 : combien y en a-t-il ? Quelle est la 1re et la dernière ?',
      '1re valeur = 1, nombre d’exécutions = 5, dernière valeur = 5, et arrêt dès que la séquence est terminée.',
    ],
    reframe: {
      analogy:
        'Imagine une liste de 5 tickets numérotés 1, 2, 3, 4, 5 : tu prends le ticket n°1 d’abord, tu fais 5 appels au total, le dernier appelé est le 5, puis le distributeur est vide.',
      simplerQuestion: 'Sur 1, 2, 3, 4, 5 : quel est le premier, le total et le dernier ?',
      example: 'Début = 1 · Total = 5 tours · Fin = 5.',
    },
  },
  {
    id: 'p7_pb3_sum',
    phase: 7,
    phaseLabel: 'Phase 7 · Application guidée',
    title: 'Calculer la somme des nombres de 1 à 5',
    tutorContext:
      'Dernier défi guidé : au lieu de simplement afficher `i`, on veut additionner `1 + 2 + 3 + 4 + 5` dans une variable `somme`.',
    question: 'Ordonne les 4 lignes du programme et prédis la somme finale obtenue :',
    interactionType: 'pb3_sum_order',
    concept: 'Accumulation progressive dans une boucle for',
    orderItems: [
      'somme = 0',
      'for i in range(1, 6):',
      '    somme = somme + i',
      'print(somme)',
    ],
    hints: [
      'Peut-on ajouter `i` à `somme` si `somme` n’a pas encore été créée à 0 avant la boucle ?',
      'La ligne indentée `    somme = somme + i` va juste sous `for`, et `print(somme)` tout à la fin.',
      'Ordre : `somme = 0` → `for i in range(1, 6):` → `    somme = somme + i` → `print(somme)`, qui affiche 15.',
    ],
    reframe: {
      analogy:
        'Pour compter la monnaie dans une tirelire sur 5 jours, tu commences à 0€, tu ajoutes chaque pièce dedans chaque jour, puis tu lis le total final le 5e jour.',
      simplerQuestion: 'Où doit être `somme = 0` (avant ou après `for`) et combien vaut `1+2+3+4+5` ?',
      example: 'somme = 0 au début · total final = 15.',
    },
  },
];
