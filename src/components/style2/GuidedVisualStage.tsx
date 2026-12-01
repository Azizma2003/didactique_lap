import { useEffect, useMemo, useState } from 'react';
import {
  Mail,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
} from 'lucide-react';
import type { SocraticStepDefinition } from './style2SocraticData';

interface GuidedVisualStageProps {
  step: SocraticStepDefinition;
  isSolved: boolean;
  // Phase 4 click token
  clickedToken: string;
  onTokenClick: (token: string) => void;
  // Phase 5 number line selection
  selectedNumbers: number[];
  onToggleNumber: (n: number) => void;
  // Phase 6 predictions for comparison
  predictionValues: {
    first_i: string;
    exec_count: string;
    last_printed: string;
    stop_reason: string;
  };
}

interface SimFrame {
  iteration: number;
  line: 'header' | 'body';
  iVal: number;
  outputs: number[];
  remaining: number;
}

const PHASE6_FRAMES: SimFrame[] = (() => {
  const frames: SimFrame[] = [];
  const vals = [1, 2, 3, 4, 5];
  const outputs: number[] = [];
  vals.forEach((v, idx) => {
    const iter = idx + 1;
    frames.push({
      iteration: iter,
      line: 'header',
      iVal: v,
      outputs: [...outputs],
      remaining: vals.length - iter + 1,
    });
    outputs.push(v);
    frames.push({
      iteration: iter,
      line: 'body',
      iVal: v,
      outputs: [...outputs],
      remaining: vals.length - iter,
    });
  });
  return frames;
})();

