import React from 'react';
import {
  Check,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Lock,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import type { LearnerState, StageId } from '../types';

export interface StepDef {
  id: StageId;
  label: string;
  shortLabel: string;
}

export const JOURNEY_STEPS: StepDef[] = [
  { id: 'landing', label: 'Accueil', shortLabel: 'Accueil' },
  { id: 'discovery', label: 'Découverte', shortLabel: 'Découverte' },
  { id: 'style_1', label: 'Style 1', shortLabel: 'Style 1' },
  { id: 'style_2', label: 'Style 2', shortLabel: 'Style 2' },
  { id: 'style_3', label: 'Style 3', shortLabel: 'Style 3' },
  { id: 'comparison', label: 'Comparaison', shortLabel: 'Comparaison' },
  { id: 'assessment', label: 'Évaluation', shortLabel: 'Évaluation' },
  { id: 'feedback', label: 'Expérience', shortLabel: 'Expérience' },
  { id: 'report', label: 'Bilan', shortLabel: 'Bilan' },
];

interface LayoutShellProps {
  currentStage: StageId;
  learnerState: LearnerState | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (stage: StageId) => void;
  onLogoutLearner?: () => void;
  children: React.ReactNode;
  pendingModal: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
  } | null;
}

export function LayoutShell({
  currentStage,
  learnerState,
  isDark,
  onToggleTheme,
  onNavigate,
  onLogoutLearner,
  children,
  pendingModal,
}: LayoutShellProps) {
  const completedStages = learnerState?.session.completed_stages || [];
  const isTeacherRoute = currentStage === 'teacher';
  const showStepper = currentStage !== 'landing' && !isTeacherRoute;

  const requiredForProgress = [
    'onboarding',
    'discovery',
    'style_1',
    'style_2',
    'style_3',
    'comparison',
    'assessment',
    'feedback',
    'report',
  ];
  const completedCount = requiredForProgress.filter((s) => completedStages.includes(s)).length;
  const progressPct = Math.round((completedCount / requiredForProgress.length) * 100);

  const orderedPlayable: StageId[] = [
    'landing',
    'onboarding',
    'discovery',
    'style_1',
    'style_2',
    'style_3',
    'comparison',
    'assessment',
    'feedback',
    'report',
  ];
  const currentIdx = orderedPlayable.indexOf(currentStage);
  const prevStage = currentIdx > 0 ? orderedPlayable[currentIdx - 1] : null;
  const nextStage =
    currentIdx >= 0 && currentIdx < orderedPlayable.length - 1
      ? orderedPlayable[currentIdx + 1]
      : null;

  const isStageAccessible = (stageId: StageId): boolean => {
    if (stageId === 'landing' || stageId === 'onboarding') return true;
    if (!learnerState) return false;
    if (completedStages.includes(stageId)) return true;
    if (learnerState.session.current_stage === stageId) return true;
    const idx = orderedPlayable.indexOf(stageId);
    const prev = idx > 0 ? orderedPlayable[idx - 1] : null;
    return prev ? completedStages.includes(prev) : true;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#172033] dark:bg-[#0B1120] dark:text-[#F1F5F9] transition-colors duration-200">
      {/* Top Bar Contract: 3 zones strictes séparées par gap-8 */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="font-display text-lg font-bold tracking-tight text-[#172033] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2.5"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="24" height="24" rx="6" className="fill-[#2563EB]" />
              <path
                d="M7 9.5C7 8.11929 8.11929 7 9.5 7H14.5C15.8807 7 17 8.11929 17 9.5V11.5M17 14.5C17 15.8807 15.8807 17 14.5 17H9.5C8.11929 17 7 15.8807 7 14.5V12.5"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="1.75" className="fill-[#5EEAD4]" />
            </svg>
            <span>DIDACTIC LAB</span>
          </button>

          {/* Zone 2: Navigation étudiante (aucun lien enseignant visible) */}
          {isTeacherRoute ? (
            <div className="hidden md:flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-blue-400">
              <Lock className="w-3.5 h-3.5" />
              <span>Espace privé réservé à l'enseignant</span>
            </div>
          ) : (
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B] dark:text-slate-300">
              <button
                type="button"
                onClick={() => onNavigate('landing')}
                className={`hover:text-[#172033] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentStage === 'landing'
                    ? 'text-[#2563EB] dark:text-blue-400 font-semibold underline underline-offset-8 decoration-[#2563EB] decoration-2'
                    : ''
                }`}
              >
                Accueil
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate(learnerState ? learnerState.session.current_stage : 'onboarding')
                }
                className={`hover:text-[#172033] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showStepper
                    ? 'text-[#2563EB] dark:text-blue-400 font-semibold underline underline-offset-8 decoration-[#2563EB] decoration-2'
                    : ''
                }`}
              >
                Parcours
              </button>
              <button
                type="button"
                onClick={() => onNavigate('comparison')}
                className={`hover:text-[#172033] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentStage === 'comparison'
                    ? 'text-[#2563EB] dark:text-blue-400 font-semibold underline underline-offset-8 decoration-[#2563EB] decoration-2'
                    : ''
                }`}
              >
                Comparaison
              </button>
            </nav>
          )}

          {/* Zone 3: 1 action primaire */}
          <div className="flex items-center shrink-0">
            {isTeacherRoute ? (
              <button
                type="button"
                onClick={() => onNavigate('landing')}
                className="btn-secondary px-4 py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                Vue étudiant
              </button>
            ) : learnerState ? (
              <button
                type="button"
                onClick={() => onNavigate(learnerState.session.current_stage)}
                className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                {learnerState.learner.display_name} · {progressPct}%
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                Espace étudiant
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Stepper visible du parcours */}
      {showStepper && (
        <div className="border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#11192C] no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-2.5 text-xs text-[#64748B] dark:text-slate-400">
              <div className="flex items-center gap-3">
                <span>
                  Parcours d'apprentissage <span aria-hidden="true">·</span>{' '}
                  {learnerState
                    ? `Étudiant : ${learnerState.learner.display_name}`
                    : 'Connexion étudiante requise'}
                </span>
                {learnerState && onLogoutLearner && (
                  <button
                    type="button"
                    onClick={onLogoutLearner}
                    className="inline-flex items-center gap-1 text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    title="Se déconnecter de ce compte étudiant"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Déconnexion</span>
                  </button>
                )}
              </div>
              <span className="font-mono tabular-nums font-semibold text-[#0D9488] dark:text-teal-400">
                {progressPct}% complété
              </span>
            </div>

            <div className="w-full h-2 bg-[#E2E8F0] dark:bg-slate-800 rounded-full overflow-hidden mb-3">
              <div
                className="h-full bg-gradient-to-r from-[#2563EB] to-[#0D9488] transition-all duration-300 rounded-full"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {JOURNEY_STEPS.map((step, idx) => {
                const isDone = completedStages.includes(step.id);
                const isCurrent = currentStage === step.id;
                const accessible = isStageAccessible(step.id);
                return (
                  <React.Fragment key={step.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(step.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 border border-[#2563EB]/30 font-semibold'
                          : isDone
                          ? 'text-[#0D9488] dark:text-teal-300 hover:bg-[#F0FDFA] dark:hover:bg-teal-950/30'
                          : accessible
                          ? 'text-[#172033] dark:text-slate-300 hover:bg-[#F1F5F9] dark:hover:bg-slate-800'
                          : 'text-[#94A3B8] dark:text-slate-500 hover:text-[#64748B]'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-3.5 h-3.5 text-[#0D9488] dark:text-teal-400 shrink-0" />
                      ) : !accessible ? (
                        <Lock className="w-3 h-3 text-[#94A3B8] dark:text-slate-500 shrink-0" />
                      ) : (
                        <span className="font-mono text-[11px] opacity-75">{idx + 1}.</span>
                      )}
                      <span>{step.shortLabel}</span>
                    </button>
                    {idx < JOURNEY_STEPS.length - 1 && (
                      <span
                        className="text-[#CBD5E1] dark:text-slate-600 text-xs select-none"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Navigation mobile compacte (strictement étudiante) */}
      {!isTeacherRoute && (
        <div className="md:hidden border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] px-4 py-2 flex items-center justify-between gap-2 text-xs font-medium text-[#64748B] dark:text-slate-300 overflow-x-auto no-print">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className={`whitespace-nowrap py-1.5 px-2.5 rounded-lg ${
              currentStage === 'landing' ? 'bg-[#EFF6FF] text-[#2563EB]' : ''
            }`}
          >
            Accueil
          </button>
          <button
            type="button"
            onClick={() =>
              onNavigate(learnerState ? learnerState.session.current_stage : 'onboarding')
            }
            className={`whitespace-nowrap py-1.5 px-2.5 rounded-lg ${
              showStepper ? 'bg-[#EFF6FF] text-[#2563EB]' : ''
            }`}
          >
            Parcours
          </button>
          <button
            type="button"
            onClick={() => onNavigate('comparison')}
            className={`whitespace-nowrap py-1.5 px-2.5 rounded-lg ${
              currentStage === 'comparison' ? 'bg-[#EFF6FF] text-[#2563EB]' : ''
            }`}
          >
            Comparaison
          </button>
        </div>
      )}

      {/* Contenu principal */}
      <main className="flex-1 animate-fade-in">{children}</main>

      {/* Barre Précédent / Suivant pendant le parcours */}
      {showStepper && (
        <div className="border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#11192C] py-4 no-print">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
            {prevStage ? (
              <button
                type="button"
                onClick={() => onNavigate(prevStage)}
                className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Étape précédente
              </button>
            ) : (
              <div />
            )}

            {nextStage && (
              <button
                type="button"
                onClick={() => onNavigate(nextStage)}
                className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                Étape suivante
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Footer professionnel (aucun lien enseignant exposé aux étudiants) */}
      <footer className="border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] py-9 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-sm text-[#64748B] dark:text-slate-400">
          <div>
            <p className="font-display font-bold text-[#172033] dark:text-white">DIDACTIC LAB</p>
            <p className="mt-1 text-xs sm:text-sm">
              Learn differently. Understand deeply. · Recherche Master sur les styles didactiques en
              algorithmique
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Accueil
            </button>
            <button
              type="button"
              onClick={() => onNavigate('onboarding')}
              className="hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Rejoindre (Étudiant)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Comparaison des styles
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="btn-secondary px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#2563EB]" />}
              <span>{isDark ? 'Mode clair' : 'Mode sombre'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Modale de confirmation */}
      {pendingModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="surface-card max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
                  {pendingModal.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                  {pendingModal.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={pendingModal.onCancel}
                className="btn-secondary px-4 py-2 rounded-xl text-sm cursor-pointer"
              >
                Rester ici
              </button>
              <button
                type="button"
                onClick={pendingModal.onConfirm}
                className="btn-primary px-4 py-2 rounded-xl text-sm cursor-pointer"
              >
                {pendingModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
