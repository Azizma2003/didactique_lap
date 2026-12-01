import { useCallback, useEffect, useState } from 'react';
import { LayoutShell } from './components/LayoutShell';
import { AssessmentPage } from './pages/AssessmentPage';
import { ComparisonPage } from './pages/ComparisonPage';
import { DiscoveryPage } from './pages/DiscoveryPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ReportPage } from './pages/ReportPage';
import { Style1DemoPage } from './pages/Style1DemoPage';
import { Style2GuidedPage } from './pages/Style2GuidedPage';
import { Style3AutonomousPage } from './pages/Style3AutonomousPage';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage';
import { api } from './services/api';
import type { CurriculumPayload, LearnerState, StageId } from './types';

const THEME_STORAGE_KEY = 'didactic_lab_theme';

const STAGE_ORDER: StageId[] = [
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

function getInitialStageFromUrl(): StageId {
  if (typeof window === 'undefined') return 'landing';
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname === '/enseignant') {
    return 'teacher';
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('join') === 'student') {
    return 'onboarding';
  }
  return 'landing';
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignorer si localStorage est indisponible
    }
  }, [isDark]);

  const [currentStage, setCurrentStage] = useState<StageId>(() => getInitialStageFromUrl());
  const [learnerState, setLearnerState] = useState<LearnerState | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumPayload | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [activityDirty, setActivityDirty] = useState(false);
  const [pendingModal, setPendingModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
  } | null>(null);

  const [bootError, setBootError] = useState<string | null>(null);

  // Chargement du programme pédagogique
  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const curr = await api.getCurriculum();
        if (active) setCurriculum(curr);
      } catch (err) {
        if (active) {
          setBootError(err instanceof Error ? err.message : 'Impossible de joindre le serveur pédagogique.');
        }
      } finally {
        if (active) setInitializing(false);
      }
    }
    boot();
    return () => {
      active = false;
    };
  }, []);

  // Synchronisation avec le bouton Précédent/Suivant du navigateur (pour /enseignant et ?join=student)
  useEffect(() => {
    const onPopState = () => {
      const next = getInitialStageFromUrl();
      setCurrentStage(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const commitNavigation = useCallback(
    async (target: StageId, markCurrentCompleted?: StageId) => {
      setCurrentStage(target);
      if (target !== 'teacher' && window.location.pathname === '/enseignant') {
        window.history.pushState({}, '', '/');
      } else if (target === 'teacher' && window.location.pathname !== '/enseignant') {
        window.history.pushState({}, '', '/enseignant');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (learnerState && target !== 'teacher' && target !== 'landing') {
        try {
          const updated = await api.updateSessionProgress(
            learnerState.session.id,
            target,
            markCurrentCompleted
          );
          setLearnerState(updated);
        } catch {
          // Non bloquant si la navigation locale a déjà eu lieu
        }
      }
    },
    [learnerState]
  );

  const navigateWithGuards = useCallback(
    (target: StageId) => {
      if (target === currentStage) return;

      if (target === 'landing' || target === 'teacher' || target === 'onboarding') {
        if (activityDirty) {
          setPendingModal({
            title: 'Quitter l’activité en cours ?',
            message:
              'Votre activité actuelle n’est pas encore validée. Voulez-vous vraiment la quitter maintenant ?',
            confirmLabel: 'Quitter cette étape',
            onConfirm: () => {
              setPendingModal(null);
              setActivityDirty(false);
              commitNavigation(target);
            },
            onCancel: () => setPendingModal(null),
          });
          return;
        }
        commitNavigation(target);
        return;
      }

      if (!learnerState) {
        if (target === 'comparison') {
          commitNavigation('comparison');
          return;
        }
        setPendingModal({
          title: 'Connexion étudiante requise',
          message:
            'Pour sauvegarder votre progression, renseignez votre nom de famille, votre nom personnel et votre mot de passe.',
          confirmLabel: 'Aller à l’inscription étudiante',
          onConfirm: () => {
            setPendingModal(null);
            commitNavigation('onboarding');
          },
          onCancel: () => setPendingModal(null),
        });
        return;
      }

      const completed = learnerState.session.completed_stages;
      const targetIdx = STAGE_ORDER.indexOf(target);
      const prevStage = targetIdx > 0 ? STAGE_ORDER[targetIdx - 1] : null;
      const isUnlocked =
        completed.includes(target) ||
        learnerState.session.current_stage === target ||
        (prevStage ? completed.includes(prevStage) : true);

      if (!isUnlocked && target !== 'comparison') {
        setPendingModal({
          title: 'Étape antérieure non terminée',
          message:
            "Le parcours DIDACTIC LAB est conçu de manière séquentielle afin de vivre chaque style dans l'ordre. Souhaitez-vous tout de même accéder directement à cette étape ?",
          confirmLabel: 'Accéder quand même',
          onConfirm: () => {
            setPendingModal(null);
            setActivityDirty(false);
            commitNavigation(target);
          },
          onCancel: () => setPendingModal(null),
        });
        return;
      }

      if (activityDirty) {
        setPendingModal({
          title: 'Activité non finalisée',
          message:
            'Vous n’avez pas encore validé la fin de cette étape. Souhaitez-vous poursuivre vers une autre page ?',
          confirmLabel: 'Continuer',
          onConfirm: () => {
            setPendingModal(null);
            setActivityDirty(false);
            commitNavigation(target);
          },
          onCancel: () => setPendingModal(null),
        });
        return;
      }

      commitNavigation(target);
    },
    [activityDirty, commitNavigation, currentStage, learnerState]
  );

  const handleAuthenticateStudent = async (payload: {
    mode: 'register' | 'login';
    first_name: string;
    last_name: string;
    password: string;
  }) => {
    const state = await api.authenticateStudent(payload);
    setLearnerState(state);
    const resumeTarget =
      state.resumed && state.session.current_stage && state.session.current_stage !== 'onboarding'
        ? state.session.current_stage
        : 'discovery';
    setCurrentStage(resumeTarget);
    if (window.location.search.includes('join=student')) {
      window.history.replaceState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogoutLearner = () => {
    api.setLearnerToken(null);
    setLearnerState(null);
    setActivityDirty(false);
    setCurrentStage('onboarding');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#0B1120] flex items-center justify-center text-[#64748B] dark:text-slate-300 text-sm">
        Chargement de la plateforme DIDACTIC LAB...
      </div>
    );
  }

  return (
    <LayoutShell
      currentStage={currentStage}
      learnerState={learnerState}
      isDark={isDark}
      onToggleTheme={() => setIsDark((prev) => !prev)}
      onNavigate={navigateWithGuards}
      onLogoutLearner={handleLogoutLearner}
      pendingModal={pendingModal}
    >
      {bootError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="surface-card p-4 border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 flex flex-wrap items-center justify-between gap-3 text-sm text-rose-800 dark:text-rose-200">
            <span>{bootError}</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-secondary px-3 py-1.5 rounded-lg text-xs cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        </div>
      )}
      {currentStage === 'landing' && (
        <LandingPage
          isDark={isDark}
          hasActiveLearner={Boolean(learnerState)}
          learnerName={learnerState?.learner.display_name}
          onStartJourney={() =>
            navigateWithGuards(learnerState ? learnerState.session.current_stage : 'onboarding')
          }
          onDiscoverPlatform={() => {
            const el = document.getElementById('platform-presentation');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onNavigate={navigateWithGuards}
        />
      )}

      {currentStage === 'onboarding' && (
        <OnboardingPage
          learnerState={learnerState}
          onAuthenticateStudent={handleAuthenticateStudent}
          onContinueExisting={() => {
            if (learnerState) {
              const target =
                learnerState.session.current_stage === 'onboarding'
                  ? 'discovery'
                  : learnerState.session.current_stage;
              commitNavigation(target);
            }
          }}
          onLogoutLearner={handleLogoutLearner}
        />
      )}

      {currentStage === 'discovery' && learnerState && (
        <DiscoveryPage
          learnerState={learnerState}
          onStateUpdate={setLearnerState}
          onProceedToStyle1={() => commitNavigation('style_1', 'discovery')}
        />
      )}

      {currentStage === 'style_1' && learnerState && curriculum && (
        <Style1DemoPage
          learnerState={learnerState}
          quizQuestions={curriculum.style_1_quiz}
          onStateUpdate={setLearnerState}
          onDirtyChange={setActivityDirty}
          onNextStyle={() => commitNavigation('style_2', 'style_1')}
        />
      )}

      {currentStage === 'style_2' && learnerState && curriculum && (
        <Style2GuidedPage
          learnerState={learnerState}
          questions={curriculum.style_2_questions}
          onStateUpdate={setLearnerState}
          onDirtyChange={setActivityDirty}
          onNextStyle={() => commitNavigation('style_3', 'style_2')}
        />
      )}

      {currentStage === 'style_3' && learnerState && (
        <Style3AutonomousPage
          learnerState={learnerState}
          onStateUpdate={setLearnerState}
          onDirtyChange={setActivityDirty}
          onProceedToComparison={() => commitNavigation('comparison', 'style_3')}
        />
      )}

      {currentStage === 'comparison' && (
        <ComparisonPage
          isDark={isDark}
          learnerState={learnerState}
          onProceedToAssessment={() => commitNavigation('assessment', 'comparison')}
        />
      )}

      {currentStage === 'assessment' && learnerState && curriculum && (
        <AssessmentPage
          learnerState={learnerState}
          questions={curriculum.final_assessment}
          onStateUpdate={setLearnerState}
          onDirtyChange={setActivityDirty}
          onProceedToFeedback={() => commitNavigation('feedback', 'assessment')}
        />
      )}

      {currentStage === 'feedback' && learnerState && (
        <FeedbackPage
          learnerState={learnerState}
          onStateUpdate={setLearnerState}
          onProceedToReport={() => commitNavigation('report', 'feedback')}
        />
      )}

      {currentStage === 'report' && learnerState && (
        <ReportPage isDark={isDark} learnerState={learnerState} onStateUpdate={setLearnerState} />
      )}

      {currentStage === 'teacher' && <TeacherDashboardPage isDark={isDark} />}
    </LayoutShell>
  );
}
