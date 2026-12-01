import { useEffect, useState } from 'react';
import { Play, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { SYNTAX_TOKENS } from './style1Data';

export function Step3ForConcept() {
  const [mode, setMode] = useState<'normal' | 'loop'>('loop');
  const [stepCount, setStepCount] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const maxSteps = mode === 'normal' ? 1 : 4;
    if (stepCount >= maxSteps) {
      setRunning(false);
      return;
    }
    const timer = window.setTimeout(() => setStepCount((s) => s + 1), 650);
    return () => window.clearTimeout(timer);
  }, [running, stepCount, mode]);

  const handleRun = (selectedMode: 'normal' | 'loop') => {
    setMode(selectedMode);
    setStepCount(0);
    setRunning(true);
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
            La solution en Python
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
            La boucle <code className="font-mono text-[#2563EB] dark:text-blue-400">for</code> : répéter simplement et proprement
          </h2>
          <p className="text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            Pour résoudre le problème des actions répétitives, Python propose la boucle{' '}
            <strong>for</strong> (qui veut dire « pour »). Elle permet de répéter une instruction
            pour chaque élément d’une suite connue à l’avance.
          </p>
        </div>

        {/* 4 cartes pédagogiques courtes */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              q: 'Qu’est-ce qu’une boucle for ?',
              a: 'Une instruction Python qui parcourt une séquence d’éléments et répète un bloc de code pour chacun.',
            },
            {
              q: 'À quoi sert-elle ?',
              a: 'À éviter d’écrire plusieurs fois le même code lorsqu’on sait combien de fois agir.',
            },
            {
              q: 'Quand l’utiliser ?',
              a: 'Dès que vous devez compter (1 à 10), afficher 5 messages, ou parcourir une liste de prénoms.',
            },
            {
              q: 'Comment fonctionne-t-elle ?',
              a: 'À chaque tour, elle place la valeur suivante dans une variable puis exécute le bloc indenté.',
            },
          ].map((card) => (
            <div key={card.q} className="surface-elevated p-4 space-y-2">
              <h3 className="font-display text-sm font-semibold text-[#172033] dark:text-white">
                {card.q}
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {card.a}
              </p>
            </div>
          ))}
        </div>

        {/* Comparaison animée : instruction normale vs instruction répétée */}
        <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 space-y-5 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base sm:text-lg font-semibold text-white">
                Instruction normale vs Instruction dans une boucle for
              </h3>
              <p className="text-xs text-slate-400">
                Comparez le nombre d’exécutions en lançant les deux animations.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleRun('normal')}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'normal'
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                Instruction normale (1x)
              </button>
              <button
                type="button"
                onClick={() => handleRun('loop')}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'loop'
                    ? 'bg-[#14B8A6] text-slate-950 font-semibold'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                Boucle for (4x)
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 space-y-3">
              <p className="text-xs font-mono text-slate-400">Code exécuté</p>
              {mode === 'normal' ? (
                <pre className="font-mono text-sm text-blue-200 leading-7">
                  <span className={stepCount === 1 ? 'bg-blue-500/25 px-1.5 py-0.5 rounded text-white' : ''}>
                    print("Action exécutée")
                  </span>
                </pre>
              ) : (
                <pre className="font-mono text-sm text-teal-200 leading-7">
                  <div>for i in range(4):</div>
                  <div className={stepCount > 0 ? 'bg-teal-500/25 px-1.5 py-0.5 rounded text-white inline-block' : ''}>
                    {'    print("Action exécutée")'}
                  </div>
                </pre>
              )}
              <p className="text-xs text-slate-400">
                Exécutions comptées :{' '}
                <strong className="font-mono text-cyan-300 tabular-nums">
                  {stepCount} / {mode === 'normal' ? 1 : 4}
                </strong>
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2">
              <p className="text-xs font-mono text-slate-400">Console de sortie</p>
              <div className="font-mono text-sm space-y-1 min-h-[100px]">
                {stepCount === 0 ? (
                  <span className="text-slate-500">// Cliquez sur un bouton ci-dessus pour observer</span>
                ) : (
                  Array.from({ length: stepCount }, (_, idx) => (
                    <div key={idx} className="text-emerald-300 tabular-nums">
                      Action exécutée (passage {idx + 1})
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface Step4SyntaxProps {
  exploredTokens: string[];
  onExploreToken: (key: string) => void;
}

export function Step4SyntaxBreakdown({ exploredTokens, onExploreToken }: Step4SyntaxProps) {
  const [selectedKey, setSelectedKey] = useState<string>('for');
  const [includeFinalPrintInLoop, setIncludeFinalPrintInLoop] = useState<boolean>(false);

  const handleSelect = (key: string) => {
    setSelectedKey(key);
    onExploreToken(key);
  };

  const activeToken =
    SYNTAX_TOKENS.find((t) => t.key === selectedKey) || SYNTAX_TOKENS[0];

  return (
    <div className="space-y-6">
      {/* Décomposition interactive */}
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Anatomie interactive · Cliquez sur chaque brique
            </p>
            <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
              Les 6 éléments de la syntaxe Python
            </h2>
          </div>
          <span className="font-mono text-xs sm:text-sm font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
            {exploredTokens.length} / {SYNTAX_TOKENS.length} éléments explorés
          </span>
        </div>

        {/* Code cliquable */}
        <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="font-mono text-base sm:text-xl flex flex-wrap items-center gap-2">
            {(['for', 'variable', 'in', 'sequence', 'colon'] as const).map((k) => {
              const info = SYNTAX_TOKENS.find((t) => t.key === k)!;
              const isSelected = selectedKey === k;
              const isSeen = exploredTokens.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleSelect(k)}
                  className={`px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#2563EB] border-cyan-300 text-white font-semibold scale-[1.03]'
                      : isSeen
                      ? 'bg-slate-800 border-teal-400/50 text-teal-200'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400'
                  }`}
                >
                  {info.label}
                </button>
              );
            })}
          </div>

          <div className="font-mono text-base sm:text-xl flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelect('indentation')}
              className={`px-3 py-1.5 rounded-lg border text-xs sm:text-sm transition-all cursor-pointer ${
                selectedKey === 'indentation'
                  ? 'bg-[#14B8A6] border-teal-200 text-slate-950 font-bold'
                  : exploredTokens.includes('indentation')
                  ? 'bg-slate-800 border-teal-400/50 text-teal-300'
                  : 'bg-slate-900 border-dashed border-slate-600 text-slate-400 hover:border-teal-400'
              }`}
            >
              •••• (4 espaces)
            </button>
            <span className="text-cyan-200 px-2 py-1 rounded bg-slate-900/90 border border-slate-800">
              instruction
            </span>
          </div>

          {/* Panneau d'explication animé du token sélectionné */}
          <div className="rounded-xl bg-[#070E1C] border border-slate-700/80 p-5 space-y-3 text-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-bold text-cyan-300">
                  {activeToken.label}
                </span>
                <span className="text-xs text-slate-400">· {activeToken.role}</span>
              </div>
              <Sparkles className="w-4 h-4 text-teal-400" />
            </div>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              {activeToken.simpleExplanation}
            </p>
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-[#0F172A] border border-slate-800">
                <p className="text-[11px] uppercase tracking-wide text-slate-400 mb-1">
                  Exemple concret
                </p>
                <pre className="font-mono text-xs text-teal-300 whitespace-pre-wrap">
                  {activeToken.example}
                </pre>
              </div>
              <div className="p-3 rounded-lg bg-[#0F172A] border border-slate-800">
                <p className="text-[11px] uppercase tracking-wide text-slate-400 mb-1">
                  Ce que fait Python
                </p>
                <div className="space-y-1 font-mono text-xs text-cyan-200">
                  {activeToken.visualDemo.map((line) => (
                    <div key={line}>→ {line}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Focus spécial sur l'indentation en Python */}
      <div className="surface-card p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5">
          <h3 className="font-display text-xl font-bold text-[#172033] dark:text-white">
            Pourquoi l’indentation est-elle si importante en Python ?
          </h3>
          <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            En Python, le décalage de 4 espaces vers la droite indique exactement quelles lignes
            appartiennent à la boucle. Regardez la différence ci-dessous :
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/20 p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-4 h-4" />
              <span>Code correctement indenté (Valide)</span>
            </div>
            <pre className="code-panel p-4 font-mono text-xs sm:text-sm text-emerald-200 leading-6">
{`for i in range(1, 4):
    print(i)  # 4 espaces → répété 3 fois`}
            </pre>
            <p className="text-xs text-emerald-900 dark:text-emerald-200">
              Sortie : <strong>1, 2, 3</strong> — Python sait que print(i) est dans la boucle.
            </p>
          </div>

          <div className="rounded-xl border border-rose-200 dark:border-rose-500/35 bg-rose-50/70 dark:bg-rose-950/20 p-5 space-y-3">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-semibold text-sm">
              <XCircle className="w-4 h-4" />
              <span>Code non indenté (Erreur bloquante)</span>
            </div>
            <pre className="code-panel p-4 font-mono text-xs sm:text-sm text-rose-200 leading-6">
{`for i in range(1, 4):
print(i)      # 0 espace → IndentationError !`}
            </pre>
            <p className="text-xs text-rose-900 dark:text-rose-200">
              Python refuse de démarrer car il attend un bloc décalé après les deux-points « : ».
            </p>
          </div>
        </div>

        {/* Mini-expérience : dedans ou dehors de la boucle */}
        <div className="surface-elevated p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[#172033] dark:text-slate-100">
              Test interactif : que change l’indentation de la ligne <code className="font-mono text-[#2563EB] dark:text-blue-300">print("Fin")</code> ?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIncludeFinalPrintInLoop(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  !includeFinalPrintInLoop ? 'bg-[#2563EB] text-white' : 'btn-secondary'
                }`}
              >
                En dehors (0 espace)
              </button>
              <button
                type="button"
                onClick={() => setIncludeFinalPrintInLoop(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  includeFinalPrintInLoop ? 'bg-[#2563EB] text-white' : 'btn-secondary'
                }`}
              >
                Dans la boucle (4 espaces)
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <pre className="code-panel p-4 font-mono text-xs sm:text-sm text-slate-200 leading-6">
{`for i in range(1, 4):
    print(i)
${includeFinalPrintInLoop ? '    print("Fin")  # Répété !' : 'print("Fin")      # Exécuté 1 fois après'}`}
            </pre>
            <div className="code-panel p-4 font-mono text-xs sm:text-sm text-teal-300 leading-6">
              {includeFinalPrintInLoop ? (
                <>
                  <div>1</div>
                  <div>Fin</div>
                  <div>2</div>
                  <div>Fin</div>
                  <div>3</div>
                  <div>Fin</div>
                </>
              ) : (
                <>
                  <div>1</div>
                  <div>2</div>
                  <div>3</div>
                  <div className="text-cyan-300">Fin</div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
