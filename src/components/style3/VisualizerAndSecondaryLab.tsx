import { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  FlaskConical,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Terminal,
  BookOpen,
} from 'lucide-react';
import type { Style3LabValidationResult, Style3TraceRow } from '../../types';
import { PythonCodeEditor } from './PythonCodeEditor';
import { SECONDARY_STARTER_CODE } from './style3Data';

interface VisualizerAndSecondaryLabProps {
  primaryValidation: Style3LabValidationResult | null;
  primaryValid: boolean;
  hintsUsedCount: number;
  secondaryCode: string;
  onSecondaryCodeChange: (code: string) => void;
  secondaryTestN: number;
  onSecondaryTestNChange: (n: number) => void;
  secondaryRunning: boolean;
  secondaryValidation: Style3LabValidationResult | null;
  secondaryError: string | null;
  onRunSecondarySingle: () => void;
  onRunSecondaryTests: () => void;
  onOpenResources: () => void;
  onGoToReflection: () => void;
}

function buildDeterministicTrace(n: number): Style3TraceRow[] {
  const rows: Style3TraceRow[] = [];
  let runningSum = 0;
  for (let i = 1; i <= n; i += 1) {
    const sq = i * i;
    runningSum += sq;
    rows.push({ iteration: i, i, square: sq, sum: runningSum });
  }
  return rows;
}