export function GuidedVisualStage({
  step,
  isSolved,
  clickedToken,
  onTokenClick,
  selectedNumbers,
  onToggleNumber,
  predictionValues,
}: GuidedVisualStageProps) {
  // Phase 1 & 2 animation state
  const [dispatchIdx, setDispatchIdx] = useState<number>(0);
  const [dispatchPlaying, setDispatchPlaying] = useState<boolean>(true);
  const [phase2Mode, setPhase2Mode] = useState<'manual' | 'auto'>('manual');

  useEffect(() => {
    if (step.phase !== 1 && step.phase !== 2) return;
    if (!dispatchPlaying) return;
    const timer = window.setInterval(() => {
      setDispatchIdx((prev) => (prev >= 5 ? 1 : prev + 1));
    }, 850);
    return () => window.clearInterval(timer);
  }, [step.phase, dispatchPlaying]);

  // Phase 4 indentation toggle
  const [indentDemoOn, setIndentDemoOn] = useState<boolean>(true);

  // Phase 5 free range explorer sliders
  const [expStart, setExpStart] = useState<number>(
    step.numberLineConfig?.explorerDefaults.start ?? 0
  );
  const [expStop, setExpStop] = useState<number>(
    step.numberLineConfig?.explorerDefaults.stop ?? 10
  );
  const [expStep, setExpStep] = useState<number>(
    step.numberLineConfig?.explorerDefaults.step ?? 2
  );

  useEffect(() => {
    if (step.numberLineConfig) {
      setExpStart(step.numberLineConfig.explorerDefaults.start);
      setExpStop(step.numberLineConfig.explorerDefaults.stop);
      setExpStep(step.numberLineConfig.explorerDefaults.step);
    }
  }, [step.id, step.numberLineConfig]);

  const explorerGenerated = useMemo(() => {
    const out: number[] = [];
    const safeStep = expStep === 0 ? 1 : expStep;
    if (safeStep > 0) {
      for (let v = expStart; v < expStop && out.length < 15; v += safeStep) {
        out.push(v);
      }
    } else {
      for (let v = expStart; v > expStop && out.length < 15; v += safeStep) {
        out.push(v);
      }
    }
    return out;
  }, [expStart, expStop, expStep]);

  // Phase 6 simulator state
  const [simIndex, setSimIndex] = useState<number>(0);
  const [simPlaying, setSimPlaying] = useState<boolean>(false);

  useEffect(() => {
    if (!simPlaying) return;
    if (simIndex >= PHASE6_FRAMES.length) {
      setSimPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSimIndex((prev) => {
        if (prev >= PHASE6_FRAMES.length) {
          setSimPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [simPlaying, simIndex]);

  // Phase 7Pb4 / 7Pb5 mini cursor animation
  const [itemCursor, setItemCursor] = useState<number>(0);
  useEffect(() => {
    if (step.id !== 'p7_pb4_list' && step.id !== 'p7_pb5_string' && step.id !== 'p7_pb3_sum') {
      return;
    }
    const maxLen = step.id === 'p7_pb4_list' ? 3 : step.id === 'p7_pb5_string' ? 6 : 5;
    const timer = window.setInterval(() => {
      setItemCursor((prev) => (prev + 1) % maxLen);
    }, 1050);
    return () => window.clearInterval(timer);
  }, [step.id]);

  // RENDER PHASE 1 : 5 étudiants + répétition manuelle
  if (step.phase === 1) {
    return (
      <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-cyan-300">Scène interactive · Envoi de messages</p>
            <h3 className="font-display text-lg font-semibold text-white">
              {step.id === 'p1_observe'
                ? '5 instructions écrites une par une'
                : 'Objectif : passer de 5 (ou 500) lignes à 1 règle'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setDispatchPlaying((p) => !p)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-cyan-200 flex items-center gap-1.5 cursor-pointer"
          >
            {dispatchPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{dispatchPlaying ? 'Pause' : 'Animer'}</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 items-center">
          <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 font-mono text-xs sm:text-sm space-y-1.5">
            {[1, 2, 3, 4, 5].map((num) => {
              const active = dispatchIdx === num;
              return (
                <div
                  key={num}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                    active ? 'bg-teal-500/20 text-white' : 'text-slate-400'
                  }`}
                >
                  <span className="text-cyan-300">Envoyer</span>(
                  <span className="text-emerald-300">"Bienvenue"</span>,{' '}
                  <span className="text-amber-300">Etudiant_{num}</span>)
                </div>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((num) => {
              const sent = dispatchIdx >= num;
              const active = dispatchIdx === num;
              return (
                <div
                  key={num}
                  className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
                    active
                      ? 'bg-[#14B8A6]/20 border-teal-400 text-white'
                      : sent
                      ? 'bg-slate-900/90 border-emerald-500/35 text-emerald-200'
                      : 'bg-slate-900/40 border-slate-800 text-slate-500'
                  }`}
                >
                  <span className="font-medium flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    Étudiant {num}
                  </span>
                  <span className="font-mono">
                    {active ? 'Envoi en cours...' : sent ? 'Reçu ✓' : 'En attente'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // RENDER PHASE 2 : Manuel vs Automatisé
  if (step.phase === 2) {
    return (
      <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-cyan-300">Comparateur visuel</p>
            <h3 className="font-display text-lg font-semibold text-white">
              Répétition manuelle vs Répétition automatisée
            </h3>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#070E1C] border border-slate-800">
            <button
              type="button"
              onClick={() => setPhase2Mode('manual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                phase2Mode === 'manual' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Manuelle (5 lignes)
            </button>
            <button
              type="button"
              onClick={() => setPhase2Mode('auto')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                phase2Mode === 'auto' ? 'bg-[#14B8A6] text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Automatisée (1 modèle)
            </button>
          </div>
        </div>

        {phase2Mode === 'manual' ? (
          <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 space-y-2 font-mono text-xs sm:text-sm">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className={`px-3 py-1.5 rounded-lg ${
                  dispatchIdx === n ? 'bg-amber-500/20 text-amber-200' : 'text-slate-400'
                }`}
              >
                Ligne {n} : afficher("Bonjour")
              </div>
            ))}
            <p className="text-xs text-slate-400 pt-2 font-sans">
              L’humain doit réécrire l’instruction autant de fois qu’il y a de tours.
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-[#070E1C] border border-teal-500/40 p-4 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-teal-300">Modèle unique : Répéter 5 fois</span>
              <span className="text-cyan-300 tabular-nums">Compteur : tour {dispatchIdx || 1} / 5</span>
            </div>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className={`flex-1 py-2 rounded-lg text-center font-mono text-xs tabular-nums border transition-colors ${
                    dispatchIdx === n
                      ? 'bg-[#14B8A6] border-teal-200 text-slate-950 font-bold'
                      : dispatchIdx > n
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  Tour {n}
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Une seule instruction est écrite, et c’est l’ordinateur qui compte les tours jusqu’à 5.
            </p>
          </div>
        )}
      </div>
    );
  }

  // RENDER PHASE 3 : Blueprint boucle for
  if (step.phase === 3) {
    const showKeyword = step.id === 'p3_keyword' && isSolved;
    return (
      <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100 space-y-4">
        <p className="text-xs font-mono text-cyan-300">Architecture en construction</p>
        <h3 className="font-display text-lg font-semibold text-white">
          Assembler l’idée de répétition automatique
        </h3>
        <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 space-y-3 font-mono text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg border ${
                showKeyword
                  ? 'bg-teal-500/20 border-teal-400 text-teal-200 font-bold'
                  : 'bg-slate-900 border-dashed border-cyan-500/50 text-cyan-300'
              }`}
            >
              {showKeyword ? 'for' : '[mot-clé ?]'}
            </span>
            <span className="text-slate-300">tour</span>
            <span className="text-slate-400">in</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-200">
              5 répétitions
            </span>
            <span className="text-slate-400">:</span>
          </div>
          <div className="pl-6">
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-emerald-300">
              print("Bonjour")
            </span>
          </div>
        </div>
        {showKeyword && (
          <div className="p-3.5 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-xs sm:text-sm text-emerald-100">
            Conclusion logique : en Python, <code className="font-mono font-bold">for</code>{' '}
            permet de répéter automatiquement un bloc pour chaque élément d’une suite.
          </div>
        )}
      </div>
    );
  }

  // RENDER PHASE 4 : Cliquer sur le code & tester l'indentation
  if (step.phase === 4) {
    const tokens = [
      { id: 'for', label: 'for', cls: 'text-blue-300' },
      { id: 'i', label: 'i', cls: 'text-amber-300 font-bold' },
      { id: 'in', label: 'in', cls: 'text-blue-300' },
      { id: 'range', label: 'range(5)', cls: 'text-teal-300' },
      { id: 'colon', label: ':', cls: 'text-cyan-300 font-bold' },
    ];
    return (
      <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono text-cyan-300">
              {step.interactionType === 'code_click'
                ? 'Code interactif · Cliquez sur un élément'
                : 'Simulateur d’indentation'}
            </p>
            <h3 className="font-display text-lg font-semibold text-white">
              Observer la structure de la boucle for
            </h3>
          </div>
        </div>

        {step.interactionType === 'code_click' ? (
          <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-5 font-mono text-base sm:text-lg space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {tokens.map((tok) => {
                const selected = clickedToken === tok.id;
                return (
                  <button
                    key={tok.id}
                    type="button"
                    onClick={() => onTokenClick(tok.id)}
                    className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${tok.cls} ${
                      selected
                        ? 'bg-cyan-500/25 border-cyan-300 ring-2 ring-cyan-400/40 scale-105'
                        : 'bg-slate-900/70 border-slate-700 hover:border-cyan-400'
                    }`}
                  >
                    {tok.label}
                  </button>
                );
              })}
            </div>
            <div className="pl-8 text-emerald-300">
              <button
                type="button"
                onClick={() => onTokenClick('print')}
                className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                  clickedToken === 'print'
                    ? 'bg-cyan-500/25 border-cyan-300 ring-2 ring-cyan-400/40'
                    : 'bg-slate-900/70 border-slate-700 hover:border-cyan-400'
                }`}
              >
                print("Bonjour")
              </button>
            </div>
            <p className="text-xs font-sans text-slate-400 pt-1">
              Élément sélectionné :{' '}
              <span className="font-mono text-cyan-300 font-semibold">
                {clickedToken || 'aucun pour le moment'}
              </span>
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIndentDemoOn(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                  indentDemoOn
                    ? 'bg-[#14B8A6] border-teal-200 text-slate-950 font-semibold'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                Avec décalage (4 espaces)
              </button>
              <button
                type="button"
                onClick={() => setIndentDemoOn(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                  !indentDemoOn
                    ? 'bg-rose-500 border-rose-300 text-white font-semibold'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                Sans décalage (aligné à gauche)
              </button>
            </div>

            <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 font-mono text-sm space-y-1">
              <div className="text-blue-300">
                for <span className="text-amber-300">i</span> in{' '}
                <span className="text-teal-300">range(5)</span>:
              </div>
              <div className={indentDemoOn ? 'pl-8 text-emerald-300' : 'text-rose-300'}>
                {indentDemoOn ? '····print("Bonjour")' : 'print("Bonjour")'}
              </div>
            </div>

            <div
              className={`rounded-xl p-3.5 border text-xs font-mono ${
                indentDemoOn
                  ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
              }`}
            >
              {indentDemoOn
                ? 'Sortie Python : Bonjour (× 5 tours) — bloc reconnu dans la boucle !'
                : 'IndentationError: expected an indented block after "for" statement'}
            </div>
          </div>
        )}
      </div>
    );
  }

  // RENDER PHASE 5 : Ligne numérique interactive + Explorateur libre range(start, stop, step)
  if (step.phase === 5 && step.numberLineConfig) {
    const cfg = step.numberLineConfig;
    const nums = Array.from({ length: cfg.max - cfg.min + 1 }, (_, i) => cfg.min + i);

    return (
      <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono text-cyan-300">Ligne numérique interactive</p>
            <h3 className="font-display text-lg font-semibold text-white">
              Sélectionne les valeurs générées par{' '}
              <code className="font-mono text-teal-300">{cfg.expression}</code>
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {selectedNumbers.length} valeur(s) cochée(s)
          </span>
        </div>

        {/* Ligne numérique cliquable pour répondre */}
        <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {nums.map((n) => {
              const active = selectedNumbers.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onToggleNumber(n)}
                  className={`w-11 h-11 rounded-xl font-mono text-sm font-bold border transition-all tabular-nums cursor-pointer ${
                    active
                      ? 'bg-[#14B8A6] border-teal-200 text-slate-950 scale-105'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <p className="text-xs font-mono text-cyan-200 tabular-nums">
            Votre sélection : [
            {[...selectedNumbers].sort((a, b) => a - b).join(', ') || '...'}]
          </p>
        </div>

        {/* Bac à sable libre débloqué après réflexion (ou sur la 3e étape) */}
        {(isSolved || step.id === 'p5_range_step') && (
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono text-teal-300 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Explorateur libre range({expStart}, {expStop}, {expStep})
              </span>
              <span className="text-slate-400">
                {isSolved ? 'Débloqué : expérimente librement !' : 'Observe l’effet du pas'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs font-mono">
              <label className="space-y-1">
                <span className="text-slate-400 block tabular-nums">start : {expStart}</span>
                <input
                  type="range"
                  min={0}
                  max={5}
                  value={expStart}
                  onChange={(e) => setExpStart(Number(e.target.value))}
                  className="w-full accent-teal-400"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block tabular-nums">stop : {expStop}</span>
                <input
                  type="range"
                  min={2}
                  max={12}
                  value={expStop}
                  onChange={(e) => setExpStop(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block tabular-nums">step : {expStep}</span>
                <input
                  type="range"
                  min={1}
                  max={4}
                  value={expStep}
                  onChange={(e) => setExpStep(Number(e.target.value))}
                  className="w-full accent-blue-400"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5 font-mono text-xs tabular-nums">
              {Array.from({ length: 13 }, (_, v) => {
                const inSeq = explorerGenerated.includes(v);
                const isStop = v === expStop;
                return (
                  <span
                    key={v}
                    className={`px-2 py-1 rounded-md border ${
                      inSeq
                        ? 'bg-teal-500/20 border-teal-400 text-teal-200 font-semibold'
                        : isStop
                        ? 'bg-rose-950/50 border-rose-500/50 text-rose-300 line-through'
                        : 'bg-slate-950 border-slate-800 text-slate-600'
                    }`}
                  >
                    {v}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // RENDER PHASE 6 : Prédiction -> Simulation pas à pas complète
  if (step.phase === 6) {
    const frame = simIndex > 0 ? PHASE6_FRAMES[simIndex - 1] : null;
    return (
      <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-mono text-cyan-300">Simulation de boucle pas à pas</p>
            <h3 className="font-display text-lg font-semibold text-white">
              Observer l’exécution de <code className="font-mono text-teal-300">range(1, 6)</code>
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {isSolved ? 'Simulation débloquée ✓' : 'Prédisez d’abord à droite'}
          </span>
        </div>

        {/* Code avec ligne active */}
        <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 font-mono text-sm space-y-1.5">
          <div
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              frame?.line === 'header' ? 'bg-cyan-500/20 text-white font-semibold' : 'text-blue-300'
            }`}
          >
            1 · for i in range(1, 6):
          </div>
          <div
            className={`px-3 py-1.5 pl-8 rounded-lg transition-colors ${
              frame?.line === 'body' ? 'bg-teal-500/25 text-emerald-200 font-semibold' : 'text-slate-300'
            }`}
          >
            2 ·     print(i)
          </div>
        </div>

        {!isSolved ? (
          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 text-xs sm:text-sm text-slate-300 leading-relaxed">
            Dans le questionnement guidé, tu formules d’abord tes propres prédictions avant
            d’observer la machine exécuter le code. Valide tes prédictions ci-contre pour activer
            le lecteur étape par étape !
          </div>
        ) : (
          <div className="space-y-4">
            {/* Contrôles complets */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={simIndex <= 0}
                onClick={() => {
                  setSimPlaying(false);
                  setSimIndex((s) => Math.max(0, s - 1));
                }}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
                <span>Étape précédente</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (simIndex >= PHASE6_FRAMES.length) setSimIndex(0);
                  setSimPlaying((p) => !p);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#14B8A6] hover:bg-teal-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {simPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{simPlaying ? 'Pause' : 'Lecture automatique'}</span>
              </button>

              <button
                type="button"
                disabled={simIndex >= PHASE6_FRAMES.length}
                onClick={() => {
                  setSimPlaying(false);
                  setSimIndex((s) => Math.min(PHASE6_FRAMES.length, s + 1));
                }}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <span>Étape suivante</span>
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSimPlaying(false);
                  setSimIndex(0);
                }}
                className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            </div>

            {/* État temps réel */}
            <div className="grid grid-cols-3 gap-2.5 text-xs font-mono tabular-nums">
              <div className="p-3 rounded-xl bg-[#070E1C] border border-slate-800">
                <span className="text-slate-400 block">Itération</span>
                <span className="text-base font-bold text-white">
                  {frame ? `${frame.iteration} / 5` : 'Prêt'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#070E1C] border border-slate-800">
                <span className="text-slate-400 block">Valeur de i</span>
                <span className="text-base font-bold text-cyan-300">
                  {frame ? frame.iVal : '—'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#070E1C] border border-slate-800">
                <span className="text-slate-400 block">Restantes</span>
                <span className="text-base font-bold text-teal-300">
                  {frame ? frame.remaining : 5}
                </span>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#070E1C] border border-slate-800 space-y-1 font-mono">
                <span className="text-slate-400 block">Console (sortie affichée)</span>
                <div className="text-emerald-300 text-sm tabular-nums">
                  {frame && frame.outputs.length > 0 ? frame.outputs.join(' · ') : 'En attente...'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-500/35 space-y-1">
                <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Comparaison Prédiction vs Réalité
                </span>
                <p className="text-slate-200 tabular-nums">
                  Prévu : 1er = {predictionValues.first_i || '1'}, tours ={' '}
                  {predictionValues.exec_count || '5'}, dernier ={' '}
                  {predictionValues.last_printed || '5'} → Réel : 1, 5 tours, 5 ✓
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // RENDER PHASE 7 : 5 Situations visuelles progressives
  if (step.phase === 7) {
    return (
      <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100 space-y-4">
        <p className="text-xs font-mono text-cyan-300">Situation visuelle · {step.phaseLabel}</p>
        <h3 className="font-display text-lg font-semibold text-white">{step.title}</h3>

        {step.id === 'p7_pb1_welcome' && (
          <div className="space-y-2">
            {[1, 2, 3].map((t) => (
              <div
                key={t}
                className="px-4 py-2.5 rounded-xl bg-[#070E1C] border border-slate-800 font-mono text-xs sm:text-sm flex items-center justify-between"
              >
                <span className="text-emerald-300">Bienvenue</span>
                <span className="text-slate-400 tabular-nums">Affichage #{t}</span>
              </div>
            ))}
          </div>
        )}

        {step.id === 'p7_pb2_1_to_10' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5 font-mono text-xs tabular-nums">
              {Array.from({ length: 11 }, (_, idx) => {
                const n = idx + 1;
                const stopMarker = n === 11;
                return (
                  <span
                    key={n}
                    className={`px-2.5 py-1.5 rounded-lg border ${
                      stopMarker
                        ? 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                        : 'bg-[#070E1C] border-teal-500/40 text-teal-200'
                    }`}
                  >
                    {stopMarker ? '11 (stop)' : n}
                  </span>
                );
              })}
            </div>
            <p className="text-xs text-slate-400">
              Pour que 10 soit affiché, la borne d’arrêt exclue doit être placée juste après 10.
            </p>
          </div>
        )}

        {step.id === 'p7_pb3_sum' && (
          <div className="space-y-3">
            <div className="grid grid-cols-5 gap-2 font-mono text-xs tabular-nums">
              {[
                { i: 1, sum: 1 },
                { i: 2, sum: 3 },
                { i: 3, sum: 6 },
                { i: 4, sum: 10 },
                { i: 5, sum: 15 },
              ].map((row, idx) => (
                <div
                  key={row.i}
                  className={`p-2.5 rounded-xl border text-center transition-colors ${
                    itemCursor === idx
                      ? 'bg-teal-500/25 border-teal-300 text-white'
                      : 'bg-[#070E1C] border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="text-cyan-300">i={row.i}</div>
                  <div className="text-emerald-300 font-bold mt-1">+{row.i}→{row.sum}</div>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              L’accumulateur <code className="font-mono">somme</code> garde en mémoire le total
              entre deux tours.
            </p>
          </div>
        )}

        {step.id === 'p7_pb4_list' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#070E1C] border border-slate-800 font-mono text-xs text-cyan-200">
              etudiants = ["Ali", "Sara", "Youssef"]
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {['Ali', 'Sara', 'Youssef'].map((name, idx) => (
                <div
                  key={name}
                  className={`p-3 rounded-xl border text-center font-mono text-sm transition-colors ${
                    itemCursor === idx
                      ? 'bg-[#14B8A6]/25 border-teal-300 text-white font-bold'
                      : 'bg-[#070E1C] border-slate-800 text-slate-300'
                  }`}
                >
                  {name}
                </div>
              ))}
            </div>
          </div>
        )}

        {step.id === 'p7_pb5_string' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#070E1C] border border-slate-800 font-mono text-xs text-cyan-200">
              mot = "PYTHON"
            </div>
            <div className="grid grid-cols-6 gap-2">
              {['P', 'Y', 'T', 'H', 'O', 'N'].map((ch, idx) => (
                <div
                  key={ch + idx}
                  className={`py-2.5 rounded-xl border text-center font-mono text-base font-bold transition-colors ${
                    itemCursor === idx
                      ? 'bg-[#14B8A6]/25 border-teal-300 text-white'
                      : 'bg-[#070E1C] border-slate-800 text-slate-300'
                  }`}
                >
                  {ch}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // RENDER PHASE 10 : Capteur météo (Défi final)
  return (
    <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-mono text-cyan-300">Cas réel · Station météo</p>
          <h3 className="font-display text-lg font-semibold text-white">
            Relevés attendus toutes les 2 heures (de 2h à 10h inclus)
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2 font-mono text-xs tabular-nums">
        {[2, 4, 6, 8, 10].map((hr) => {
          const missing = hr === 10 && !isSolved;
          return (
            <div
              key={hr}
              className={`p-3 rounded-xl border text-center space-y-1 ${
                missing
                  ? 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                  : 'bg-[#070E1C] border-teal-500/40 text-emerald-200'
              }`}
            >
              <div className="text-sm font-bold">{hr}h</div>
              <div className="text-[11px] flex items-center justify-center gap-1">
                {missing ? (
                  <>
                    <AlertTriangle className="w-3 h-3 text-rose-400" />
                    <span>Manquant</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>OK</span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 font-mono text-xs sm:text-sm space-y-1">
        <p className="text-slate-400"># Script erroné à analyser et corriger :</p>
        <p className="text-amber-300">for h in range(2, 10, 2):</p>
        <p className="pl-6 text-slate-200">print(h)</p>
      </div>
    </div>
  );
}
