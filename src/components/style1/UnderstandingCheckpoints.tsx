import { useState } from 'react';
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
  RotateCcw,
  Award,
} from 'lucide-react';
import { FORMATIVE_MINI_QUIZ } from './style1Data';

interface Step10CheckpointsProps {
  miniChecks: Record<string, boolean>;
  onMiniCheckUpdate: (questionId: string, isCorrect: boolean) => void;
  officialCompleted: boolean;
  officialScore?: number | null;
  submittingValidation: boolean;
  validationError: string | null;
  onCompleteStyle1: (challengeResults: Record<string, boolean>) => Promise<void>;
  onNextStyle: () => void;
}

export function Step10Checkpoints({
  miniChecks,
  onMiniCheckUpdate,
  officialCompleted,
  officialScore,
  submittingValidation,
  validationError,
  onCompleteStyle1,
  onNextStyle,
}: Step10CheckpointsProps) {
  const [miniIndex, setMiniIndex] = useState<number>(0);
  const [miniDraftAnswers, setMiniDraftAnswers] = useState<Record<string, string>>({});
  const [miniCheckedMap, setMiniCheckedMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const q of FORMATIVE_MINI_QUIZ) {
      if (Object.prototype.hasOwnProperty.call(miniChecks, q.id)) {
        initial[q.id] = true;
      }
    }
    return initial;
  });
  const [miniInputError, setMiniInputError] = useState<string | null>(null);

  const currentMini = FORMATIVE_MINI_QUIZ[miniIndex];
  const draftValue = miniDraftAnswers[currentMini.id] ?? '';
  const hasViewedFeedback = Boolean(miniCheckedMap[currentMini.id]);

  const evaluateMiniCorrect = (qId: string, val: string): boolean => {
    const q = FORMATIVE_MINI_QUIZ.find((item) => item.id === qId);
    if (!q) return false;
    const normalized = val.trim().toLowerCase();
    if (q.inputType === 'fill' && q.acceptedFill) {
      return q.acceptedFill.some((acc) => acc.toLowerCase() === normalized);
    }
    return normalized === q.correctAnswer.trim().toLowerCase();
  };

  const isCurrentMiniCorrect =
    hasViewedFeedback &&
    (draftValue.trim()
      ? evaluateMiniCorrect(currentMini.id, draftValue)
      : miniChecks[currentMini.id] === true);

  const handleValidateMini = () => {
    if (!draftValue.trim()) {
      setMiniInputError('Veuillez choisir ou saisir une réponse avant de vérifier.');
      return;
    }
    setMiniInputError(null);
    const ok = evaluateMiniCorrect(currentMini.id, draftValue);
    setMiniCheckedMap((prev) => ({ ...prev, [currentMini.id]: true }));
    onMiniCheckUpdate(currentMini.id, ok);
  };

  const handleRetryMini = () => {
    setMiniDraftAnswers((prev) => ({ ...prev, [currentMini.id]: '' }));
    setMiniCheckedMap((prev) => ({ ...prev, [currentMini.id]: false }));
    setMiniInputError(null);
  };

  const checkedMiniCount = FORMATIVE_MINI_QUIZ.filter(
    (q) => miniCheckedMap[q.id] || Object.prototype.hasOwnProperty.call(miniChecks, q.id)
  ).length;
  const solvedMiniCount = FORMATIVE_MINI_QUIZ.filter((q) => miniChecks[q.id]).length;
  const allChallengesChecked = checkedMiniCount >= FORMATIVE_MINI_QUIZ.length;

  const buildChallengeResults = (): Record<string, boolean> => {
    const results: Record<string, boolean> = {};
    for (const q of FORMATIVE_MINI_QUIZ) {
      results[q.id] = Boolean(miniChecks[q.id]);
    }
    return results;
  };

  return (
    <div className="space-y-6">
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Vérification des acquis · Bilan de validation finale
            </p>
            <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
              Entraînement et validation finale (5 défis)
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300">
              Complétez ces 5 défis progressifs pour valider votre maîtrise du Style 1 avant de
              passer au Style 2.
            </p>
          </div>

          <div className="flex flex-col items-end gap-1">
            <div className="font-mono text-xs sm:text-sm font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
              Réussis : {solvedMiniCount} / {FORMATIVE_MINI_QUIZ.length}
            </div>
            {officialCompleted && (
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#0D9488] dark:text-teal-300 tabular-nums">
                <Award className="w-4 h-4" />
                <span>Score enregistré : {officialScore ?? Math.round((solvedMiniCount / FORMATIVE_MINI_QUIZ.length) * 100)}%</span>
              </div>
            )}
          </div>
        </div>

        {/* Sélecteur des 5 défis */}
        <div className="flex flex-wrap gap-2">
          {FORMATIVE_MINI_QUIZ.map((q, idx) => {
            const isCurrent = idx === miniIndex;
            const isDone = miniChecks[q.id];
            const isSeen = miniCheckedMap[q.id];
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setMiniInputError(null);
                  setMiniIndex(idx);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isCurrent
                    ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#2563EB] dark:text-blue-300 font-semibold'
                    : isDone
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                    : isSeen
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                    : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400'
                }`}
              >
                <span className="tabular-nums">Défi {idx + 1}</span>
                {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>

        {/* Carte du défi actif */}
        <div className="surface-elevated p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              {currentMini.formatLabel}
            </span>
            <span className="text-xs font-mono text-[#64748B] dark:text-slate-400 tabular-nums">
              Défi {miniIndex + 1} / {FORMATIVE_MINI_QUIZ.length}
            </span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#172033] dark:text-white">
            {currentMini.prompt}
          </h3>

          {currentMini.codeSnippet && (
            <pre className="code-panel p-4 font-mono text-sm text-cyan-200 overflow-x-auto leading-6">
              {currentMini.codeSnippet}
            </pre>
          )}

          {currentMini.inputType === 'choice' && currentMini.options ? (
            <div className="space-y-2.5">
              {currentMini.options.map((opt) => {
                const selected = draftValue === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setMiniInputError(null);
                      setMiniDraftAnswers((prev) => ({ ...prev, [currentMini.id]: opt }));
                      setMiniCheckedMap((prev) => ({ ...prev, [currentMini.id]: false }));
                    }}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                        : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200 hover:border-[#94A3B8]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label
                htmlFor={`mini-fill-${currentMini.id}`}
                className="block text-xs font-medium text-[#64748B] dark:text-slate-400"
              >
                Votre réponse :
              </label>
              <input
                id={`mini-fill-${currentMini.id}`}
                type="text"
                value={draftValue}
                onChange={(e) => {
                  setMiniInputError(null);
                  setMiniDraftAnswers((prev) => ({ ...prev, [currentMini.id]: e.target.value }));
                  setMiniCheckedMap((prev) => ({ ...prev, [currentMini.id]: false }));
                }}
                placeholder={currentMini.placeholder || 'Tapez votre réponse...'}
                className="w-full sm:max-w-sm px-4 py-2.5 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 font-mono text-sm text-[#172033] dark:text-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          )}

          {miniInputError && (
            <p className="text-xs sm:text-sm text-rose-600 dark:text-rose-400">{miniInputError}</p>
          )}

          {/* Feedback immédiat et bienveillant */}
          {hasViewedFeedback && (
            <div
              className={`p-4 rounded-xl border space-y-2 text-sm leading-relaxed ${
                isCurrentMiniCorrect
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100'
                  : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {isCurrentMiniCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <HelpCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1.5">
                  <p className="font-semibold">
                    {isCurrentMiniCorrect
                      ? currentMini.successFeedback
                      : currentMini.errorFeedback}
                  </p>
                  {!isCurrentMiniCorrect && (
                    <p className="text-xs sm:text-sm opacity-90">
                      <strong>Indice :</strong> {currentMini.hint}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Contrôles du défi */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={miniIndex === 0}
                onClick={() => {
                  setMiniInputError(null);
                  setMiniIndex((i) => Math.max(0, i - 1));
                }}
                className="btn-secondary px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Défi précédent</span>
              </button>

              {!hasViewedFeedback && (
                <button
                  type="button"
                  onClick={handleValidateMini}
                  className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Vérifier ma réponse
                </button>
              )}

              {hasViewedFeedback && !isCurrentMiniCorrect && (
                <button
                  type="button"
                  onClick={handleRetryMini}
                  className="btn-secondary px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Réessayer</span>
                </button>
              )}
            </div>

            {miniIndex < FORMATIVE_MINI_QUIZ.length - 1 ? (
              <button
                type="button"
                disabled={!hasViewedFeedback}
                onClick={() => {
                  setMiniInputError(null);
                  setMiniIndex((i) => Math.min(FORMATIVE_MINI_QUIZ.length - 1, i + 1));
                }}
                className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Défi suivant</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              allChallengesChecked && (
                <button
                  type="button"
                  disabled={submittingValidation}
                  onClick={() =>
                    officialCompleted
                      ? onNextStyle()
                      : onCompleteStyle1(buildChallengeResults())
                  }
                  className="btn-primary px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    {submittingValidation
                      ? 'Enregistrement...'
                      : officialCompleted
                      ? 'Passer au Style 2 — Questionnement guidé'
                      : 'Valider le bilan final'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )
            )}
          </div>

          {!hasViewedFeedback && (
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {miniIndex < FORMATIVE_MINI_QUIZ.length - 1
                ? 'Cliquez d’abord sur « Vérifier ma réponse » pour lire le retour pédagogique avant de passer au défi suivant.'
                : 'Vérifiez ce dernier défi pour valider votre bilan final du Style 1.'}
            </p>
          )}
        </div>

        {validationError && (
          <p className="text-sm text-rose-600 dark:text-rose-400">{validationError}</p>
        )}

        {/* Barre récapitulative quand les 5 défis sont tous vérifiés */}
        {(allChallengesChecked || officialCompleted) && (
          <div className="surface-soft-teal p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#0D9488] dark:text-teal-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[#172033] dark:text-white">
                  {officialCompleted
                    ? `Bilan final validé · Score enregistré : ${officialScore ?? Math.round((solvedMiniCount / FORMATIVE_MINI_QUIZ.length) * 100)}%`
                    : `Les 5 défis sont vérifiés (${solvedMiniCount} / ${FORMATIVE_MINI_QUIZ.length} réussis)`}
                </p>
                <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300">
                  {officialCompleted
                    ? 'Vous pouvez maintenant passer au Style 2 — Questionnement guidé.'
                    : 'Cliquez sur « Valider le bilan final » pour enregistrer votre score et débloquer le Style 2.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={submittingValidation}
              onClick={() =>
                officialCompleted
                  ? onNextStyle()
                  : onCompleteStyle1(buildChallengeResults())
              }
              className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {submittingValidation
                  ? 'Enregistrement...'
                  : officialCompleted
                  ? 'Passer au Style 2'
                  : 'Valider le bilan final'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
