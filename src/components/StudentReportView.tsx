import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  FileDown,
  Printer,
  RefreshCw,
} from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import { ChartCanvas } from './ChartCanvas';
import {
  computeJourneyProgress,
  downloadStudentReportPdf,
  extractStyle3Reflections,
  REPORT_STAGE_CHECKLIST,
} from '../utils/pdfReport';
import { formatDuration } from '../utils/formatDuration';
import type { LearnerState } from '../types';

interface StudentReportViewProps {
  isDark: boolean;
  learnerState: LearnerState;
  viewerRole: 'student' | 'teacher';
  refreshing?: boolean;
  onRefresh?: () => void;
  onBack?: () => void;
}

const STYLE_LABELS: Record<string, string> = {
  style_1: 'Style 1 — Démonstration magistrale',
  style_2: 'Style 2 — Questionnement guidé',
  style_3: 'Style 3 — Recherche autonome',
};

export function StudentReportView({
  isDark,
  learnerState,
  viewerRole,
  refreshing = false,
  onRefresh,
  onBack,
}: StudentReportViewProps) {
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const report = learnerState.report;
  const s1 = learnerState.styles['1'];
  const s2 = learnerState.styles['2'];
  const s3 = learnerState.styles['3'];
  const fb = learnerState.feedback;
  const assess = learnerState.assessment;

  const progress = useMemo(() => computeJourneyProgress(learnerState), [learnerState]);
  const completedStagesSet = useMemo(
    () => new Set(learnerState.session.completed_stages || []),
    [learnerState.session.completed_stages]
  );

  const fullName =
    learnerState.learner.first_name || learnerState.learner.last_name
      ? `${learnerState.learner.first_name} ${learnerState.learner.last_name}`.trim()
      : learnerState.learner.display_name;

  const radarConfig = useMemo<ChartConfiguration>(() => {
    const keys = [
      'comprehension',
      'clarte',
      'participation',
      'motivation',
      'autonomie',
      'memorisation',
      'confiance',
    ];
    const labels = [
      'Compréhension',
      'Clarté',
      'Participation',
      'Motivation',
      'Autonomie',
      'Mémorisation',
      'Confiance',
    ];
    const r = fb?.ratings || {};
    return {
      type: 'radar',
      data: {
        labels,
        datasets: [
          {
            label: 'Style 1 · Démonstration',
            data: keys.map((k) => r.style_1?.[k] ?? 0),
            borderColor: '#2563EB',
            backgroundColor: 'rgba(37, 99, 235, 0.16)',
          },
          {
            label: 'Style 2 · Guidé',
            data: keys.map((k) => r.style_2?.[k] ?? 0),
            borderColor: '#0D9488',
            backgroundColor: 'rgba(13, 148, 136, 0.16)',
          },
          {
            label: 'Style 3 · Autonome',
            data: keys.map((k) => r.style_3?.[k] ?? 0),
            borderColor: '#0284C7',
            backgroundColor: 'rgba(2, 132, 199, 0.14)',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            min: 0,
            max: 5,
            ticks: { stepSize: 1 },
            pointLabels: { font: { size: 11 } },
            grid: {},
            angleLines: {},
          },
        },
        plugins: {
          legend: { display: true },
        },
      },
    };
  }, [fb]);

  const scoresConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: ['Style 1', 'Style 2', 'Style 3', 'Évaluation finale'],
        datasets: [
          {
            label: 'Score (%)',
            data: [
              s1?.score ?? 0,
              s2?.score ?? 0,
              s3?.score ?? 0,
              assess?.percentage ?? 0,
            ],
            backgroundColor: ['#2563EB', '#0D9488', '#0284C7', '#059669'],
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
          },
          x: {
            grid: { display: false },
          },
        },
        plugins: {
          legend: { display: false },
        },
      },
    }),
    [s1?.score, s2?.score, s3?.score, assess?.percentage]
  );

  const style3Reflections = useMemo(
    () => extractStyle3Reflections(learnerState),
    [learnerState]
  );

  const handleDownloadPdf = () => {
    setDownloadingPdf(true);
    try {
      downloadStudentReportPdf(learnerState);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2.5">
          {viewerRole === 'teacher' && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer no-print mb-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour au suivi des étudiants</span>
            </button>
          )}
          <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
            {viewerRole === 'teacher'
              ? 'Supervision enseignant · Bilan individuel complet'
              : 'Étape 9 · Synthèse individuelle'}
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white print-text-dark"
            style={{ textWrap: 'balance' }}
          >
            {viewerRole === 'teacher'
              ? `Bilan de ${fullName} — DIDACTIC LAB`
              : "Mon bilan d'apprentissage — DIDACTIC LAB"}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#64748B] dark:text-slate-400 print-text-muted">
            <span>
              Apprenant :{' '}
              <strong className="text-[#172033] dark:text-slate-200 print-text-dark">
                {fullName}
              </strong>
            </span>
            {learnerState.learner.last_name && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Nom : {learnerState.learner.last_name} · Prénom : {learnerState.learner.first_name}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>
              Date :{' '}
              <span className="font-mono tabular-nums">
                {report?.generated_at || learnerState.session.updated_at}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#0D9488] dark:text-teal-400 tabular-nums">
              {progress.allCompleted ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Toutes les étapes terminées ({progress.percentage}%)</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span className="text-amber-700 dark:text-amber-300">
                    {progress.completedCount}/{progress.totalCount} étapes ({progress.percentage}%)
                  </span>
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print shrink-0">
          {onRefresh && (
            <button
              type="button"
              disabled={refreshing}
              onClick={onRefresh}
              className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Actualiser</span>
            </button>
          )}
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadPdf}
            className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>{downloadingPdf ? 'Génération...' : 'Télécharger en PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimer</span>
          </button>
        </div>
      </div>

      {/* Statut détaillé des étapes */}
      <div className="surface-card print-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100 print-text-dark">
            Validation des étapes du parcours
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
            {progress.completedCount} / {progress.totalCount} étapes validées
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {REPORT_STAGE_CHECKLIST.map((stage, idx) => {
            const done = completedStagesSet.has(stage.id);
            return (
              <div
                key={stage.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                  done
                    ? 'bg-[#F0FDFA] dark:bg-teal-950/30 border-[#0D9488]/30 text-[#172033] dark:text-slate-100'
                    : 'bg-[#F8FAFC] dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400'
                }`}
              >
                <span className="font-medium truncate">
                  {idx + 1}. {stage.label}
                </span>
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] dark:text-teal-400 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 text-[#94A3B8] shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Synthèse des scores */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card print-panel p-5 space-y-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted">
            Style 1 · Démonstration
          </p>
          <p className="font-mono text-2xl font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
            {s1?.completed ? `${s1.score}%` : 'Non terminé'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted tabular-nums">
            Durée : {formatDuration(s1?.duration_seconds ?? 0)}
          </p>
        </div>
        <div className="surface-card print-panel p-5 space-y-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted">
            Style 2 · Questionnement guidé
          </p>
          <p className="font-mono text-2xl font-bold text-[#0D9488] dark:text-teal-400 tabular-nums">
            {s2?.completed ? `${s2.score}%` : 'Non terminé'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted tabular-nums">
            Durée : {formatDuration(s2?.duration_seconds ?? 0)} · Indices : {s2?.hints_used ?? 0}
          </p>
        </div>
        <div className="surface-card print-panel p-5 space-y-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted">
            Style 3 · Recherche autonome
          </p>
          <p className="font-mono text-2xl font-bold text-[#0284C7] dark:text-sky-400 tabular-nums">
            {s3?.completed ? `${s3.score}%` : 'Non terminé'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted tabular-nums">
            Durée : {formatDuration(s3?.duration_seconds ?? 0)} · Indices : {s3?.hints_used ?? 0}
          </p>
        </div>
        <div className="surface-card print-panel p-5 space-y-1">
          <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted">
            Évaluation finale (15 questions)
          </p>
          <p className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {assess ? `${assess.score}/${assess.total_questions} (${assess.percentage}%)` : 'Non soumise'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted tabular-nums">
            Durée : {formatDuration(assess?.duration_seconds ?? 0)}
          </p>
        </div>
      </div>

      {/* Graphiques Chart.js */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="surface-card print-panel p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100 print-text-dark">
            Performance par étape pédagogique
          </h2>
          <ChartCanvas
            isDark={isDark}
            config={scoresConfig}
            ariaLabel="Graphique des performances par étape"
          />
        </div>

        <div className="surface-card print-panel p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100 print-text-dark">
            Profil ressenti sur les 7 critères (Likert 1–5)
          </h2>
          {fb ? (
            <ChartCanvas
              isDark={isDark}
              config={radarConfig}
              ariaLabel="Radar des 7 critères par style didactique"
            />
          ) : (
            <p className="text-sm text-[#64748B] dark:text-slate-400 py-12">
              Questionnaire d'expérience non encore soumis pour cet élève.
            </p>
          )}
        </div>
      </div>

      {/* Style préféré et réflexions personnelles */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="surface-card print-panel p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-[#2563EB] dark:text-blue-400">
            <Award className="w-5 h-5" />
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100 print-text-dark">
              Préférences et perception didactique
            </h2>
          </div>

          {fb ? (
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted">
                  Style préféré
                </p>
                <p className="font-semibold text-[#2563EB] dark:text-blue-300 print-text-dark mt-0.5">
                  {STYLE_LABELS[fb.preferred_style] || fb.preferred_style}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
                <div className="surface-elevated p-3">
                  <span className="text-[#64748B] dark:text-slate-400 block">Plus facile</span>
                  <span className="text-[#172033] dark:text-slate-100 font-medium mt-1 block">
                    {STYLE_LABELS[fb.easiest_style]?.split('—')[0]}
                  </span>
                </div>
                <div className="surface-elevated p-3">
                  <span className="text-[#64748B] dark:text-slate-400 block">Plus actif</span>
                  <span className="text-[#172033] dark:text-slate-100 font-medium mt-1 block">
                    {STYLE_LABELS[fb.most_active_style]?.split('—')[0]}
                  </span>
                </div>
                <div className="surface-elevated p-3">
                  <span className="text-[#64748B] dark:text-slate-400 block">Plus autonome</span>
                  <span className="text-[#172033] dark:text-slate-100 font-medium mt-1 block">
                    {STYLE_LABELS[fb.most_autonomous_style]?.split('—')[0]}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted">
                  Justification
                </p>
                <p className="text-[#172033] dark:text-slate-200 print-text-dark mt-1 italic">
                  « {fb.why_preferred} »
                </p>
              </div>
              {fb.comment && (
                <div>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 print-text-muted">
                    Commentaire libre
                  </p>
                  <p className="text-[#64748B] dark:text-slate-300 print-text-dark mt-1">
                    {fb.comment}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#64748B] dark:text-slate-400">
              Aucune évaluation d'expérience soumise.
            </p>
          )}
        </div>

        <div className="surface-card print-panel p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100 print-text-dark">
            Réflexions personnelles
          </h2>

          <div className="space-y-4 text-sm">
            <div>
              <p className="text-xs font-medium text-[#0D9488] dark:text-teal-400 print-text-muted">
                Synthèse formulée dans le Style 2 (Questionnement guidé)
              </p>
              <p className="text-[#172033] dark:text-slate-200 print-text-dark mt-1 leading-relaxed">
                {s2?.reflection_text ? `« ${s2.reflection_text} »` : 'Non renseignée'}
              </p>
            </div>

            {style3Reflections.length > 0 && (
              <div className="space-y-2 border-t border-[#E2E8F0] dark:border-slate-800 pt-3">
                <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400 print-text-muted">
                  Bilan métacognitif du Style 3 (Recherche autonome)
                </p>
                {style3Reflections.map((item) => (
                  <p
                    key={item.label}
                    className="text-[#64748B] dark:text-slate-300 print-text-dark"
                  >
                    <strong className="text-[#172033] dark:text-slate-200 print-text-dark">
                      {item.label} :
                    </strong>{' '}
                    {item.value}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Détail des réponses à l'évaluation finale */}
      {assess && assess.answers && assess.answers.length > 0 && (
        <div className="surface-card print-panel p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100 print-text-dark">
              Détail des réponses à l'évaluation finale
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#0D9488] dark:text-teal-400 font-semibold">
              {assess.correct_count} bonnes réponses / {assess.total_questions}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-xs text-[#64748B] dark:text-slate-400">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Question</th>
                  <th className="py-2.5 px-3">Réponse choisie</th>
                  <th className="py-2.5 px-3">Résultat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800/80">
                {assess.answers.map((ans) => (
                  <tr key={ans.question_index}>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#64748B]">
                      {ans.question_index + 1}
                    </td>
                    <td className="py-2.5 px-3 text-[#172033] dark:text-slate-200 print-text-dark">
                      {ans.question_text}
                    </td>
                    <td className="py-2.5 px-3 text-[#64748B] dark:text-slate-300 print-text-dark">
                      {ans.selected_answer}
                    </td>
                    <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                      {ans.is_correct ? (
                        <span className="text-[#0D9488] dark:text-teal-400">Correcte</span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400">
                          Incorrecte ({ans.correct_answer})
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
