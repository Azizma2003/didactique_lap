import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Lightbulb,
  AlertTriangle,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import type { LearnerState } from '../../types';
import { formatDuration } from '../../utils/formatDuration';
import { ERROR_CODE_LABELS, SOCRATIC_STEPS } from './style2SocraticData';

interface DiscoverySynthesisReportProps {
  learnerState: LearnerState;
  solvedIds: string[];
  hintsByStep: Record<string, number>;
  reframedSteps: string[];
  reflectionText: string;
  durationSeconds: number;
  onReviewSteps: () => void;
  onNextStyle: () => void;
}

export function DiscoverySynthesisReport({
  learnerState,
  solvedIds,
  hintsByStep,
  reframedSteps,
  reflectionText,
  durationSeconds,
  onReviewSteps,
  onNextStyle,
}: DiscoverySynthesisReportProps) {
  const existing = learnerState.styles['2'];
  const meta = (existing?.metadata || {}) as Record<string, unknown>;

  // Calculs strictement basés sur les tentatives SQLite réelles
  const socraticAttempts = learnerState.style_2_attempts.filter((a) =>
    a.question_key.startsWith('s2_')
  );

  const solvedFromAttempts = new Set<string>(solvedIds);
  const firstTrySteps = new Set<string>();
  const difficultSteps = new Set<string>();
  const errorCodes = new Set<string>();

  for (const att of socraticAttempts) {
    const sid = att.question_key.replace(/^s2_/, '');
    if (att.is_correct === 1) {
      solvedFromAttempts.add(sid);
      if (att.attempt_number === 1) {
        firstTrySteps.add(sid);
      }
    } else {
      difficultSteps.add(sid);
      try {
        const parsed = JSON.parse(att.submitted_answer) as { error_code?: string };
        if (parsed?.error_code) errorCodes.add(parsed.error_code);
      } catch {
        // Ignorer si ancien format
      }
    }
  }

  const totalSteps = SOCRATIC_STEPS.length;
  const solvedCount = solvedFromAttempts.size;
  const scorePct =
    typeof existing?.score === 'number' && existing.completed
      ? existing.score
      : Math.round((solvedCount / Math.max(1, totalSteps)) * 1000) / 10;

  const hintsTotal = Object.values(hintsByStep).reduce((acc, lvl) => acc + lvl, 0);
  const totalAttemptsCount = Math.max(socraticAttempts.length, existing?.attempts_count ?? 0);
  const recordedDuration = existing?.completed
    ? existing.duration_seconds ?? durationSeconds
    : Math.max(durationSeconds, existing?.duration_seconds ?? 0);

  const masteredConcepts = SOCRATIC_STEPS.filter((s) => solvedFromAttempts.has(s.id)).map(
    (s) => s.concept
  );

  const reviewConcepts = SOCRATIC_STEPS.filter(
    (s) => !solvedFromAttempts.has(s.id) || difficultSteps.has(s.id) || (hintsByStep[s.id] ?? 0) >= 2
  ).map((s) => s.concept);

  const errorDescriptions = Array.from(errorCodes)
    .map((code) => ERROR_CODE_LABELS[code])
    .filter(Boolean);

  const savedMetaErrors = Array.isArray(meta.error_patterns)
    ? (meta.error_patterns as string[])
        .map((code) => ERROR_CODE_LABELS[code])
        .filter(Boolean)
    : [];

  const uniqueErrors = Array.from(new Set([...errorDescriptions, ...savedMetaErrors]));

  return (
    <section className="surface-card p-6 sm:p-8 space-y-8 animate-fade-in">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Compass className="w-7 h-7 text-[#0D9488] dark:text-teal-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Phase 11 · Synthèse visuelle de vos découvertes
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
              Votre parcours guidé sur la boucle for
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-300">
              Bilan établi à partir de vos tentatives, prédictions, indices et reformulations
              enregistrés dans votre session.
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs text-[#64748B] dark:text-slate-400">Taux de maîtrise</p>
          <p className="font-display text-3xl font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
            {scorePct}%
          </p>
        </div>
      </div>

      {/* KPIs issus de SQLite */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="surface-elevated p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
            <span>Étapes réussies</span>
          </div>
          <p className="font-mono text-xl font-bold text-[#172033] dark:text-white tabular-nums">
            {solvedCount} / {totalSteps}
          </p>
        </div>

        <div className="surface-elevated p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
            <Award className="w-4 h-4 text-[#2563EB]" />
            <span>Réussies au 1er essai</span>
          </div>
          <p className="font-mono text-xl font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
            {firstTrySteps.size}
          </p>
        </div>

        <div className="surface-elevated p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
            <RefreshCw className="w-4 h-4 text-[#0D9488]" />
            <span>Tentatives totales</span>
          </div>
          <p className="font-mono text-xl font-bold text-[#172033] dark:text-white tabular-nums">
            {totalAttemptsCount}
          </p>
        </div>

        <div className="surface-elevated p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <span>Indices / Reformulations</span>
          </div>
          <p className="font-mono text-xl font-bold text-[#172033] dark:text-white tabular-nums">
            {hintsTotal} · {reframedSteps.length}
          </p>
        </div>

        <div className="surface-elevated p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
            <Clock className="w-4 h-4 text-[#2563EB]" />
            <span>Temps passé</span>
          </div>
          <p className="font-mono text-xl font-bold text-[#172033] dark:text-white tabular-nums">
            {formatDuration(recordedDuration)}
          </p>
        </div>
      </div>

      {/* Notions découvertes & maîtrisées vs Difficultés & notions à réviser */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="surface-elevated p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-[#172033] dark:text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0D9488]" />
            <span>Notions découvertes et maîtrisées ({masteredConcepts.length})</span>
          </h3>
          <ul className="space-y-2 text-xs sm:text-sm">
            {masteredConcepts.map((c) => (
              <li key={c} className="flex items-start gap-2 text-[#172033] dark:text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <div className="surface-elevated p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#172033] dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Difficultés et erreurs analysées</span>
            </h3>
            {uniqueErrors.length === 0 ? (
              <p className="text-sm text-[#64748B] dark:text-slate-300">
                Aucune erreur conceptuelle majeure enregistrée pendant votre questionnement !
              </p>
            ) : (
              <ul className="space-y-2 text-xs sm:text-sm text-[#64748B] dark:text-slate-300">
                {uniqueErrors.map((err) => (
                  <li key={err}>• {err}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface-elevated p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#172033] dark:text-white">
              Notions à consolider avant l’autonomie
            </h3>
            {reviewConcepts.length === 0 ? (
              <p className="text-sm text-emerald-700 dark:text-emerald-300">
                Toutes les notions clés ont été comprises sans blocage durable.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#64748B] dark:text-slate-300">
                {reviewConcepts.map((topic) => (
                  <li key={topic}>• {topic}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Formulation personnelle */}
      {reflectionText && (
        <div className="surface-soft-blue p-5 space-y-1.5">
          <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-300">
            Votre règle personnelle de la boucle for
          </p>
          <p className="text-sm sm:text-base text-[#172033] dark:text-slate-100 italic leading-relaxed">
            « {reflectionText} »
          </p>
        </div>
      )}

      {/* Transition vers Style 3 — Recherche autonome */}
      <div className="surface-soft-teal p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-sm font-semibold text-[#172033] dark:text-white">
            Prochaine étape : Style 3 — Recherche autonome
          </p>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            Vous avez découvert le sens et la mécanique de la boucle <code className="font-mono">for</code>{' '}
            grâce au dialogue guidé. Vous allez maintenant résoudre un véritable problème
            algorithmique en toute liberté.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onReviewSteps}
            className="btn-secondary px-4 py-2.5 rounded-xl text-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            Revoir le parcours
          </button>
          <button
            type="button"
            onClick={onNextStyle}
            className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Passer à « Recherche autonome »</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
