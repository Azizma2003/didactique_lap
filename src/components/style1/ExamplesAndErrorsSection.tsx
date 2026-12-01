import { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Scale,
  ArrowRight,
} from 'lucide-react';
import { FREQUENT_ERRORS, USAGE_EXAMPLES } from './style1Data';

export function Step7ExamplesExplorer() {
  const [selectedId, setSelectedId] = useState<'A' | 'B' | 'C' | 'D' | 'E'>('A');
  const [stepIdx, setStepIdx] = useState<number>(-1);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);

  const example = USAGE_EXAMPLES.find((ex) => ex.id === selectedId) || USAGE_EXAMPLES[0];
  const maxIdx = example.steps.length - 1;

  useEffect(() => {
    if (!autoPlay) return;
    if (stepIdx >= maxIdx) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((prev) => Math.min(maxIdx, prev + 1));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [autoPlay, stepIdx, maxIdx]);

  const handleSelectExample = (id: 'A' | 'B' | 'C' | 'D' | 'E') => {
    setAutoPlay(false);
    setSelectedId(id);
    setStepIdx(0);
  };

  const handleToggleAuto = () => {
    if (autoPlay) {
      setAutoPlay(false);
    } else {
      if (stepIdx >= maxIdx || stepIdx < 0) {
        setStepIdx(0);
      }
      setAutoPlay(true);
    }
  };

  const handleStepForward = () => {
    setAutoPlay(false);
    setStepIdx((prev) => Math.min(maxIdx, prev + 1));
  };

  const handleReset = () => {
    setAutoPlay(false);
    setStepIdx(-1);
  };

  const currentStep = stepIdx >= 0 ? example.steps[stepIdx] : null;
  const outputs =
    stepIdx >= 0
      ? example.steps
          .slice(0, stepIdx + 1)
          .map((s) => s.outputAppend)
          .filter((v): v is string => Boolean(v))
      : [];

  const listItems = ['Ali', 'Sara', 'Youssef'];
  const stringChars = ['P', 'Y', 'T', 'H', 'O', 'N'];

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
            5 cas concrets · Simulateur interactif
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
            Explorer différents types d’utilisation de la boucle <code className="font-mono text-[#2563EB] dark:text-blue-400">for</code>
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            La boucle <code className="font-mono text-[#2563EB] dark:text-blue-300">for</code> ne sert
            pas seulement à compter ! Choisissez un exemple A à E et observez en direct son exécution.
          </p>
        </div>

        {/* Sélecteur A-E */}
        <div className="grid sm:grid-cols-5 gap-2.5">
          {USAGE_EXAMPLES.map((ex) => {
            const active = ex.id === selectedId;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleSelectExample(ex.id)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#172033] dark:text-white'
                    : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-300 hover:border-[#94A3B8]'
                }`}
              >
                <p className="font-mono text-xs font-bold text-[#2563EB] dark:text-blue-400">
                  Exemple {ex.id}
                </p>
                <p className="text-xs font-medium mt-1 leading-snug">
                  {ex.title.replace(/^Exemple [A-E] · /, '')}
                </p>
              </button>
            );
          })}
        </div>

        {/* Studio de simulation */}
        <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 space-y-5 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">{example.title}</h3>
              <p className="text-xs sm:text-sm text-slate-400">{example.subtitle}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
              <button
                type="button"
                disabled={stepIdx >= maxIdx}
                onClick={handleStepForward}
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 text-xs sm:text-sm font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Pas suivant</span>
              </button>
              <button
                type="button"
                onClick={handleToggleAuto}
                className="px-4 py-2 rounded-xl bg-[#14B8A6] hover:bg-[#0D9488] text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoPlay ? 'Pause' : 'Simuler'}</span>
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-5">
            {/* Code + Explication */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 font-mono text-sm space-y-1.5">
                {example.codeLines.map((line, lineNumber) => {
                  const isActive = currentStep?.activeLine === lineNumber;
                  return (
                    <div
                      key={`${example.id}-${lineNumber}`}
                      className={`px-3 py-1.5 rounded-lg flex items-center gap-3 transition-colors ${
                        isActive
                          ? 'bg-[#2563EB]/30 border border-cyan-400/50 text-white'
                          : 'text-slate-300'
                      }`}
                    >
                      <span className="text-xs text-slate-500 w-4 select-none tabular-nums">
                        {lineNumber + 1}
                      </span>
                      <span className="whitespace-pre">{line}</span>
                    </div>
                  );
                })}
              </div>

              {/* Visualisation dédiée pour liste (D) ou chaîne (E) */}
              {example.id === 'D' && (
                <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2">
                  <p className="text-xs font-mono text-slate-400">Parcours de la liste noms</p>
                  <div className="flex flex-wrap gap-2">
                    {listItems.map((item) => {
                      const active = currentStep?.variables.nom === `"${item}"`;
                      return (
                        <div
                          key={item}
                          className={`px-3.5 py-2 rounded-lg font-mono text-xs sm:text-sm border transition-all ${
                            active
                              ? 'bg-[#14B8A6] text-slate-950 border-teal-200 font-bold scale-105'
                              : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          &quot;{item}&quot;
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {example.id === 'E' && (
                <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2">
                  <p className="text-xs font-mono text-slate-400">Parcours caractère par caractère</p>
                  <div className="flex flex-wrap gap-2">
                    {stringChars.map((ch, idx) => {
                      const active = stepIdx === idx;
                      const done = stepIdx > idx;
                      return (
                        <div
                          key={`${ch}-${idx}`}
                          className={`w-10 h-10 rounded-lg font-mono text-sm font-bold flex items-center justify-center border transition-all ${
                            active
                              ? 'bg-[#22D3EE] text-slate-950 border-cyan-200 scale-105'
                              : done
                              ? 'bg-teal-950/60 border-teal-500/50 text-teal-300'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {ch}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-[#0F1E36] border border-slate-700/80 text-sm text-slate-200 leading-relaxed min-h-[72px]">
                {currentStep
                  ? currentStep.note
                  : 'Cliquez sur « Simuler » ou « Pas suivant » pour démarrer l’exécution de cet exemple.'}
              </div>
            </div>

            {/* Variables & Console */}
            <div className="lg:col-span-6 space-y-4">
              <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono">Variables en mémoire</span>
                  <span className="font-mono tabular-nums text-cyan-300">
                    Étape {Math.max(0, stepIdx + 1)} / {example.steps.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {currentStep ? (
                    Object.entries(currentStep.variables).map(([varName, varVal]) => (
                      <div
                        key={varName}
                        className="p-3 rounded-lg bg-[#0F172A] border border-slate-800"
                      >
                        <p className="text-[11px] font-mono text-slate-400">{varName}</p>
                        <p className="font-mono text-base sm:text-lg font-bold text-cyan-300 tabular-nums mt-0.5 break-all">
                          {varVal}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-2 text-xs text-slate-500 py-2">
                      En attente du lancement de la simulation...
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2">
                <p className="text-xs font-mono text-slate-400">Sortie console produite</p>
                <div className="font-mono text-sm min-h-[145px] max-h-52 overflow-y-auto space-y-1">
                  {outputs.length === 0 ? (
                    <span className="text-slate-500">// Aucune sortie affichée pour le moment</span>
                  ) : (
                    outputs.map((line, i) => (
                      <div key={`${line}-${i}`} className="text-emerald-300 tabular-nums">
                        {line}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="surface-soft-teal p-5 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#0D9488] dark:text-teal-400 shrink-0 mt-0.5" />
          <p className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
            <strong className="font-semibold">À retenir sur cet exemple :</strong> {example.finalSummary}
          </p>
        </div>
      </div>
    </div>
  );
}

export function Step8FrequentErrors() {
  const [selectedErrorId, setSelectedErrorId] = useState<string>(FREQUENT_ERRORS[0].id);

  const activeError =
    FREQUENT_ERRORS.find((e) => e.id === selectedErrorId) || FREQUENT_ERRORS[0];

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400">
            Diagnostic et prévention · 6 pièges classiques
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
            Attention aux erreurs fréquentes !
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            Même les programmeurs expérimentés ont rencontré ces erreurs au début. Cliquez sur chaque
            cas pour comparer le code erroné et sa correction immédiate.
          </p>
        </div>

        {/* Grille sélective des 6 erreurs */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FREQUENT_ERRORS.map((err) => {
            const active = err.id === selectedErrorId;
            return (
              <button
                key={err.id}
                type="button"
                onClick={() => setSelectedErrorId(err.id)}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#172033] dark:text-white'
                    : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200 hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#2563EB] dark:text-blue-400' : 'text-amber-500'
                    }`}
                  />
                  <span className="font-mono text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    {err.badge}
                  </span>
                </div>
                <p className="text-sm font-semibold leading-snug">{err.title}</p>
              </button>
            );
          })}
        </div>

        {/* Détail côte à côte : Erreur vs Correction */}
        <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 space-y-5 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="font-display text-lg font-semibold text-white">{activeError.title}</h3>
            <span className="font-mono text-xs text-rose-300">Diagnostic : {activeError.badge}</span>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {/* Code erroné */}
            <div className="rounded-xl bg-[#160F1C] border border-rose-500/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-rose-300 text-sm font-semibold">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>Code erroné</span>
              </div>
              <pre className="rounded-lg bg-[#090D16] p-3.5 font-mono text-xs sm:text-sm text-rose-200 overflow-x-auto leading-6">
                {activeError.wrongCode}
              </pre>
              <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed">
                <strong>Pourquoi ça échoue :</strong> {activeError.whyItFails}
              </p>
            </div>

            {/* Code corrigé */}
            <div className="rounded-xl bg-[#0A1E24] border border-teal-500/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-teal-300 text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Code corrigé</span>
              </div>
              <pre className="rounded-lg bg-[#070E1C] p-3.5 font-mono text-xs sm:text-sm text-emerald-200 overflow-x-auto leading-6">
                {activeError.fixedCode}
              </pre>
              <div className="rounded-lg bg-[#070E1C] border border-slate-800 p-3 font-mono text-xs text-cyan-300">
                <span className="text-slate-400">Sortie attendue : </span>
                <span className="whitespace-pre-wrap">{activeError.expectedOutput}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Step9MethodComparison() {
  const [targetCount, setTargetCount] = useState<5 | 100>(5);

  return (
    <div className="space-y-6">
      {/* Comparaison visuelle Répétition manuelle vs Boucle for */}
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
              Prise de recul · Comparaison des approches
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
              Pourquoi la boucle <code className="font-mono text-[#2563EB] dark:text-blue-400">for</code> est-elle supérieure ?
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTargetCount(5)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                targetCount === 5
                  ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-300 shadow-sm'
                  : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              Pour 5 fois
            </button>
            <button
              type="button"
              onClick={() => setTargetCount(100)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                targetCount === 100
                  ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-300 shadow-sm'
                  : 'text-[#64748B] dark:text-slate-400'
              }`}
            >
              Pour 100 fois
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div className="surface-elevated p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#172033] dark:text-white">
                Méthode manuelle (sans boucle)
              </h3>
              <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                {targetCount} lignes
              </span>
            </div>
            <pre className="code-panel p-4 font-mono text-xs text-slate-300 leading-6">
              {targetCount === 5
                ? `print("Bonjour")\nprint("Bonjour")\nprint("Bonjour")\nprint("Bonjour")\nprint("Bonjour")`
                : `print("Bonjour")  # ligne 1\nprint("Bonjour")  # ligne 2\n...\n# Encore 97 copier-coller !\nprint("Bonjour")  # ligne 100`}
            </pre>
            <ul className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 space-y-1.5">
              <li>• Temps d’écriture : long et fastidieux</li>
              <li>• Modification : il faut corriger {targetCount} lignes une par une</li>
              <li>• Lisibilité : difficile de vérifier s’il y a bien {targetCount} appels</li>
            </ul>
          </div>

          <div className="surface-elevated p-5 space-y-3 border-[#0D9488]/40">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#172033] dark:text-white">
                Avec une boucle <code className="font-mono text-[#0D9488] dark:text-teal-400">for</code>
              </h3>
              <span className="font-mono text-xs font-bold text-[#0D9488] dark:text-teal-400 tabular-nums">
                2 lignes seulement
              </span>
            </div>
            <pre className="code-panel p-4 font-mono text-xs text-teal-200 leading-6">
              {`for i in range(${targetCount}):\n    print("Bonjour")`}
            </pre>
            <ul className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 space-y-1.5">
              <li>• Temps d’écriture : quasi instantané, quel que soit le nombre</li>
              <li>• Modification : un seul endroit à changer</li>
              <li>• Lisibilité : le chiffre {targetCount} saute immédiatement aux yeux</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Comparaison courte for vs while */}
      <div className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <Scale className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
          <h3 className="font-display text-xl font-bold text-[#172033] dark:text-white">
            Pour situer <code className="font-mono text-[#2563EB] dark:text-blue-400">for</code> face à{' '}
            <code className="font-mono text-[#0D9488] dark:text-teal-400">while</code>
          </h3>
        </div>
        <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
          En Python, il existe un autre type de boucle appelé <code className="font-mono font-semibold">while</code>{' '}
          (« tant que »). Il est utile de savoir simplement quand choisir l’une ou l’autre :
        </p>

        <div className="grid md:grid-cols-2 gap-5">
          <div className="surface-soft-blue p-5 space-y-2.5">
            <p className="font-display text-base font-bold text-[#2563EB] dark:text-blue-300">
              Utiliser la boucle <code className="font-mono">for</code>
            </p>
            <p className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
              Quand on <strong>connaît à l’avance</strong> le nombre de répétitions ou la liste des
              éléments à parcourir.
            </p>
            <p className="text-xs font-mono text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
              Ex. : afficher de 1 à 10, saluer 5 étudiants, lire une liste.
            </p>
          </div>

          <div className="surface-soft-teal p-5 space-y-2.5">
            <p className="font-display text-base font-bold text-[#0D9488] dark:text-teal-300">
              Utiliser la boucle <code className="font-mono">while</code>
            </p>
            <p className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
              Quand on ne sait pas combien de tours seront nécessaires, et qu’on répète{' '}
              <strong>tant qu’une condition</strong> reste vraie.
            </p>
            <p className="text-xs font-mono text-[#64748B] dark:text-slate-400 flex items-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5 text-[#0D9488]" />
              Ex. : redemander un mot de passe tant qu’il est incorrect.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
