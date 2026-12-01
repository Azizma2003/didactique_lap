import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GitBranch,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { MIND_MAP_BRANCHES } from './style1Data';

interface Step11SynthesisProps {
  score: number;
  onJumpToStep: (step: number) => void;
  onNextStyle: () => void;
}

const NODE_POSITIONS: Array<{ id: string; x: number; y: number }> = [
  { id: 'definition', x: 120, y: 65 },
  { id: 'syntaxe', x: 380, y: 65 },
  { id: 'range', x: 425, y: 185 },
  { id: 'indentation', x: 380, y: 305 },
  { id: 'usages', x: 120, y: 305 },
  { id: 'pieges', x: 75, y: 185 },
];

export function Step11SynthesisAndMindMap({
  score,
  onJumpToStep,
  onNextStyle,
}: Step11SynthesisProps) {
  const [activeBranchId, setActiveBranchId] = useState<string>('definition');

  const activeBranch =
    MIND_MAP_BRANCHES.find((b) => b.id === activeBranchId) || MIND_MAP_BRANCHES[0];

  return (
    <div className="space-y-8">
      {/* Carte mentale interactive */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Synthèse visuelle · Carte mentale interactive
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
              Toute la boucle <code className="font-mono text-[#2563EB] dark:text-blue-400">for</code> en un coup d’œil
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300">
              Cliquez sur n’importe quelle branche autour du noyau central pour réviser ses points
              clés et son exemple Python.
            </p>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs sm:text-sm font-semibold text-[#0D9488] dark:text-teal-300 tabular-nums">
            <CheckCircle2 className="w-4 h-4" />
            <span>Style 1 validé · {score}%</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-center rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100">
          {/* SVG Mind Map */}
          <div className="lg:col-span-7">
            <svg
              viewBox="0 0 500 370"
              className="w-full h-auto rounded-xl bg-[#070E1C] border border-slate-800"
              role="img"
              aria-label="Carte mentale interactive de la boucle for en Python"
            >
              {/* Liens radiaux */}
              {NODE_POSITIONS.map((pos) => {
                const active = pos.id === activeBranchId;
                return (
                  <line
                    key={`line-${pos.id}`}
                    x1="250"
                    y1="185"
                    x2={pos.x}
                    y2={pos.y}
                    stroke={active ? '#22D3EE' : '#334155'}
                    strokeWidth={active ? '3' : '1.8'}
                    strokeDasharray={active ? undefined : '5 4'}
                  />
                );
              })}

              {/* Nœud central */}
              <g transform="translate(250, 185)">
                <rect
                  x="-76"
                  y="-34"
                  width="152"
                  height="68"
                  rx="16"
                  fill="#1D4ED8"
                  stroke="#60A5FA"
                  strokeWidth="2.5"
                />
                <text
                  x="0"
                  y="-4"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, Inter, sans-serif"
                >
                  Boucle FOR
                </text>
                <text
                  x="0"
                  y="16"
                  textAnchor="middle"
                  fill="#BAE6FD"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  en Python
                </text>
              </g>

              {/* 6 branches cliquables */}
              {NODE_POSITIONS.map((pos) => {
                const branch = MIND_MAP_BRANCHES.find((b) => b.id === pos.id)!;
                const active = pos.id === activeBranchId;
                return (
                  <g
                    key={pos.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setActiveBranchId(pos.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveBranchId(pos.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Branche ${branch.label} : ${branch.subtitle}`}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      x="-64"
                      y="-24"
                      width="128"
                      height="48"
                      rx="12"
                      fill={active ? '#14B8A6' : '#0F1E36'}
                      stroke={active ? '#99F6E4' : '#334155'}
                      strokeWidth={active ? '2.5' : '1.6'}
                    />
                    <text
                      x="0"
                      y="5"
                      textAnchor="middle"
                      fill={active ? '#071220' : '#E2E8F0'}
                      fontSize="13"
                      fontWeight={active ? '700' : '600'}
                      fontFamily="Inter, sans-serif"
                    >
                      {branch.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Panneau détail de la branche sélectionnée */}
          <div className="lg:col-span-5 rounded-xl bg-[#070E1C] border border-slate-700/80 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-teal-300">
                <GitBranch className="w-4 h-4" />
                <span className="font-display text-lg font-bold text-white">
                  {activeBranch.label}
                </span>
              </div>
              <span className="text-xs font-mono text-cyan-300">{activeBranch.subtitle}</span>
            </div>

            <ul className="space-y-2 text-sm text-slate-200 leading-relaxed">
              {activeBranch.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <span className="text-teal-400 font-bold mt-0.5">•</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            <div className="space-y-1.5 pt-1">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
                Mémo Python
              </p>
              <pre className="rounded-lg bg-[#0F172A] border border-slate-800 p-3.5 font-mono text-xs text-teal-300 overflow-x-auto leading-6">
                {activeBranch.codeExample}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Fiche de synthèse complète (8 rubriques) */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#172033] dark:text-white">
            Fiche de synthèse structurée — Les 8 essentiels
          </h3>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
              1 · Définition simple
            </p>
            <p className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
              La boucle <code className="font-mono font-semibold">for</code> permet de répéter
              automatiquement un bloc d’instructions pour chaque élément d’une séquence connue
              (nombres, liste ou texte).
            </p>
          </div>

          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
              2 · Syntaxe générale
            </p>
            <pre className="code-panel p-3 font-mono text-xs text-cyan-200 leading-5">
{`for variable in sequence:
    instruction_repetee`}
            </pre>
          </div>

          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              3 · Rôle de chaque élément
            </p>
            <ul className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 space-y-1">
              <li><code className="font-mono font-semibold text-[#172033] dark:text-white">for</code> : démarre la boucle</li>
              <li><code className="font-mono font-semibold text-[#172033] dark:text-white">variable</code> : reçoit la valeur du tour actuel</li>
              <li><code className="font-mono font-semibold text-[#172033] dark:text-white">in</code> : relie la variable à la séquence</li>
              <li><code className="font-mono font-semibold text-[#172033] dark:text-white">:</code> et <code className="font-mono font-semibold text-[#172033] dark:text-white">4 espaces</code> : ouvrent et délimitent le bloc</li>
            </ul>
          </div>

          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              4 · Mécanisme d’itération
            </p>
            <p className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
              À chaque tour (itération), Python prend l’élément suivant, le copie dans la variable,
              exécute toutes les lignes indentées, puis recommence jusqu’à épuisement de la séquence.
            </p>
          </div>

          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
              5 · Rôle de range()
            </p>
            <ul className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 space-y-1 font-mono">
              <li>range(5) → 0, 1, 2, 3, 4</li>
              <li>range(1, 6) → 1, 2, 3, 4, 5 (6 exclu)</li>
              <li>range(0, 10, 2) → 0, 2, 4, 6, 8 (pas de 2)</li>
            </ul>
          </div>

          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
              6 · Règles d’indentation
            </p>
            <p className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
              Décalez de <strong>4 espaces</strong> toutes les instructions à répéter. Ce qui revient
              à 0 espace s’exécute une seule fois après la fin de la boucle.
            </p>
          </div>

          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400">
              7 · Erreurs à éviter
            </p>
            <ul className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 space-y-1">
              <li>• Oublier les deux-points « : » en fin de ligne</li>
              <li>• Oublier l’indentation sous le for</li>
              <li>• Croire que la borne de fin de range() est incluse</li>
              <li>• Écrire print("i") au lieu de print(i)</li>
            </ul>
          </div>

          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              8 · Exemple complet annoté
            </p>
            <pre className="code-panel p-3 font-mono text-xs text-emerald-200 leading-5">
{`for i in range(1, 6):  # i prend 1..5
    print("Tour", i)   # Répété 5 fois
print("Terminé !")     # Exécuté 1 fois`}
            </pre>
          </div>
        </div>
      </section>

      {/* Message d'encouragement et transition vers Style 2 */}
      <section className="surface-soft-teal p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-3">
          <Sparkles className="w-6 h-6 text-[#0D9488] dark:text-teal-400 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h3 className="font-display text-xl font-bold text-[#172033] dark:text-white">
              Bravo ! Vous avez complété l’expérience par Démonstration magistrale
            </h3>
            <p className="text-sm sm:text-base text-[#172033] dark:text-slate-200 leading-relaxed">
              Vous venez de comprendre la boucle <code className="font-mono font-semibold">for</code>{' '}
              depuis zéro : pourquoi elle existe, comment la lire, comment fonctionne{' '}
              <code className="font-mono font-semibold">range()</code> et comment éviter les erreurs
              classiques. Vous êtes maintenant prêt à comparer cette approche avec le{' '}
              <strong>Style 2 (Questionnement guidé)</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#64748B] dark:text-slate-400 flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" />
              Revoir :
            </span>
            {[
              { step: 4, label: 'Syntaxe' },
              { step: 5, label: 'range()' },
              { step: 6, label: 'Simulateur' },
              { step: 8, label: 'Erreurs' },
            ].map((item) => (
              <button
                key={item.step}
                type="button"
                onClick={() => onJumpToStep(item.step)}
                className="btn-secondary px-3 py-1.5 rounded-lg text-xs whitespace-nowrap cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onNextStyle}
            className="btn-primary px-6 py-3 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Passer au Style 2 — Questionnement guidé</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
