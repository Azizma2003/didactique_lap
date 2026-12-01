import { useState } from 'react';
import {
  Play,
  FlaskConical,
  Lightbulb,
  Terminal,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History,
  BookOpen,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import type { Style3Attempt, Style3LabValidationResult } from '../../types';
import { PythonCodeEditor } from './PythonCodeEditor';
import { PRIMARY_STARTER_CODE, PROGRESSIVE_HINTS } from './style3Data';

interface CodingLabWorkspaceProps {
  code: string;
  onCodeChange: (nextCode: string) => void;
  testN: number;
  onTestNChange: (n: number) => void;
  running: boolean;
  validation: Style3LabValidationResult | null;
  error: string | null;
  hintsLevels: number[];
  onRevealHint: (level: number) => void;
  attempts: Style3Attempt[];
  onRunSingle: () => void;
  onRunTests: () => void;
  onOpenResources: () => void;
  onGoToVisualizer: () => void;
}

export function CodingLabWorkspace({
  code,
  onCodeChange,
  testN,
  onTestNChange,
  running,
  validation,
  error,
  hintsLevels,
  onRevealHint,
  attempts,
  onRunSingle,
  onRunTests,
  onOpenResources,
  onGoToVisualizer,
}: CodingLabWorkspaceProps) {
  const [rightTab, setRightTab] = useState<'console' | 'tests' | 'history'>('console');

  const maxHintRevealed = hintsLevels.length > 0 ? Math.max(...hintsLevels) : 0;
  const nextHintLevel = maxHintRevealed + 1;

  const primaryAttempts = attempts.filter(
    (a) => a.question_key === 'sum_squares' || a.question_key === 'even_2_to_10'
  );

  return (
    <div className="space-y-5">
      {/* Bandeau mission toujours accessible */}
      <div className="surface-soft-blue p-4 sm:px-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-300">
            Mission · Calculer 1² + 2² + ... + N²
          </p>
          <p className="text-sm text-[#172033] dark:text-slate-100">
            Exemples : <code className="font-mono font-semibold">N=1 → 1</code> ·{' '}
            <code className="font-mono font-semibold">N=2 → 5</code> ·{' '}
            <code className="font-mono font-semibold">N=3 → 14</code> ·{' '}
            <code className="font-mono font-semibold">N=5 → 55</code>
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

      {/* Espace de travail principal : Éditeur (gauche) + Sortie/Tests/Historique (droite) */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Colonne Éditeur & Indices */}
        <div className="lg:col-span-7 space-y-5">
          <PythonCodeEditor
            title="somme_carres.py"
            code={code}
            onChange={onCodeChange}
            onReset={() => onCodeChange(PRIMARY_STARTER_CODE)}
            rows={11}
            ariaLabel="Éditeur Python pour la somme des carrés"
            actions={
              <div className="w-full flex flex-wrap items-center justify-between gap-3">
                {/* Sélecteur d'expérimentation N */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-slate-400 mr-1">Tester N =</span>
                  {[1, 2, 3, 5, 8].map((nVal) => (
                    <button
                      key={nVal}
                      type="button"
                      onClick={() => onTestNChange(nVal)}
                      className={`px-2.5 py-1 rounded-lg font-mono text-xs border cursor-pointer tabular-nums transition-colors ${
                        testN === nVal
                          ? 'bg-[#14B8A6] border-teal-200 text-slate-950 font-bold'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      {nVal}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => {
                      setRightTab('console');
                      onRunSingle();
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-medium text-cyan-200 border border-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Exécuter (N={testN})</span>
                  </button>

                  <button
                    type="button"
                    disabled={running}
                    onClick={() => {
                      setRightTab('tests');
                      onRunTests();
                    }}
                    className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FlaskConical className="w-4 h-4" />
                    <span>{running ? 'Simulation...' : 'Lancer les tests'}</span>
                  </button>
                </div>
              </div>
            }
          />

          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Simulation AST contrôlée : lors des tests automatiques, votre programme est évalué sur
            plusieurs valeurs de <code className="font-mono">N</code> sans exécution système non
            isolée.
          </p>

          {/* Phase 5 : Indices facultatifs en 5 niveaux */}
          <div className="surface-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-500" />
                <div>
                  <h3 className="font-display text-base font-bold text-[#172033] dark:text-white">
                    Indices facultatifs et progressifs ({hintsLevels.length} / {PROGRESSIVE_HINTS.length})
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Consultez uniquement si vous êtes bloqué — aucune pénalité automatique.
                  </p>
                </div>
              </div>

              {nextHintLevel <= PROGRESSIVE_HINTS.length && (
                <button
                  type="button"
                  onClick={() => onRevealHint(nextHintLevel)}
                  className="btn-secondary px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                  <span>Afficher l’indice {nextHintLevel}</span>
                </button>
              )}
            </div>

            {hintsLevels.length > 0 && (
              <div className="space-y-2.5">
                {PROGRESSIVE_HINTS.filter((h) => hintsLevels.includes(h.level)).map((hint) => (
                  <div
                    key={hint.level}
                    className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-500/30 space-y-2"
                  >
                    <p className="text-xs font-mono font-semibold text-amber-800 dark:text-amber-300">
                      {hint.title}
                    </p>
                    <p className="text-xs sm:text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
                      {hint.body}
                    </p>
                    {hint.snippet && (
                      <pre className="code-panel p-3 font-mono text-xs text-teal-300 overflow-x-auto leading-5">
                        {hint.snippet}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Colonne Console / Tests / Diagnostic / Historique */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#0B1528] border border-slate-800 overflow-hidden text-slate-100">
            {/* Onglets du panneau de résultat */}
            <div className="px-3 pt-3 bg-[#070E1C] border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setRightTab('console')}
                className={`px-3 py-2 rounded-t-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  rightTab === 'console'
                    ? 'bg-[#0B1528] text-cyan-300 border-t border-x border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Console & Diagnostic</span>
              </button>

              <button
                type="button"
                onClick={() => setRightTab('tests')}
                className={`px-3 py-2 rounded-t-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  rightTab === 'tests'
                    ? 'bg-[#0B1528] text-cyan-300 border-t border-x border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>
                  Tests
                  {validation?.total_tests
                    ? ` (${validation.passed_count ?? 0}/${validation.total_tests})`
                    : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRightTab('history')}
                className={`px-3 py-2 rounded-t-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  rightTab === 'history'
                    ? 'bg-[#0B1528] text-cyan-300 border-t border-x border-slate-700'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Historique ({primaryAttempts.length})</span>
              </button>
            </div>

            <div className="p-5 space-y-4 min-h-[360px]">
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs sm:text-sm text-rose-200">
                  {error}
                </div>
              )}

              {/* ONGLET 1 : CONSOLE & DIAGNOSTIC */}
              {rightTab === 'console' && (
                <>
                  {!validation ? (
                    <div className="py-10 text-center space-y-2 text-slate-400 text-sm">
                      <Terminal className="w-8 h-8 mx-auto text-slate-600" />
                      <p>
                        Cliquez sur <strong className="text-cyan-300">Exécuter</strong> ou{' '}
                        <strong className="text-teal-300">Lancer les tests</strong> pour observer le
                        comportement de votre programme.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Sortie simulée */}
                      <div className="space-y-1.5">
                        <p className="text-xs font-mono text-slate-400">
                          Sortie produite (simulation pour N = {validation.test_n ?? testN})
                        </p>
                        <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 font-mono text-sm min-h-[84px] space-y-1">
                          {validation.error_message ? (
                            <p className="text-rose-300 text-xs sm:text-sm leading-relaxed">
                              {validation.error_message}
                            </p>
                          ) : validation.stdout_lines && validation.stdout_lines.length > 0 ? (
                            validation.stdout_lines.map((line, idx) => (
                              <div key={idx} className="text-emerald-300">
                                {line}
                              </div>
                            ))
                          ) : (
                            <span className="text-slate-500">
                              // Aucune sortie affichée (avez-vous pensé à print(...) ?)
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Diagnostic pédagogique (Phase 7) */}
                      {validation.diagnostic && (
                        <div
                          className={`rounded-xl p-4 border space-y-2.5 text-xs sm:text-sm ${
                            validation.valid
                              ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100'
                              : 'bg-amber-950/35 border-amber-500/40 text-amber-100'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-semibold">
                            {validation.valid ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                            )}
                            <span>Diagnostic : {validation.diagnostic.issue}</span>
                          </div>
                          <p className="text-slate-200 leading-relaxed">
                            <strong>Ce que votre code produit :</strong>{' '}
                            {validation.diagnostic.produced}
                          </p>
                          <p className="text-cyan-200 leading-relaxed">
                            <strong>Piste de réflexion :</strong> {validation.diagnostic.hint}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* ONGLET 2 : TESTS AUTOMATIQUES (Phase 6) */}
              {rightTab === 'tests' && (
                <>
                  {!validation?.test_results || validation.test_results.length === 0 ? (
                    <div className="py-10 text-center space-y-2 text-slate-400 text-sm">
                      <FlaskConical className="w-8 h-8 mx-auto text-slate-600" />
                      <p>
                        Cliquez sur <strong className="text-teal-300">Lancer les tests</strong> pour
                        vérifier votre solution sur plusieurs valeurs de N et les cas limites.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">
                          Tests réussis :{' '}
                          <strong className="font-mono text-cyan-300 tabular-nums">
                            {validation.passed_count} / {validation.total_tests}
                          </strong>
                        </span>
                        <span
                          className={`font-semibold ${
                            validation.valid ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          {validation.valid ? 'Validation complète ✓' : 'À ajuster'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {validation.test_results.map((tc) => (
                          <div
                            key={tc.n}
                            className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                              tc.passed
                                ? 'bg-emerald-950/25 border-emerald-500/35 text-emerald-100'
                                : 'bg-rose-950/25 border-rose-500/35 text-rose-100'
                            }`}
                          >
                            <div className="space-y-0.5">
                              <div className="font-semibold flex items-center gap-1.5">
                                {tc.passed ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                )}
                                <span>{tc.label}</span>
                              </div>
                              <div className="font-mono text-[11px] text-slate-300 tabular-nums">
                                Attendu : {tc.expected} · Obtenu : {tc.actual}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ONGLET 3 : HISTORIQUE DES TENTATIVES */}
              {rightTab === 'history' && (
                <>
                  {primaryAttempts.length === 0 ? (
                    <div className="py-10 text-center space-y-2 text-slate-400 text-sm">
                      <History className="w-8 h-8 mx-auto text-slate-600" />
                      <p>Aucune tentative enregistrée pour le moment.</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                      {[...primaryAttempts].reverse().map((att) => (
                        <div
                          key={`${att.attempt_number}-${att.created_at}`}
                          className="p-3 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono font-semibold text-slate-200 tabular-nums">
                              Essai #{att.attempt_number} ·{' '}
                              {att.is_correct ? (
                                <span className="text-emerald-400">Validé ✓</span>
                              ) : (
                                <span className="text-amber-300">En exploration</span>
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => onCodeChange(att.submitted_answer)}
                              className="text-cyan-300 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Charger</span>
                            </button>
                          </div>
                          <pre className="font-mono text-[11px] text-slate-400 overflow-x-auto max-h-20">
                            {att.submitted_answer}
                          </pre>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {validation?.valid && (
            <div className="surface-soft-teal p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#172033] dark:text-slate-100 font-medium">
                Solution validée ! Visualisez maintenant son déroulement tour par tour ou relevez le
                défi secondaire.
              </p>
              <button
                type="button"
                onClick={onGoToVisualizer}
                className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Visualisation & Défi 2</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
