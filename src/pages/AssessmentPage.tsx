import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { useStyleTimer } from '../hooks/useStyleTimer';
import { formatDuration } from '../utils/formatDuration';
import type { AssessmentQuestion, LearnerState } from '../types';

interface AssessmentPageProps {
  learnerState: LearnerState;
  questions: AssessmentQuestion[];
  onStateUpdate: (state: LearnerState) => void;
  onDirtyChange: (dirty: boolean) => void;
  onProceedToFeedback: () => void;
}

function renderQuestionWithCode(raw: string) {
  const parts = raw.split('```python');
  if (parts.length === 1) {
    return (
      <p className="text-sm sm:text-base font-medium text-[#172033] dark:text-slate-100">
        {raw}
      </p>
    );
  }
  const intro = parts[0].trim();
  const codeBlock = parts[1].replace('```', '').trim();
  return (
    <div className="space-y-3">
      <p className="text-sm sm:text-base font-medium text-[#172033] dark:text-slate-100">
        {intro}
      </p>
      <pre className="code-panel p-4 font-mono text-xs sm:text-sm text-blue-200 overflow-x-auto">
        {codeBlock}
      </pre>
    </div>
  );
}

export function AssessmentPage({
  learnerState,
  questions,
  onStateUpdate,
  onDirtyChange,
  onProceedToFeedback,
}: AssessmentPageProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [attemptVersion, setAttemptVersion] = useState<number>(0);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<{
    score: number;
    total_questions: number;
    percentage: number;
    correct_count: number;
    incorrect_count: number;
    duration_seconds: number;
    corrections: Array<{
      id: number;
      category: string;
      question: string;
      selected_index: number | null;
      correct_index: number;
      selected_answer: string;
      correct_answer: string;
      is_correct: boolean;
      explanation: string;
    }>;
  } | null>(null);

  const { elapsedSeconds: elapsedSec, getDuration } = useStyleTimer({
    sessionKey: `${learnerState.learner.id}:${learnerState.session.id}:assessment:${attemptVersion}`,
    initialSeconds: 0,
    isCompleted: Boolean(submissionResult),
  });

  useEffect(() => {
    onDirtyChange(!submissionResult && Object.keys(answers).length > 0);
    return () => onDirtyChange(false);
  }, [submissionResult, answers, onDirtyChange]);

  const answeredCount = Object.keys(answers).length;

  const handleSubmit = async () => {
    if (answeredCount < questions.length) {
      setError(
        `Il reste ${questions.length - answeredCount} question(s) sans réponse. Veuillez compléter l'ensemble des 15 questions.`
      );
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.submitAssessment({
        learner_id: learnerState.learner.id,
        session_id: learnerState.session.id,
        answers,
        duration_seconds: Math.max(1, getDuration()),
      });
      setSubmissionResult(res);
      onStateUpdate(res.state);
      onDirtyChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'envoi de l'évaluation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setAnswers({});
    setSubmissionResult(null);
    setAttemptVersion((v) => v + 1);
    setError(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2.5">
          <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
            Étape 7 · Validation des acquis
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white">
            Évaluation finale — Testez vos acquis
          </h1>
          <p className="text-base text-[#64748B] dark:text-slate-300">
            15 questions couvrant la lecture de code, la prédiction de sortie,{' '}
            <code className="font-mono font-semibold text-[#2563EB] dark:text-blue-300">
              range()
            </code>{' '}
            et la construction de boucles{' '}
            <code className="font-mono font-semibold text-[#2563EB] dark:text-blue-300">for</code>.
          </p>
        </div>

        <div className="surface-card px-4 py-2.5 flex items-center gap-4 text-xs sm:text-sm font-mono tabular-nums shrink-0">
          <span className="flex items-center gap-1.5 text-[#64748B] dark:text-slate-300">
            <Clock className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
            {Math.floor(elapsedSec / 60)}m {String(elapsedSec % 60).padStart(2, '0')}s
          </span>
          <span className="font-semibold text-[#0D9488] dark:text-teal-400">
            {answeredCount} / {questions.length}
          </span>
        </div>
      </div>

      {/* Résultat si soumis ou déjà évalué précédemment */}
      {submissionResult ? (
        <div className="space-y-8">
          <section className="surface-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
                  Résultat enregistré
                </p>
                <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white mt-1">
                  Score final : {submissionResult.score} / {submissionResult.total_questions} (
                  {submissionResult.percentage}%)
                </h2>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Réessayer le test</span>
                </button>
                <button
                  type="button"
                  onClick={onProceedToFeedback}
                  className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 cursor-pointer"
                >
                  <span>Évaluer mon expérience d'apprentissage</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-4 gap-4">
              <div className="surface-elevated p-4">
                <p className="text-xs text-[#64748B] dark:text-slate-400">Pourcentage</p>
                <p className="font-mono text-2xl font-bold text-[#2563EB] dark:text-blue-400 tabular-nums mt-1">
                  {submissionResult.percentage}%
                </p>
              </div>
              <div className="surface-elevated p-4">
                <p className="text-xs text-[#64748B] dark:text-slate-400">Bonnes réponses</p>
                <p className="font-mono text-2xl font-bold text-[#0D9488] dark:text-teal-400 tabular-nums mt-1">
                  {submissionResult.correct_count}
                </p>
              </div>
              <div className="surface-elevated p-4">
                <p className="text-xs text-[#64748B] dark:text-slate-400">Erreurs</p>
                <p className="font-mono text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-1">
                  {submissionResult.incorrect_count}
                </p>
              </div>
              <div className="surface-elevated p-4">
                <p className="text-xs text-[#64748B] dark:text-slate-400">Temps passé</p>
                <p className="font-mono text-2xl font-bold text-[#172033] dark:text-slate-100 tabular-nums mt-1">
                  {formatDuration(submissionResult.duration_seconds)}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
              Correction détaillée des 15 questions
            </h3>
            {submissionResult.corrections.map((c, idx) => (
              <div key={c.id} className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#64748B] dark:text-slate-400">
                    Question {idx + 1} · {c.category}
                  </span>
                  <span
                    className={`flex items-center gap-1 font-semibold ${
                      c.is_correct
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {c.is_correct ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" /> À revoir
                      </>
                    )}
                  </span>
                </div>
                {renderQuestionWithCode(c.question)}
                <div className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div className="surface-elevated p-3">
                    <span className="text-[#64748B] dark:text-slate-400 block mb-1">
                      Votre réponse :
                    </span>
                    <span className="font-mono text-[#172033] dark:text-slate-200">
                      {c.selected_answer}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
                    <span className="text-emerald-700 dark:text-emerald-400 block mb-1 font-medium">
                      Réponse attendue :
                    </span>
                    <span className="font-mono text-emerald-950 dark:text-emerald-200">
                      {c.correct_answer}
                    </span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                  {c.explanation}
                </p>
              </div>
            ))}
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {learnerState.assessment && (
            <div className="surface-soft-teal p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-[#172033] dark:text-slate-200">
                Dernier score enregistré :{' '}
                <strong className="font-mono text-[#0D9488] dark:text-teal-300 tabular-nums">
                  {learnerState.assessment.score} / {learnerState.assessment.total_questions} (
                  {learnerState.assessment.percentage}%)
                </strong>
              </div>
              <button
                type="button"
                onClick={onProceedToFeedback}
                className="btn-secondary px-4 py-2 rounded-xl text-xs sm:text-sm cursor-pointer"
              >
                Poursuivre vers l'évaluation de l'expérience →
              </button>
            </div>
          )}

          {questions.map((q, idx) => (
            <div key={q.id} className="surface-card p-6 space-y-4">
              <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400">
                Question {idx + 1} sur {questions.length} · {q.category}
              </p>
              {renderQuestionWithCode(q.question)}
              <div className="grid sm:grid-cols-2 gap-2.5">
                {q.options.map((opt, optIdx) => {
                  const chosen = answers[String(q.id)] === optIdx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [String(q.id)]: optIdx }))
                      }
                      className={`p-3.5 rounded-xl border text-left text-xs sm:text-sm font-mono transition-colors cursor-pointer whitespace-pre-wrap ${
                        chosen
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-semibold'
                          : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-300 hover:border-[#94A3B8] dark:hover:border-slate-600'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {error && (
            <p className="text-sm text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="btn-primary px-7 py-3.5 rounded-xl text-sm sm:text-base cursor-pointer"
            >
              {submitting ? 'Correction en cours...' : 'Soumettre mon évaluation finale'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
