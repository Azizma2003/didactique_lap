import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  FlaskConical,
  Lightbulb,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import type {
  Style3Attempt,
  Style3LabValidationResult,
  StyleExperience,
} from '../../types';
import { formatDuration } from '../../utils/formatDuration';
import { REFLECTION_PROMPTS } from './style3Data';

interface ReflectionAndPersonalReportProps {
  reflections: Record<string, string>;
  onReflectionChange: (key: string, val: string) => void;
  submitting: boolean;
  submitError: string | null;
  onCompleteStyle3: () => void;
  existingStyle3?: StyleExperience;
  attempts: Style3Attempt[];
  code: string;
  secondaryCode: string;
  hintsLevels: number[];
  durationSeconds: number;
  validation: Style3LabValidationResult | null;
  secondaryValidation: Style3LabValidationResult | null;
  onProceedToComparison: () => void;
}

export function ReflectionAndPersonalReport({
  reflections,
  onReflectionChange,
  submitting,
  submitError,
  onCompleteStyle3,
  existingStyle3,
  attempts,
  code,
  hintsLevels,
  durationSeconds,
  validation,
  secondaryValidation,
  onProceedToComparison,
}: ReflectionAndPersonalReportProps) {
  const answeredCount = REFLECTION_PROMPTS.filter(
    (p) => (reflections[p.key] || '').trim().length >= 3
  ).length;

  const isCompleted = Boolean(existingStyle3?.completed);
  const meta = (existingStyle3?.metadata || {}) as Record<string, unknown>;

  const primaryAttempts = attempts.filter(
    (a) => a.question_key === 'sum_squares' || a.question_key === 'even_2_to_10'
  );
  const firstAttemptCode =
    primaryAttempts.length > 0 ? primaryAttempts[0].submitted_answer : code;

  const primaryValid = Boolean(validation?.valid ?? meta.valid);
  const secondaryValid = Boolean(secondaryValidation?.valid ?? meta.secondary_valid);
  const passedCount =
    validation?.passed_count ??
    (typeof meta.passed_count === 'number' ? meta.passed_count : 0);
  const totalTests =
    validation?.total_tests ??
    (typeof meta.total_tests === 'number' ? meta.total_tests : 6);
  const recordedDuration = isCompleted
    ? existingStyle3?.duration_seconds ?? durationSeconds
    : Math.max(durationSeconds, existingStyle3?.duration_seconds ?? 0);
  const recordedAttempts = Math.max(
    attempts.length,
    existingStyle3?.attempts_count ?? 0
  );

  // Compétences dérivées uniquement des vérifications AST et tests réels
  const competencies = [
    {
      label: 'Utilisation d’une boucle for',
      acquired: Boolean(validation?.uses_for_loop || primaryValid),
    },
    {
      label: 'Paramétrage précis de range()',
      acquired: Boolean(validation?.uses_range && primaryValid),
    },
    {
      label: 'Accumulation progressive dans une variable',
      acquired: primaryValid,
    },
    {
      label: 'Gestion des cas limites (N ≤ 0)',
      acquired: Boolean(validation?.all_tests_passed || primaryValid),
    },
    {
      label: 'Transfert autonome sur un nouveau problème (Défi 2)',
      acquired: secondaryValid,
    },
  ];

  // Recommandations personnalisées issues des données réelles
  const recommendations: string[] = [];
  if (!primaryValid) {
    recommendations.push(
      'Revenez dans le Laboratoire de Code pour valider les 6 tests de la mission principale (notamment N = 5 et les cas limites N ≤ 0).'
    );
  }
  if (hintsLevels.length >= 3) {
    recommendations.push(
      'Vous avez mobilisé plusieurs indices : essayez de réécrire la solution de zéro ou de relever le Défi 2 sans ouvrir d’indice pour consolider vos automatismes.'
    );
  } else if (primaryValid && hintsLevels.length === 0) {
    recommendations.push(
      'Excellente autonomie : vous avez résolu la mission sans aucun indice. Poursuivez avec des problèmes à conditions imbriquées.'
    );
  }
  if (!secondaryValid) {
    recommendations.push(
      'Tentez le défi secondaire (somme des nombres pairs entre 1 et N) dans l’onglet Visualisation & Défi 2 pour tester le transfert de votre stratégie.'
    );
  } else {
    recommendations.push(
      'Votre transfert vers le calcul des nombres pairs est validé : vous savez adapter une boucle for à des critères différents.'
    );
  }

  return (
    <div className="space-y-8">
      {/* PHASE 10 : Réflexion métacognitive (7 questions ouvertes) */}
      <section className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Phase 10 · Réflexion rapide (facultative)
            </p>
            <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
              Faire le point sur votre démarche en un clic
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-300 max-w-2xl">
              Sélectionnez simplement les propositions qui correspondent à votre expérience — aucun
              champ n’est obligatoire pour générer votre bilan final.
            </p>
          </div>

          <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-blue-300 tabular-nums">
            {answeredCount} / {REFLECTION_PROMPTS.length} choix sélectionnés
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {REFLECTION_PROMPTS.map((prompt, index) => {
            const currentVal = (reflections[prompt.key] || '').trim();
            const isCustom =
              currentVal.length > 0 && !prompt.quickOptions.includes(currentVal);
            return (
              <div
                key={prompt.key}
                className={`surface-elevated p-4 sm:p-5 space-y-3 ${
                  index === REFLECTION_PROMPTS.length - 1 ? 'md:col-span-2' : ''
                }`}
              >
                <p className="text-sm font-semibold text-[#172033] dark:text-slate-100">
                  {prompt.question}
                </p>

                <div
                  className={`grid gap-2 ${
                    index === REFLECTION_PROMPTS.length - 1 ? 'sm:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {prompt.quickOptions.map((option) => {
                    const selected = currentVal === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() =>
                          onReflectionChange(prompt.key, selected ? '' : option)
                        }
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                            : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200 hover:border-[#2563EB]/60'
                        }`}
                      >
                        <span>{option}</span>
                        {selected && (
                          <CheckCircle2 className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <input
                  id={`refl-${prompt.key}`}
                  type="text"
                  aria-label={`${prompt.question} (précision facultative)`}
                  value={isCustom ? reflections[prompt.key] : ''}
                  onChange={(e) => onReflectionChange(prompt.key, e.target.value)}
                  placeholder={prompt.placeholder}
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-slate-800 text-xs sm:text-sm text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            );
          })}
        </div>

        {submitError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/40 text-sm text-rose-700 dark:text-rose-200">
            {submitError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onCompleteStyle3}
            className="btn-primary px-6 py-3 rounded-xl text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            {submitting
              ? 'Enregistrement en cours...'
              : isCompleted
              ? 'Mettre à jour mes réflexions et mon bilan'
              : 'Enregistrer et générer mon bilan final'}
          </button>

          {isCompleted && (
            <button
              type="button"
              onClick={onProceedToComparison}
              className="btn-secondary px-5 py-2.5 rounded-xl text-sm border-[#0D9488]/45 text-[#0D9488] dark:text-teal-300 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Comparer les trois expériences</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* PHASE 11 : Bilan personnalisé issu des données SQLite réelles */}
      {isCompleted && (
        <section className="surface-card p-6 sm:p-8 space-y-6 border-[#0D9488]/30">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
                Phase 11 · Bilan personnalisé de votre recherche autonome
              </p>
              <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
                Synthèse de votre parcours en autonomie
              </h2>
            </div>

            <div className="text-right">
              <p className="text-xs text-[#64748B] dark:text-slate-400">Score enregistré</p>
              <p className="font-display text-2xl font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
                {existingStyle3?.score ?? 0} / 100
              </p>
            </div>
          </div>

          {/* Indicateurs réels issus de la session */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="surface-elevated p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
                <Award className="w-4 h-4 text-[#0D9488]" />
                <span>Statut mission</span>
              </div>
              <p className="font-semibold text-sm text-[#172033] dark:text-white">
                {primaryValid ? 'Réussie ✓' : 'En progression'}
              </p>
            </div>

            <div className="surface-elevated p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
                <Code2 className="w-4 h-4 text-[#2563EB]" />
                <span>Tentatives</span>
              </div>
              <p className="font-mono font-bold text-base text-[#172033] dark:text-white tabular-nums">
                {recordedAttempts}
              </p>
            </div>

            <div className="surface-elevated p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
                <FlaskConical className="w-4 h-4 text-[#0D9488]" />
                <span>Tests réussis</span>
              </div>
              <p className="font-mono font-bold text-base text-[#172033] dark:text-white tabular-nums">
                {passedCount} / {totalTests}
              </p>
            </div>

            <div className="surface-elevated p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
                <Clock className="w-4 h-4 text-[#2563EB]" />
                <span>Temps passé</span>
              </div>
              <p className="font-mono font-bold text-base text-[#172033] dark:text-white tabular-nums">
                {formatDuration(recordedDuration)}
              </p>
            </div>

            <div className="surface-elevated p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <span>Indices consultés</span>
              </div>
              <p className="font-mono font-bold text-sm text-[#172033] dark:text-white tabular-nums">
                {hintsLevels.length === 0
                  ? 'Aucun (0)'
                  : `${hintsLevels.length} (niv. ${hintsLevels.join(', ')})`}
              </p>
            </div>
          </div>

          {/* Évolution du code */}
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#172033] dark:text-white">
              Évolution de votre code
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#0B1528] border border-slate-800 p-4 space-y-2">
                <p className="text-xs font-mono text-slate-400">
                  {primaryAttempts.length > 0 ? 'Première tentative enregistrée' : 'Point de départ'}
                </p>
                <pre className="font-mono text-xs text-slate-200 overflow-x-auto leading-5">
                  {firstAttemptCode}
                </pre>
              </div>
              <div className="rounded-xl bg-[#0B1528] border border-teal-500/40 p-4 space-y-2">
                <p className="text-xs font-mono text-teal-300">Version finale soumise</p>
                <pre className="font-mono text-xs text-emerald-200 overflow-x-auto leading-5">
                  {code}
                </pre>
              </div>
            </div>
          </div>

          {/* Compétences & Recommandations */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="surface-elevated p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#172033] dark:text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#2563EB]" />
                <span>Compétences développées</span>
              </h3>
              <ul className="space-y-2 text-sm">
                {competencies.map((comp) => (
                  <li key={comp.label} className="flex items-center gap-2">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        comp.acquired
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                    <span
                      className={
                        comp.acquired
                          ? 'text-[#172033] dark:text-slate-100 font-medium'
                          : 'text-[#64748B] dark:text-slate-400'
                      }
                    >
                      {comp.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="surface-elevated p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#172033] dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0D9488]" />
                <span>Recommandations personnalisées</span>
              </h3>
              <ul className="space-y-2.5 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {recommendations.map((rec, idx) => (
                  <li key={idx}>• {rec}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Récapitulatif des réflexions enregistrées */}
          {answeredCount > 0 && (
            <div className="surface-elevated p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#172033] dark:text-white flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-[#2563EB]" />
                <span>Vos choix réflexifs enregistrés</span>
              </h3>
              <div className="grid md:grid-cols-2 gap-3 text-xs sm:text-sm">
                {REFLECTION_PROMPTS.map((p) => {
                  const ans = (reflections[p.key] || '').trim();
                  if (!ans) return null;
                  return (
                    <div key={p.key} className="p-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-slate-800 space-y-1">
                      <p className="font-medium text-[#172033] dark:text-slate-200">{p.question}</p>
                      <p className="text-[#64748B] dark:text-slate-400">{ans}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mot de clôture encourageant + CTA Comparaison */}
          <div className="surface-soft-teal p-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#172033] dark:text-slate-100 leading-relaxed max-w-2xl">
              <strong>Bravo pour cette démarche de chercheur !</strong> En formulant des hypothèses,
              en testant vos idées et en tirant parti des erreurs, vous avez construit votre propre
              compréhension de la boucle <code className="font-mono font-semibold">for</code>.
            </p>
            <button
              type="button"
              onClick={onProceedToComparison}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Comparer les trois expériences</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