export function VisualizerAndSecondaryLab({
  primaryValidation,
  primaryValid,
  hintsUsedCount,
  secondaryCode,
  onSecondaryCodeChange,
  secondaryTestN,
  onSecondaryTestNChange,
  secondaryRunning,
  secondaryValidation,
  secondaryError,
  onRunSecondarySingle,
  onRunSecondaryTests,
  onOpenResources,
  onGoToReflection,
}: VisualizerAndSecondaryLabProps) {
  const hasLearnerTrace = Boolean(
    primaryValidation?.valid && primaryValidation.trace && primaryValidation.trace.length > 0
  );
  const [visN, setVisN] = useState<number>(5);
  const [useLearnerTrace, setUseLearnerTrace] = useState<boolean>(hasLearnerTrace);

  useEffect(() => {
    if (hasLearnerTrace) {
      setUseLearnerTrace(true);
    }
  }, [hasLearnerTrace]);

  const traceRows: Style3TraceRow[] = useMemo(() => {
    if (useLearnerTrace && hasLearnerTrace && primaryValidation?.trace) {
      return primaryValidation.trace;
    }
    return buildDeterministicTrace(visN);
  }, [useLearnerTrace, hasLearnerTrace, primaryValidation, visN]);

  const [stepIndex, setStepIndex] = useState<number>(traceRows.length > 0 ? 1 : 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    setStepIndex(traceRows.length > 0 ? 1 : 0);
    setIsPlaying(false);
  }, [traceRows]);

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIndex >= traceRows.length) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        if (prev >= traceRows.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 950);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, traceRows.length]);

  const activeRow = stepIndex > 0 ? traceRows[stepIndex - 1] : null;
  const previousSum = stepIndex > 1 ? traceRows[stepIndex - 2]?.sum ?? 0 : 0;
  const maxTotal = traceRows.length > 0 ? traceRows[traceRows.length - 1]?.sum ?? 1 : 1;

  return (
    <div className="space-y-8">
      {/* PHASE 8 : Visualisation dynamique de la somme des carrés */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Phase 8 · Visualisation interactive pas à pas
            </p>
            <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
              Observer l’accumulation des carrés tour par tour
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-300 max-w-2xl">
              Suivez comment la variable de boucle <code className="font-mono font-semibold">i</code>{' '}
              progresse et comment chaque carré <code className="font-mono font-semibold">i²</code>{' '}
              vient s’ajouter à la somme cumulée.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasLearnerTrace && (
              <button
                type="button"
                onClick={() => setUseLearnerTrace((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                  useLearnerTrace
                    ? 'bg-[#0D9488] border-teal-500 text-white'
                    : 'bg-white dark:bg-slate-900 border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-200'
                }`}
              >
                {useLearnerTrace ? 'Trace de votre code ✓' : 'Voir la trace de votre code'}
              </button>
            )}

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#64748B] dark:text-slate-400">N =</span>
              {[3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setUseLearnerTrace(false);
                    setVisN(n);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-mono text-xs border cursor-pointer tabular-nums transition-colors ${
                    !useLearnerTrace && visN === n
                      ? 'bg-[#2563EB] border-blue-600 text-white font-semibold'
                      : 'bg-white dark:bg-slate-900 border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-300 hover:border-[#2563EB]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Contrôles de lecture */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#0B1528] border border-slate-800 text-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={stepIndex <= 0}
              onClick={() => {
                setIsPlaying(false);
                setStepIndex((s) => Math.max(0, s - 1));
              }}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
              <span>Étape précédente</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (stepIndex >= traceRows.length) {
                  setStepIndex(0);
                }
                setIsPlaying((p) => !p);
              }}
              className="px-4 py-2 rounded-lg bg-[#14B8A6] hover:bg-teal-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Lecture automatique'}</span>
            </button>

            <button
              type="button"
              disabled={stepIndex >= traceRows.length}
              onClick={() => {
                setIsPlaying(false);
                setStepIndex((s) => Math.min(traceRows.length, s + 1));
              }}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <span>Étape suivante</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIndex(0);
              }}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
          </div>

          <div className="font-mono text-xs text-cyan-300 tabular-nums">
            Étape {stepIndex} / {traceRows.length}
          </div>
        </div>

        {/* Visualisation graphique + Tableau de trace */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Tableau Itération | i | i² | Somme */}
          <div className="lg:col-span-6 rounded-2xl bg-[#0B1528] border border-slate-800 overflow-hidden text-slate-100">
            <div className="px-4 py-3 bg-[#070E1C] border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs font-mono text-cyan-300">Table d’exécution</span>
              <span className="text-xs font-mono text-slate-400">somme initiale = 0</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-xs sm:text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-xs">
                    <th className="py-2.5 px-4">Itération</th>
                    <th className="py-2.5 px-4">i</th>
                    <th className="py-2.5 px-4">i²</th>
                    <th className="py-2.5 px-4">Somme</th>
                  </tr>
                </thead>
                <tbody>
                  {traceRows.map((row, idx) => {
                    const rowNum = idx + 1;
                    const isActive = rowNum === stepIndex;
                    const isDone = rowNum < stepIndex;
                    return (
                      <tr
                        key={row.iteration}
                        onClick={() => {
                          setIsPlaying(false);
                          setStepIndex(rowNum);
                        }}
                        className={`border-b border-slate-800/70 cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-teal-500/20 text-white font-semibold'
                            : isDone
                            ? 'bg-slate-900/50 text-slate-200'
                            : 'text-slate-500 opacity-60 hover:opacity-90'
                        }`}
                      >
                        <td className="py-2.5 px-4">Tour {row.iteration}</td>
                        <td className="py-2.5 px-4 text-cyan-300">{row.i}</td>
                        <td className="py-2.5 px-4 text-teal-300">{row.square}</td>
                        <td className="py-2.5 px-4 text-emerald-300">
                          {rowNum <= stepIndex ? row.sum ?? '—' : '…'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Empilement visuel animé & Explication du tour actif */}
          <div className="lg:col-span-6 space-y-4">
            <div className="p-5 rounded-2xl bg-[#0B1528] border border-slate-800 space-y-4 text-slate-100">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">Progression visuelle de l’accumulateur</span>
                <span className="text-emerald-300 font-bold tabular-nums">
                  Somme actuelle : {activeRow?.sum ?? 0}
                </span>
              </div>

              <div className="space-y-2.5">
                {traceRows.map((row, idx) => {
                  const rowNum = idx + 1;
                  const visible = rowNum <= stepIndex;
                  const isCurrent = rowNum === stepIndex;
                  const widthPct = Math.max(10, Math.round((row.square / Math.max(1, maxTotal)) * 100));
                  return (
                    <div key={row.iteration} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className={visible ? 'text-slate-200' : 'text-slate-600'}>
                          i = {row.i} → {row.i}² = {row.square}
                        </span>
                        <span className={visible ? 'text-cyan-300' : 'text-slate-600'}>
                          {visible ? `total = ${row.sum}` : 'en attente'}
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isCurrent
                              ? 'bg-[#22D3EE]'
                              : visible
                              ? 'bg-[#14B8A6]'
                              : 'w-0 bg-transparent'
                          }`}
                          style={{ width: visible ? `${widthPct}%` : '0%' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Expression cumulative complète */}
              <div className="pt-3 border-t border-slate-800 font-mono text-xs sm:text-sm text-teal-200 tabular-nums">
                {stepIndex === 0 ? (
                  <span className="text-slate-400">
                    Avant le premier tour : somme = 0. Lancez la lecture ou avancez d’une étape.
                  </span>
                ) : (
                  <>
                    {traceRows
                      .slice(0, stepIndex)
                      .map((r) => r.square)
                      .join(' + ')}{' '}
                    = <strong className="text-cyan-300">{activeRow?.sum ?? 0}</strong>
                  </>
                )}
              </div>
            </div>

            {activeRow && (
              <div className="surface-soft-blue p-4 text-xs sm:text-sm text-[#172033] dark:text-slate-100 leading-relaxed">
                <strong className="font-mono text-[#2563EB] dark:text-blue-300">
                  Tour {activeRow.iteration} :
                </strong>{' '}
                <code className="font-mono">i</code> vaut <code className="font-mono">{activeRow.i}</code>
                , son carré est <code className="font-mono">{activeRow.i}² = {activeRow.square}</code>,
                donc <code className="font-mono">somme</code> passe de{' '}
                <code className="font-mono">{previousSum}</code> à{' '}
                <code className="font-mono font-bold">
                  {previousSum} + {activeRow.square} = {activeRow.sum}
                </code>
                .
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PHASE 9 : Défi secondaire de transfert */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
              Phase 9 · Défi secondaire (Transfert en autonomie)
            </p>
            <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
              Nouveau problème à résoudre sans cours préalable
            </h2>
            <p className="text-sm sm:text-base text-[#172033] dark:text-slate-200 font-medium">
              « Tu dois développer un programme qui calcule la somme des nombres pairs compris entre
              1 et N. »
            </p>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
              Exemples : <code className="font-mono">N = 1 → 0</code> ·{' '}
              <code className="font-mono">N = 4 → 2 + 4 = 6</code> ·{' '}
              <code className="font-mono">N = 6 → 2 + 4 + 6 = 12</code> ·{' '}
              <code className="font-mono">N = 10 → 30</code>
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenResources}
            className="btn-secondary px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#0D9488]" />
            <span>Ressources Python</span>
          </button>
        </div>

        {/* Conseil adaptatif selon le parcours précédent */}
        <div className="surface-soft-teal p-4 flex items-start gap-3 text-xs sm:text-sm text-[#172033] dark:text-slate-100">
          <Sparkles className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {!primaryValid ? (
              <>
                <strong>Liberté d’exploration :</strong> vous pouvez relever ce deuxième défi dès
                maintenant ou revenir tester la mission principale dans le laboratoire à tout moment.
              </>
            ) : hintsUsedCount > 0 ? (
              <>
                <strong>Cap sur l’autonomie :</strong> vous avez réussi la mission 1 avec quelques
                indices — essayez de résoudre ce transfert par vous-même ! Plusieurs stratégies
                existent (par exemple avancer de 2 en 2 avec <code className="font-mono">range()</code>{' '}
                ou filtrer avec <code className="font-mono">if i % 2 == 0:</code>).
              </>
            ) : (
              <>
                <strong>Transfert direct :</strong> mission 1 réussie sans indice ! Adaptez votre
                raisonnement d’accumulation pour ne sommer que les entiers pairs entre 1 et N.
              </>
            )}
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <PythonCodeEditor
              title="somme_pairs.py"
              code={secondaryCode}
              onChange={onSecondaryCodeChange}
              onReset={() => onSecondaryCodeChange(SECONDARY_STARTER_CODE)}
              rows={9}
              ariaLabel="Éditeur Python pour la somme des nombres pairs"
              actions={
                <div className="w-full flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-slate-400 mr-1">Tester N =</span>
                    {[1, 4, 6, 10].map((nVal) => (
                      <button
                        key={nVal}
                        type="button"
                        onClick={() => onSecondaryTestNChange(nVal)}
                        className={`px-2.5 py-1 rounded-lg font-mono text-xs border cursor-pointer tabular-nums transition-colors ${
                          secondaryTestN === nVal
                            ? 'bg-[#14B8A6] border-teal-200 text-slate-950 font-bold'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400'
                        }`}
                      >
                        {nVal}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={secondaryRunning}
                      onClick={onRunSecondarySingle}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-cyan-200 border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Exécuter (N={secondaryTestN})</span>
                    </button>

                    <button
                      type="button"
                      disabled={secondaryRunning}
                      onClick={onRunSecondaryTests}
                      className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FlaskConical className="w-4 h-4" />
                      <span>
                        {secondaryRunning ? 'Vérification...' : 'Lancer les tests du défi 2'}
                      </span>
                    </button>
                  </div>
                </div>
              }
            />
          </div>

          {/* Console & Tests du défi 2 */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0B1528] border border-slate-800 p-5 space-y-4 text-slate-100 min-h-[300px]">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span className="flex items-center gap-1.5 text-cyan-300">
                <Terminal className="w-3.5 h-3.5" />
                Résultat du défi secondaire
              </span>
              {secondaryValidation?.total_tests ? (
                <span className="tabular-nums text-teal-300">
                  {secondaryValidation.passed_count ?? 0} / {secondaryValidation.total_tests} tests
                </span>
              ) : null}
            </div>

            {secondaryError && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                {secondaryError}
              </div>
            )}

            {!secondaryValidation ? (
              <p className="text-sm text-slate-400 py-8 leading-relaxed">
                Testez votre solution pour vérifier si votre programme calcule correctement la somme
                des nombres pairs de 1 à N sur plusieurs cas.
              </p>
            ) : (
              <div className="space-y-3">
                <div
                  className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                    secondaryValidation.valid
                      ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100'
                      : 'bg-amber-950/35 border-amber-500/40 text-amber-100'
                  }`}
                >
                  {secondaryValidation.valid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <span>{secondaryValidation.feedback}</span>
                </div>

                {secondaryValidation.stdout_lines && secondaryValidation.stdout_lines.length > 0 && (
                  <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-3 font-mono text-xs text-emerald-300">
                    {secondaryValidation.stdout_lines.map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </div>
                )}

                {secondaryValidation.test_results && secondaryValidation.test_results.length > 0 && (
                  <div className="space-y-1.5">
                    {secondaryValidation.test_results.map((tc) => (
                      <div
                        key={tc.n}
                        className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                          tc.passed
                            ? 'bg-emerald-950/25 border-emerald-500/35 text-emerald-100'
                            : 'bg-rose-950/25 border-rose-500/35 text-rose-100'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 font-medium">
                          {tc.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          )}
                          {tc.label}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-slate-300">
                          Attendu {tc.expected} · Obtenu {tc.actual}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 surface-soft-blue p-5">
        <p className="text-sm text-[#172033] dark:text-slate-200">
          Prenez maintenant quelques instants pour formaliser votre raisonnement et consulter votre
          bilan personnalisé.
        </p>
        <button
          type="button"
          onClick={onGoToReflection}
          className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Passer à la réflexion & au bilan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
