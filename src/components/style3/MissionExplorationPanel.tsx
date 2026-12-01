import { useState } from 'react';
import { ArrowRight, Compass, FileText, Terminal, CheckCircle2 } from 'lucide-react';
import { MISSION_EXAMPLES } from './style3Data';

interface MissionExplorationPanelProps {
  planText: string;
  hypothesisText: string;
  onPlanChange: (val: string) => void;
  onHypothesisChange: (val: string) => void;
  onGoToEditor: () => void;
}

export function MissionExplorationPanel({
  planText,
  hypothesisText,
  onPlanChange,
  onHypothesisChange,
  onGoToEditor,
}: MissionExplorationPanelProps) {
  const [selectedExN, setSelectedExN] = useState<number>(5);

  const activeEx =
    MISSION_EXAMPLES.find((ex) => ex.n === selectedExN) || MISSION_EXAMPLES[3];

  return (
    <div className="space-y-6">
      {/* Scénario immersif + Énoncé principal */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Mission développeur · Contexte réel
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
              Automatiser le calcul des résultats d’une école
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
              Une école souhaite automatiser le calcul de certains indicateurs sur les résultats de
              ses étudiants. Elle a besoin d’un programme Python capable de parcourir plusieurs
              valeurs successives et d’accumuler leur somme.
            </p>

            <div className="surface-soft-blue p-5 space-y-2">
              <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-300">
                Ta mission principale
              </p>
              <p className="text-base sm:text-lg font-semibold text-[#172033] dark:text-white">
                « Crée un programme Python qui calcule la somme des carrés des nombres de 1 jusqu’à N. »
              </p>
              <ul className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 space-y-1 pt-1">
                <li>• Entrée : un entier positif <code className="font-mono font-semibold">N</code> (ex. <code className="font-mono">N = 5</code>)</li>
                <li>• Contrainte : utilise une démarche itérative (ex. boucle <code className="font-mono">for</code>) et gère les cas limites (<code className="font-mono">N ≤ 0</code>)</li>
                <li>• Sortie attendue pour N = 5 : <code className="font-mono font-semibold text-[#0D9488] dark:text-teal-300">La somme des carrés de 1 à 5 est : 55</code></li>
              </ul>
            </div>
          </div>

          {/* Explorateur visuel interactif des cas d'entrée/sortie */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0B1528] border border-slate-800 p-5 space-y-4 text-slate-100">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-cyan-300">Exemples à observer</span>
              <span className="text-xs text-slate-400">Cliquez sur une valeur de N</span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {MISSION_EXAMPLES.map((ex) => {
                const active = ex.n === selectedExN;
                return (
                  <button
                    key={ex.n}
                    type="button"
                    onClick={() => setSelectedExN(ex.n)}
                    className={`py-2 rounded-xl font-mono text-xs sm:text-sm font-semibold border cursor-pointer transition-colors tabular-nums ${
                      active
                        ? 'bg-[#14B8A6] border-teal-200 text-slate-950'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400'
                    }`}
                  >
                    N = {ex.n}
                  </button>
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2.5">
              <p className="text-xs text-slate-400">Calcul détaillé pour N = {activeEx.n}</p>
              <p className="font-mono text-sm sm:text-base text-teal-300 tabular-nums">
                {activeEx.formula} = <strong className="text-cyan-300">{activeEx.total}</strong>
              </p>
              <div className="pt-2 border-t border-slate-800 font-mono text-xs text-emerald-300">
                La somme des carrés de 1 à {activeEx.n} est : {activeEx.total}
              </div>
            </div>

            {/* Blocs visuels 1²..N² */}
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: activeEx.n }, (_, idx) => {
                const v = idx + 1;
                return (
                  <div
                    key={v}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0F1E36] border border-slate-700 font-mono text-xs text-slate-200 tabular-nums"
                  >
                    {v}² = <span className="text-cyan-300 font-bold">{v * v}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Phase 1 & Phase 2 : Plan de résolution & Hypothèses libres */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="surface-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
              <h3 className="font-display text-lg font-bold text-[#172033] dark:text-white">
                Phase 1 · Mon plan de résolution
              </h3>
            </div>
            {planText.trim().length > 0 && (
              <span className="text-xs font-mono text-[#0D9488] dark:text-teal-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Enregistré
              </span>
            )}
          </div>

          <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            Avant de coder (ou en parallèle), notez librement les données disponibles, le résultat
            à produire et les grandes étapes que vous imaginez.
          </p>

          <textarea
            rows={5}
            value={planText}
            onChange={(e) => onPlanChange(e.target.value)}
            placeholder="Ex. : Donnée d'entrée = N. Je dois partir de 1, aller jusqu'à N, calculer chaque carré et tout additionner dans un total..."
            aria-label="Mon plan de résolution"
            className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-sm text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
          />
        </section>

        <section className="surface-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#0D9488] dark:text-teal-400" />
              <h3 className="font-display text-lg font-bold text-[#172033] dark:text-white">
                Phase 2 · Formulation d’hypothèses
              </h3>
            </div>
            {hypothesisText.trim().length > 0 && (
              <span className="text-xs font-mono text-[#0D9488] dark:text-teal-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Enregistré
              </span>
            )}
          </div>

          <ul className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 space-y-1">
            <li>• Comment parcourir les nombres de 1 à N ?</li>
            <li>• Comment calculer le carré d’un nombre en Python ?</li>
            <li>• Comment conserver et cumuler le résultat des tours précédents ?</li>
          </ul>

          <textarea
            rows={4}
            value={hypothesisText}
            onChange={(e) => onHypothesisChange(e.target.value)}
            placeholder="Notez ici vos pistes et hypothèses avant ou pendant vos tests..."
            aria-label="Mes hypothèses algorithmiques"
            className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-sm text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
          />
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 surface-soft-teal p-5">
        <p className="text-sm text-[#172033] dark:text-slate-200">
          Vous êtes libre : vous pouvez commencer à coder dès maintenant, tester des idées ou
          revenir modifier votre plan à tout moment.
        </p>
        <button
          type="button"
          onClick={onGoToEditor}
          className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Terminal className="w-4 h-4" />
          <span>Ouvrir le Laboratoire de Code</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
