import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Target,
} from 'lucide-react';
import { api } from '../services/api';
import { useStyleTimer } from '../hooks/useStyleTimer';
import { formatDuration } from '../utils/formatDuration';
import type { LearnerState, Style1QuizQuestion } from '../types';
import { STYLE1_STEPS } from '../components/style1/style1Data';
import {
  Step1ProblemDiscovery,
  Step2LoopConcept,
} from '../components/style1/GreetingAndLoopStage';
import {
  Step3ForConcept,
  Step4SyntaxBreakdown,
} from '../components/style1/ForConceptAndSyntax';
import { Step5RangeNumberLineLab } from '../components/style1/RangeNumberLineLab';
import { Step6StepByStepSimulator } from '../components/style1/StepByStepSimulator';
import {
  Step7ExamplesExplorer,
  Step8FrequentErrors,
} from '../components/style1/ExamplesAndErrorsSection';
import { Step10Checkpoints } from '../components/style1/UnderstandingCheckpoints';

interface Style1DemoPageProps {
  learnerState: LearnerState;
  quizQuestions?: Style1QuizQuestion[];
  onStateUpdate: (state: LearnerState) => void;
  onDirtyChange: (dirty: boolean) => void;
  onNextStyle: () => void;
}

export function Style1DemoPage({
  learnerState,
  onStateUpdate,
  onDirtyChange,
  onNextStyle,
}: Style1DemoPageProps) {
  const existing = learnerState.styles['1'];
  const savedMeta = (existing?.metadata || {}) as {
    current_step?: number;
    highest_step?: number;
    completed_steps?: number[];
    tokens_explored?: string[];
    mini_checks?: Record<string, boolean>;
  };

  const clampStep = (val: number) => Math.max(1, Math.min(9, val));

  const [currentStep, setCurrentStep] = useState<number>(() => {
    if (existing?.completed) {
      return typeof savedMeta.current_step === 'number'
        ? clampStep(savedMeta.current_step)
        : 9;
    }
    return typeof savedMeta.current_step === 'number'
      ? clampStep(savedMeta.current_step)
      : 1;
  });

  const [highestStep, setHighestStep] = useState<number>(() => {
    if (existing?.completed) return 9;
    return typeof savedMeta.highest_step === 'number'
      ? clampStep(savedMeta.highest_step)
      : 1;
  });

  const [completedSteps, setCompletedSteps] = useState<number[]>(() => {
    if (Array.isArray(savedMeta.completed_steps) && savedMeta.completed_steps.length > 0) {
      return savedMeta.completed_steps;
    }
    return existing?.completed ? STYLE1_STEPS.map((s) => s.step) : [];
  });

  const [exploredTokens, setExploredTokens] = useState<string[]>(() =>
    Array.isArray(savedMeta.tokens_explored) && savedMeta.tokens_explored.length > 0
      ? savedMeta.tokens_explored
      : ['for']
  );

  const [miniChecks, setMiniChecks] = useState<Record<string, boolean>>(() =>
    savedMeta.mini_checks && typeof savedMeta.mini_checks === 'object'
      ? savedMeta.mini_checks
      : {}
  );

  const [completedScore, setCompletedScore] = useState<number | null>(null);
  const [submittingValidation, setSubmittingValidation] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [stepNotice, setStepNotice] = useState<string | null>(null);
  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  const isCompleted = Boolean(existing?.completed || completedScore !== null);

  const checkpointFnRef = useRef<(secs: number) => void>(() => {});
  const { elapsedSeconds, getDuration } = useStyleTimer({
    sessionKey: `${learnerState.learner.id}:${learnerState.session.id}:style1`,
    initialSeconds: existing?.duration_seconds ?? 0,
    isCompleted,
    onCheckpoint: (secs) => checkpointFnRef.current(secs),
  });

  useEffect(() => {
    onDirtyChange(!isCompleted && (currentStep > 1 || Object.keys(miniChecks).length > 0));
    return () => onDirtyChange(false);
  }, [isCompleted, currentStep, miniChecks, onDirtyChange]);

  const persistProgress = useCallback(
    async (next: {
      current_step: number;
      highest_step: number;
      completed_steps: number[];
      tokens_explored: string[];
      mini_checks: Record<string, boolean>;
      duration_seconds?: number;
    }) => {
      try {
        await api.saveStyle1Progress({
          learner_id: learnerState.learner.id,
          session_id: learnerState.session.id,
          ...next,
          duration_seconds:
            next.duration_seconds !== undefined ? next.duration_seconds : getDuration(),
        });
      } catch {
        // Ne bloque jamais la fluidité pédagogique si le réseau est occupé
      }
    },
    [learnerState.learner.id, learnerState.session.id, getDuration]
  );

  useEffect(() => {
    checkpointFnRef.current = (secs: number) => {
      if (isCompleted) return;
      void persistProgress({
        current_step: currentStep,
        highest_step: highestStep,
        completed_steps: completedSteps,
        tokens_explored: exploredTokens,
        mini_checks: miniChecks,
        duration_seconds: secs,
      });
    };
  }, [
    isCompleted,
    persistProgress,
    currentStep,
    highestStep,
    completedSteps,
    exploredTokens,
    miniChecks,
  ]);

  const scrollToTopOfLesson = () => {
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goToStep = (targetStep: number) => {
    const unlockedMax = isCompleted ? 9 : highestStep;
    if (targetStep < 1 || targetStep > unlockedMax) return;
    setStepNotice(null);
    setCurrentStep(targetStep);
    void persistProgress({
      current_step: targetStep,
      highest_step: unlockedMax,
      completed_steps: completedSteps,
      tokens_explored: exploredTokens,
      mini_checks: miniChecks,
    });
    scrollToTopOfLesson();
  };

  const handleNextStep = () => {
    if (currentStep === 9 && !isCompleted) {
      const challengeKeys = ['mq_1', 'mq_2', 'mq_3', 'mq_4', 'mq_5'];
      const allChecked = challengeKeys.every((k) =>
        Object.prototype.hasOwnProperty.call(miniChecks, k)
      );
      if (allChecked) {
        const results: Record<string, boolean> = {};
        for (const k of challengeKeys) results[k] = Boolean(miniChecks[k]);
        void handleCompleteViaChallenges(results);
        return;
      }
      setStepNotice(
        'Vérifiez d’abord les 5 défis ci-dessus pour valider votre bilan final du Style 1.'
      );
      return;
    }
    if (currentStep >= 9) return;

    setStepNotice(null);
    const nextStep = currentStep + 1;
    const nextCompleted = completedSteps.includes(currentStep)
      ? completedSteps
      : [...completedSteps, currentStep];
    const nextHighest = Math.max(highestStep, nextStep);

    setCompletedSteps(nextCompleted);
    setHighestStep(nextHighest);
    setCurrentStep(nextStep);

    void persistProgress({
      current_step: nextStep,
      highest_step: nextHighest,
      completed_steps: nextCompleted,
      tokens_explored: exploredTokens,
      mini_checks: miniChecks,
    });
    scrollToTopOfLesson();
  };

  const handlePreviousStep = () => {
    if (currentStep <= 1) return;
    goToStep(currentStep - 1);
  };

  const handleExploreToken = (tokenKey: string) => {
    if (exploredTokens.includes(tokenKey)) return;
    const nextTokens = [...exploredTokens, tokenKey];
    setExploredTokens(nextTokens);
    void persistProgress({
      current_step: currentStep,
      highest_step: highestStep,
      completed_steps: completedSteps,
      tokens_explored: nextTokens,
      mini_checks: miniChecks,
    });
  };

  const handleMiniCheckUpdate = (questionId: string, isCorrect: boolean) => {
    const nextChecks = { ...miniChecks, [questionId]: isCorrect };
    setMiniChecks(nextChecks);
    void persistProgress({
      current_step: currentStep,
      highest_step: highestStep,
      completed_steps: completedSteps,
      tokens_explored: exploredTokens,
      mini_checks: nextChecks,
    });
  };

  const handleCompleteViaChallenges = async (challengeResults: Record<string, boolean>) => {
    setValidationError(null);
    setStepNotice(null);
    setSubmittingValidation(true);
    const durationSeconds = Math.max(1, getDuration());
    const nextCompleted = Array.from(new Set([...completedSteps, 9]));

    try {
      await persistProgress({
        current_step: 9,
        highest_step: 9,
        completed_steps: nextCompleted,
        tokens_explored: exploredTokens,
        mini_checks: { ...miniChecks, ...challengeResults },
        duration_seconds: durationSeconds,
      });

      const res = await api.completeStyle1({
        learner_id: learnerState.learner.id,
        session_id: learnerState.session.id,
        challenge_results: challengeResults,
        duration_seconds: durationSeconds,
        tokens_explored: exploredTokens,
      });

      setCompletedScore(res.score);
      setHighestStep(9);
      setCompletedSteps(nextCompleted);
      setCurrentStep(9);
      onStateUpdate(res.state);
      onDirtyChange(false);
      scrollToTopOfLesson();
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSubmittingValidation(false);
    }
  };

  const activeStepMeta =
    STYLE1_STEPS.find((s) => s.step === currentStep) || STYLE1_STEPS[0];
  const unlockedMax = isCompleted ? 9 : highestStep;
  const progressPercent = Math.round((currentStep / STYLE1_STEPS.length) * 100);

  return (
    <div ref={topAnchorRef} className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* En-tête pédagogique */}
      <header className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs sm:text-sm font-mono font-semibold text-[#2563EB] dark:text-blue-400">
              Style didactique 1 · Démonstration magistrale progressive
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#172033] dark:text-white">
              Maîtriser la boucle <code className="font-mono text-[#2563EB] dark:text-blue-400">for</code> en Python — depuis zéro
            </h1>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
              Un cours interactif en 9 étapes guidées : partez d’une situation concrète du quotidien,
              observez chaque mécanisme visuellement, simulez l’exécution pas à pas et vérifiez votre
              compréhension avant de passer au Style 2.
            </p>
          </div>

          <div className="surface-elevated px-4 py-3 space-y-1 min-w-[205px]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
              <BookOpen className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
              <span>Progression du cours</span>
            </div>
            <p className="font-mono text-lg font-bold text-[#172033] dark:text-white tabular-nums">
              Étape {currentStep} / {STYLE1_STEPS.length} · {progressPercent}%
            </p>
            <p className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#0D9488] dark:text-teal-400" />
              <span>Temps actif : {formatDuration(elapsedSeconds)}</span>
            </p>
          </div>
        </div>

        {/* Barre de progression globale */}
        <div
          className="w-full h-2.5 rounded-full bg-[#E2E8F0] dark:bg-slate-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progression dans le cours Démonstration magistrale"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#0D9488] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Rail des 9 étapes */}
        <nav
          aria-label="Étapes du cours Démonstration magistrale"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {STYLE1_STEPS.map((item) => {
            const isCurrent = item.step === currentStep;
            const isLocked = item.step > unlockedMax;
            const isStepDone = completedSteps.includes(item.step) || (isCompleted && item.step <= 9);

            return (
              <button
                key={item.step}
                type="button"
                disabled={isLocked}
                onClick={() => goToStep(item.step)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' && item.step < unlockedMax) {
                    e.preventDefault();
                    goToStep(item.step + 1);
                  } else if (e.key === 'ArrowLeft' && item.step > 1) {
                    e.preventDefault();
                    goToStep(item.step - 1);
                  }
                }}
                aria-current={isCurrent ? 'step' : undefined}
                className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  isCurrent
                    ? 'bg-[#EFF6FF] dark:bg-blue-950/70 border-[#2563EB] text-[#2563EB] dark:text-blue-300 font-semibold cursor-pointer'
                    : isLocked
                    ? 'bg-[#F8FAFC] dark:bg-slate-900/50 border-[#E2E8F0] dark:border-slate-800 text-[#94A3B8] dark:text-slate-600 cursor-not-allowed'
                    : isStepDone
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 hover:border-emerald-400 cursor-pointer'
                    : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-300 hover:border-[#94A3B8] cursor-pointer'
                }`}
              >
                {isLocked ? (
                  <Lock className="w-3 h-3 shrink-0" />
                ) : isStepDone && !isCurrent ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : null}
                <span className="tabular-nums">{item.shortTitle}</span>
              </button>
            );
          })}
        </nav>

        {/* Objectif de l'étape en cours */}
        <div className="surface-soft-blue p-4 sm:px-5 flex items-start gap-3">
          <Target className="w-5 h-5 text-[#2563EB] dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-300">
              Étape {activeStepMeta.step} · {activeStepMeta.title}
            </p>
            <p className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
              {activeStepMeta.objective}
            </p>
          </div>
        </div>
      </header>

      {/* Contenu dynamique de l'étape active */}
      <main className="animate-fade-in">
        {currentStep === 1 && (
          <Step1ProblemDiscovery
            problemChecked={Boolean(miniChecks.step1_micro)}
            onProblemChecked={() => handleMiniCheckUpdate('step1_micro', true)}
          />
        )}

        {currentStep === 2 && <Step2LoopConcept />}

        {currentStep === 3 && <Step3ForConcept />}

        {currentStep === 4 && (
          <Step4SyntaxBreakdown
            exploredTokens={exploredTokens}
            onExploreToken={handleExploreToken}
          />
        )}

        {currentStep === 5 && <Step5RangeNumberLineLab />}

        {currentStep === 6 && <Step6StepByStepSimulator />}

        {currentStep === 7 && <Step7ExamplesExplorer />}

        {currentStep === 8 && <Step8FrequentErrors />}

        {currentStep === 9 && (
          <Step10Checkpoints
            miniChecks={miniChecks}
            onMiniCheckUpdate={handleMiniCheckUpdate}
            officialCompleted={isCompleted}
            officialScore={completedScore ?? existing?.score}
            submittingValidation={submittingValidation}
            validationError={validationError}
            onCompleteStyle1={handleCompleteViaChallenges}
            onNextStyle={onNextStyle}
          />
        )}
      </main>

      {/* Barre de navigation inférieure */}
      <footer className="surface-card p-4 sm:p-5 space-y-3">
        {stepNotice && (
          <p className="text-xs sm:text-sm text-amber-700 dark:text-amber-300 font-medium">
            {stepNotice}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentStep === 1}
            onClick={handlePreviousStep}
            className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Étape précédente</span>
          </button>

          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 text-center">
            {currentStep < 9
              ? `À suivre : ${STYLE1_STEPS[currentStep].shortTitle} — ${STYLE1_STEPS[currentStep].summary}`
              : isCompleted
              ? 'Style 1 validé · Passez au Style 2 pour comparer les approches'
              : 'Complétez et validez les 5 défis ci-dessus pour passer au Style 2'}
          </p>

          {currentStep < 9 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Étape suivante</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : isCompleted ? (
            <button
              type="button"
              onClick={onNextStyle}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Passer au Style 2</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNextStep}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Valider le bilan final</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
