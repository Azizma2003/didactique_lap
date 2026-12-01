import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  FlaskConical,
  MessageSquareText,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../services/api';
import { useStyleTimer } from '../hooks/useStyleTimer';
import type {
  LearnerState,
  Style3Attempt,
  Style3LabValidationResult,
} from '../types';
import { CodingLabWorkspace } from '../components/style3/CodingLabWorkspace';
import { MissionExplorationPanel } from '../components/style3/MissionExplorationPanel';
import { ReflectionAndPersonalReport } from '../components/style3/ReflectionAndPersonalReport';
import { ResourcesDrawer } from '../components/style3/ResourcesDrawer';
import { VisualizerAndSecondaryLab } from '../components/style3/VisualizerAndSecondaryLab';
import {
  PRIMARY_STARTER_CODE,
  SECONDARY_STARTER_CODE,
} from '../components/style3/style3Data';

interface Style3AutonomousPageProps {
  learnerState: LearnerState;
  onStateUpdate: (state: LearnerState) => void;
  onDirtyChange: (dirty: boolean) => void;
  onProceedToComparison: () => void;
}

type WorkspaceTab = 'mission' | 'lab' | 'visualizer' | 'reflection';

export function Style3AutonomousPage({
  learnerState,
  onStateUpdate,
  onDirtyChange,
  onProceedToComparison,
}: Style3AutonomousPageProps) {
  const existing = learnerState.styles['3'];
  const savedMeta = (existing?.metadata || {}) as Record<string, unknown>;

  const initialReflections = (() => {
    if (savedMeta.reflections && typeof savedMeta.reflections === 'object') {
      return savedMeta.reflections as Record<string, string>;
    }
    try {
      const parsed = existing?.reflection_text ? JSON.parse(existing.reflection_text) : {};
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
    } catch {
      return {};
    }
  })();

  const initialTab: WorkspaceTab = (() => {
    const t = savedMeta.active_tab;
    if (t === 'mission' || t === 'lab' || t === 'visualizer' || t === 'reflection') {
      return t;
    }
    return 'mission';
  })();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [resourcesOpen, setResourcesOpen] = useState<boolean>(false);

  // Phases 1 & 2
  const [planText, setPlanText] = useState<string>(
    typeof savedMeta.plan_text === 'string' ? savedMeta.plan_text : ''
  );
  const [hypothesisText, setHypothesisText] = useState<string>(
    typeof savedMeta.hypothesis_text === 'string' ? savedMeta.hypothesis_text : ''
  );

  // Phases 3 - 7 (Mission principale)
  const [code, setCode] = useState<string>(
    typeof savedMeta.code === 'string' && savedMeta.code.trim().length > 0
      ? savedMeta.code
      : PRIMARY_STARTER_CODE
  );
  const [testN, setTestN] = useState<number>(5);
  const [running, setRunning] = useState<boolean>(false);
  const [validation, setValidation] = useState<Style3LabValidationResult | null>(null);
  const [labError, setLabError] = useState<string | null>(null);
  const [hintsLevels, setHintsLevels] = useState<number[]>(
    Array.isArray(savedMeta.hints_levels)
      ? savedMeta.hints_levels.filter((n): n is number => typeof n === 'number')
      : []
  );
  const [attempts, setAttempts] = useState<Style3Attempt[]>(
    learnerState.style_3_attempts || []
  );

  // Phase 9 (Défi secondaire)
  const [secondaryCode, setSecondaryCode] = useState<string>(
    typeof savedMeta.secondary_code === 'string' && savedMeta.secondary_code.trim().length > 0
      ? savedMeta.secondary_code
      : SECONDARY_STARTER_CODE
  );
  const [secondaryTestN, setSecondaryTestN] = useState<number>(10);
  const [secondaryRunning, setSecondaryRunning] = useState<boolean>(false);
  const [secondaryValidation, setSecondaryValidation] =
    useState<Style3LabValidationResult | null>(null);
  const [secondaryError, setSecondaryError] = useState<string | null>(null);

  // Phases 10 & 11
  const [reflections, setReflections] = useState<Record<string, string>>(initialReflections);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  const isStyle3Completed = Boolean(existing?.completed);
  const checkpointFnRef = useRef<(secs: number) => void>(() => {});
  const didMountRef = useRef<boolean>(false);

  const { elapsedSeconds, getDuration: getCurrentDuration } = useStyleTimer({
    sessionKey: `${learnerState.learner.id}:${learnerState.session.id}:style3`,
    initialSeconds: existing?.duration_seconds ?? 0,
    isCompleted: isStyle3Completed,
    onCheckpoint: (secs) => checkpointFnRef.current(secs),
  });

  // Synchronisation des tentatives si le state parent est rafraîchi
  useEffect(() => {
    if (learnerState.style_3_attempts) {
      setAttempts(learnerState.style_3_attempts);
    }
  }, [learnerState.style_3_attempts]);

  // Suivi des modifications non finalisées
  useEffect(() => {
    const hasProgress =
      planText.trim().length > 0 ||
      hypothesisText.trim().length > 0 ||
      code !== PRIMARY_STARTER_CODE ||
      Object.values(reflections).some((v) => v.trim().length > 0);
    onDirtyChange(!existing?.completed && hasProgress);
    return () => onDirtyChange(false);
  }, [existing?.completed, planText, hypothesisText, code, reflections, onDirtyChange]);

  // Sauvegarde automatique en SQLite (debounced)
  const persistProgress = useCallback(
    async (override?: {
      active_tab?: WorkspaceTab;
      hints_levels?: number[];
      duration_seconds?: number;
    }) => {
      try {
        await api.saveStyle3Progress({
          learner_id: learnerState.learner.id,
          session_id: learnerState.session.id,
          plan_text: planText,
          hypothesis_text: hypothesisText,
          code,
          secondary_code: secondaryCode,
          hints_levels: override?.hints_levels ?? hintsLevels,
          hints_used: (override?.hints_levels ?? hintsLevels).length,
          duration_seconds:
            override?.duration_seconds !== undefined
              ? override.duration_seconds
              : getCurrentDuration(),
          reflections,
          active_tab: override?.active_tab ?? activeTab,
        });
      } catch {
        // Sauvegarde silencieuse non bloquante
      }
    },
    [
      learnerState.learner.id,
      learnerState.session.id,
      planText,
      hypothesisText,
      code,
      secondaryCode,
      hintsLevels,
      reflections,
      activeTab,
      getCurrentDuration,
    ]
  );

  useEffect(() => {
    checkpointFnRef.current = (secs: number) => {
      if (isStyle3Completed) return;
      void persistProgress({ duration_seconds: secs });
    };
  }, [isStyle3Completed, persistProgress]);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (isStyle3Completed) return;
    const timer = window.setTimeout(() => {
      void persistProgress();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isStyle3Completed, planText, hypothesisText, code, secondaryCode, reflections, persistProgress]);

  const handleTabChange = (nextTab: WorkspaceTab) => {
    setActiveTab(nextTab);
    void persistProgress({ active_tab: nextTab });
  };

  const handleRevealHint = (level: number) => {
    if (hintsLevels.includes(level)) return;
    const nextLevels = [...hintsLevels, level].sort((a, b) => a - b);
    setHintsLevels(nextLevels);
    void persistProgress({ hints_levels: nextLevels });
  };

  // Exécution / Tests de la mission principale (somme des carrés)
  const runPrimaryValidation = async (runSuite: boolean) => {
    setRunning(true);
    setLabError(null);
    try {
      const res = await api.validateStyle3Code({
        learner_id: learnerState.learner.id,
        session_id: learnerState.session.id,
        code,
        hint_used: hintsLevels.length > 0,
        mode: 'sum_squares',
        test_n: testN,
        run_suite: runSuite,
      });
      setValidation(res);
      if (res.attempts) {
        setAttempts(res.attempts);
      }
    } catch (err) {
      setLabError(err instanceof Error ? err.message : 'Erreur lors de la simulation AST.');
    } finally {
      setRunning(false);
    }
  };

  // Exécution / Tests du défi secondaire (somme des pairs)
  const runSecondaryValidation = async (runSuite: boolean) => {
    setSecondaryRunning(true);
    setSecondaryError(null);
    try {
      const res = await api.validateStyle3Code({
        learner_id: learnerState.learner.id,
        session_id: learnerState.session.id,
        code: secondaryCode,
        hint_used: false,
        mode: 'sum_even',
        test_n: secondaryTestN,
        run_suite: runSuite,
      });
      setSecondaryValidation(res);
      if (res.attempts) {
        setAttempts(res.attempts);
      }
    } catch (err) {
      setSecondaryError(
        err instanceof Error ? err.message : 'Erreur lors de la simulation AST du défi 2.'
      );
    } finally {
      setSecondaryRunning(false);
    }
  };

  // Finalisation & génération du bilan personnalisé (Phases 10 & 11)
  const handleCompleteStyle3 = async () => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await api.completeStyle3({
        learner_id: learnerState.learner.id,
        session_id: learnerState.session.id,
        mission: 'sum_squares',
        code,
        secondary_code: secondaryCode !== SECONDARY_STARTER_CODE ? secondaryCode : '',
        duration_seconds: Math.max(1, getCurrentDuration()),
        hints_used: hintsLevels.length,
        hints_levels: hintsLevels,
        solution_viewed: false,
        plan_text: planText,
        hypothesis_text: hypothesisText,
        reflections,
      });
      setValidation(res.validation);
      if (res.secondary_validation) {
        setSecondaryValidation(res.secondary_validation);
      }
      onStateUpdate(res.state);
      onDirtyChange(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.');
    } finally {
      setSubmitting(false);
    }
  };

  const primaryValid = Boolean(validation?.valid ?? savedMeta.valid);
  const secondaryValid = Boolean(secondaryValidation?.valid ?? savedMeta.secondary_valid);

  const tabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof Compass;
    done?: boolean;
  }> = [
    {
      id: 'mission',
      label: '1. Mission & Exploration',
      icon: Compass,
      done: planText.trim().length > 0 && hypothesisText.trim().length > 0,
    },
    {
      id: 'lab',
      label: '2. Laboratoire de Code',
      icon: Code2,
      done: primaryValid,
    },
    {
      id: 'visualizer',
      label: '3. Visualisation & Défi 2',
      icon: FlaskConical,
      done: secondaryValid,
    },
    {
      id: 'reflection',
      label: '4. Réflexion & Bilan',
      icon: MessageSquareText,
      done: Boolean(existing?.completed),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* En-tête du laboratoire de recherche autonome */}
      <header className="grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
            <span>Style didactique 3</span>
            <span>·</span>
            <span>Laboratoire de résolution autonome</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white tracking-tight">
            Recherche autonome — Résoudre par l’expérimentation
          </h1>

          <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed max-w-2xl">
            Ici, aucun cours préalable ni étape imposée : observez le problème, formulez vos
            propres hypothèses, testez vos idées dans l’éditeur Python sécurisé et consultez les
            ressources uniquement quand vous en ressentez le besoin.
          </p>
        </div>

        <div className="lg:col-span-4">
          <div className="surface-card overflow-hidden h-36 sm:h-44">
            {!imgFailed ? (
              <img
                src="/src/assets/images/style_auto_light_1795220778018.jpg"
                alt="Environnement de laboratoire algorithmique autonome"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#EFF6FF] dark:bg-slate-900">
                <Sparkles className="w-8 h-8 text-[#2563EB] dark:text-blue-400" />
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Barre de navigation libre (non linéaire) + Bouton Ressources Python */}
      <nav
        aria-label="Navigation libre du laboratoire autonome"
        className="surface-card p-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'bg-[#F7F9FC] dark:bg-slate-900 text-[#172033] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.done && (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active ? 'text-teal-200' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setResourcesOpen(true)}
          className="btn-secondary px-4 py-2.5 rounded-xl text-xs sm:text-sm border-[#0D9488]/40 text-[#0D9488] dark:text-teal-300 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>Ressources Python</span>
        </button>
      </nav>

      {/* Contenu actif selon l'onglet librement choisi */}
      {activeTab === 'mission' && (
        <MissionExplorationPanel
          planText={planText}
          hypothesisText={hypothesisText}
          onPlanChange={setPlanText}
          onHypothesisChange={setHypothesisText}
          onGoToEditor={() => handleTabChange('lab')}
        />
      )}

      {activeTab === 'lab' && (
        <CodingLabWorkspace
          code={code}
          onCodeChange={setCode}
          testN={testN}
          onTestNChange={setTestN}
          running={running}
          validation={validation}
          error={labError}
          hintsLevels={hintsLevels}
          onRevealHint={handleRevealHint}
          attempts={attempts}
          onRunSingle={() => void runPrimaryValidation(false)}
          onRunTests={() => void runPrimaryValidation(true)}
          onOpenResources={() => setResourcesOpen(true)}
          onGoToVisualizer={() => handleTabChange('visualizer')}
        />
      )}

      {activeTab === 'visualizer' && (
        <VisualizerAndSecondaryLab
          primaryValidation={validation}
          primaryValid={primaryValid}
          hintsUsedCount={hintsLevels.length}
          secondaryCode={secondaryCode}
          onSecondaryCodeChange={setSecondaryCode}
          secondaryTestN={secondaryTestN}
          onSecondaryTestNChange={setSecondaryTestN}
          secondaryRunning={secondaryRunning}
          secondaryValidation={secondaryValidation}
          secondaryError={secondaryError}
          onRunSecondarySingle={() => void runSecondaryValidation(false)}
          onRunSecondaryTests={() => void runSecondaryValidation(true)}
          onOpenResources={() => setResourcesOpen(true)}
          onGoToReflection={() => handleTabChange('reflection')}
        />
      )}

      {activeTab === 'reflection' && (
        <ReflectionAndPersonalReport
          reflections={reflections}
          onReflectionChange={(key, val) =>
            setReflections((prev) => ({ ...prev, [key]: val }))
          }
          submitting={submitting}
          submitError={submitError}
          onCompleteStyle3={() => void handleCompleteStyle3()}
          existingStyle3={existing}
          attempts={attempts}
          code={code}
          secondaryCode={secondaryCode}
          hintsLevels={hintsLevels}
          durationSeconds={
            isStyle3Completed ? existing?.duration_seconds ?? elapsedSeconds : elapsedSeconds
          }
          validation={validation}
          secondaryValidation={secondaryValidation}
          onProceedToComparison={onProceedToComparison}
        />
      )}

      {/* Tiroir / Modale de ressources Python à la demande */}
      <ResourcesDrawer open={resourcesOpen} onClose={() => setResourcesOpen(false)} />
    </div>
  );
}
