import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Compass,
  HelpCircle,
  Lightbulb,
  MessageCircleQuestion,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import { useStyleTimer } from '../hooks/useStyleTimer';
import type { LearnerState, Style2Question, Style2StepEvaluation } from '../types';
import { DiscoverySynthesisReport } from '../components/style2/DiscoverySynthesisReport';
import { GuidedVisualStage } from '../components/style2/GuidedVisualStage';
import { SOCRATIC_STEPS } from '../components/style2/style2SocraticData';

interface Style2GuidedPageProps {
  learnerState: LearnerState;
  questions?: Style2Question[];
  onStateUpdate: (state: LearnerState) => void;
  onDirtyChange: (dirty: boolean) => void;
  onNextStyle: () => void;
}

const DEFAULT_ORDER_PB2 = [
  'Arrêter l’exécution une fois les 5 tours terminés',
  'Écrire l’instruction à répéter',
  'Laisser l’ordinateur exécuter les tours automatiquement',
  'Définir le nombre de répétitions (5)',
];

const DEFAULT_ORDER_PB3 = [
  '    somme = somme + i',
  'print(somme)',
  'somme = 0',
  'for i in range(1, 6):',
];

export function Style2GuidedPage({
  learnerState,
  onStateUpdate,
  onDirtyChange,
  onNextStyle,
}: Style2GuidedPageProps) {
  const existing = learnerState.styles['2'];
  const savedMeta = (existing?.metadata || {}) as Record<string, unknown>;
  const isSocraticMeta = savedMeta.mode === 'socratic_journey';

  const validStepIds = useMemo(() => new Set(SOCRATIC_STEPS.map((s) => s.id)), []);

  // Reconstituer les étapes validées depuis SQLite
  const initialSolvedIds = useMemo(() => {
    const ids = new Set<string>();
    if (isSocraticMeta && Array.isArray(savedMeta.completed_step_ids)) {
      for (const id of savedMeta.completed_step_ids) {
        if (typeof id === 'string' && validStepIds.has(id)) ids.add(id);
      }
    }
    for (const att of learnerState.style_2_attempts) {
      if (att.is_correct === 1 && att.question_key.startsWith('s2_')) {
        const sid = att.question_key.replace(/^s2_/, '');
        if (validStepIds.has(sid)) ids.add(sid);
      }
    }
    if (existing?.completed && ids.size === 0) {
      // Compatibilité si une ancienne session Style 2 était déjà marquée terminée
      SOCRATIC_STEPS.forEach((s) => ids.add(s.id));
    }
    return Array.from(ids);
  }, [existing?.completed, isSocraticMeta, learnerState.style_2_attempts, savedMeta.completed_step_ids, validStepIds]);

  const [solvedIds, setSolvedIds] = useState<string[]>(initialSolvedIds);

  const [currentIdx, setCurrentIdx] = useState<number>(() => {
    if (isSocraticMeta && typeof savedMeta.current_step_id === 'string') {
      const found = SOCRATIC_STEPS.findIndex((s) => s.id === savedMeta.current_step_id);
      if (found >= 0) return found;
    }
    const firstUnsolved = SOCRATIC_STEPS.findIndex((s) => !initialSolvedIds.includes(s.id));
    return firstUnsolved === -1 ? SOCRATIC_STEPS.length - 1 : firstUnsolved;
  });

  const [showSynthesis, setShowSynthesis] = useState<boolean>(Boolean(existing?.completed));
  const [hintsByStep, setHintsByStep] = useState<Record<string, number>>(() => {
    if (savedMeta.hints_by_step && typeof savedMeta.hints_by_step === 'object') {
      return savedMeta.hints_by_step as Record<string, number>;
    }
    return {};
  });
  const [reframedSteps, setReframedSteps] = useState<string[]>(() =>
    Array.isArray(savedMeta.reframed_steps)
      ? savedMeta.reframed_steps.filter((s): s is string => typeof s === 'string')
      : []
  );
  const [showReframePanel, setShowReframePanel] = useState<boolean>(false);

  // États des réponses par type d'interaction
  const [choiceVal, setChoiceVal] = useState<string>('');
  const [hypothesisStrategy, setHypothesisStrategy] = useState<string>('');
  const [hypothesisNote, setHypothesisNote] = useState<string>('');
  const [multiChoiceVals, setMultiChoiceVals] = useState<string[]>([]);
  const [orderList, setOrderList] = useState<string[]>(DEFAULT_ORDER_PB2);
  const [sumOrderList, setSumOrderList] = useState<string[]>(DEFAULT_ORDER_PB3);
  const [sumTotalPred, setSumTotalPred] = useState<string>('');
  const [clickedToken, setClickedToken] = useState<string>('');
  const [roleVal, setRoleVal] = useState<string>('');
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [numberLineFollowUp, setNumberLineFollowUp] = useState<string>('');
  const [predictionVals, setPredictionVals] = useState({
    first_i: '',
    exec_count: '',
    last_printed: '',
    stop_reason: '',
  });
  const [pb1Var, setPb1Var] = useState<string>('i');
  const [pb1Arg, setPb1Arg] = useState<string>('');
  const [pb2Start, setPb2Start] = useState<string>('');
  const [pb2Stop, setPb2Stop] = useState<string>('');
  const [pb4Var, setPb4Var] = useState<string>('');
  const [pb4Target, setPb4Target] = useState<string>('');
  const [pb4Print, setPb4Print] = useState<string>('');
  const [pb5Var, setPb5Var] = useState<string>('');
  const [pb5Seq, setPb5Seq] = useState<string>('');
  const [pb5Print, setPb5Print] = useState<string>('');

  const [challengeBugReason, setChallengeBugReason] = useState<string>('');
  const [challengeOldOutput, setChallengeOldOutput] = useState<string>('');
  const [challengeFixedCode, setChallengeFixedCode] = useState<string>(
    'for h in range(2, 10, 2):\n    print(h)\n'
  );
  const [challengeRule, setChallengeRule] = useState<string>(existing?.reflection_text || '');

  const [evaluation, setEvaluation] = useState<Style2StepEvaluation | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  const isStyle2Completed = Boolean(existing?.completed);
  const checkpointFnRef = useRef<(secs: number) => void>(() => {});
  const { elapsedSeconds, getDuration } = useStyleTimer({
    sessionKey: `${learnerState.learner.id}:${learnerState.session.id}:style2`,
    initialSeconds: existing?.duration_seconds ?? 0,
    isCompleted: isStyle2Completed,
    onCheckpoint: (secs) => checkpointFnRef.current(secs),
  });

  const step = SOCRATIC_STEPS[currentIdx];
  const isStepSolved = solvedIds.includes(step.id);
  const revealedHintLevel = hintsByStep[step.id] ?? 0;

  useEffect(() => {
    onDirtyChange(!existing?.completed && !showSynthesis && (solvedIds.length > 0 || currentIdx > 0));
    return () => onDirtyChange(false);
  }, [existing?.completed, showSynthesis, solvedIds.length, currentIdx, onDirtyChange]);

  const persistProgress = useCallback(
    async (override?: {
      current_step_id?: string;
      completed_step_ids?: string[];
      hints_by_step?: Record<string, number>;
      reframed_steps?: string[];
      duration_seconds?: number;
    }) => {
      try {
        await api.saveStyle2Progress({
          learner_id: learnerState.learner.id,
          session_id: learnerState.session.id,
          current_step_id: override?.current_step_id ?? step.id,
          completed_step_ids: override?.completed_step_ids ?? solvedIds,
          hints_by_step: override?.hints_by_step ?? hintsByStep,
          reframed_steps: override?.reframed_steps ?? reframedSteps,
          saved_answers: { personal_rule: challengeRule },
          duration_seconds:
            override?.duration_seconds !== undefined ? override.duration_seconds : getDuration(),
        });
      } catch {
        // Checkpoint silencieux
      }
    },
    [
      learnerState.learner.id,
      learnerState.session.id,
      step.id,
      solvedIds,
      hintsByStep,
      reframedSteps,
      challengeRule,
      getDuration,
    ]
  );

  useEffect(() => {
    checkpointFnRef.current = (secs: number) => {
      if (isStyle2Completed) return;
      void persistProgress({ duration_seconds: secs });
    };
  }, [isStyle2Completed, persistProgress]);

  const resetLocalInputsForStep = (nextStepId: string) => {
    setEvaluation(null);
    setErrorMsg(null);
    setShowReframePanel(reframedSteps.includes(nextStepId));
    setChoiceVal('');
    setHypothesisStrategy('');
    setHypothesisNote('');
    setMultiChoiceVals([]);
    setClickedToken('');
    setRoleVal('');
    setSelectedNumbers([]);
    setNumberLineFollowUp('');
    if (nextStepId === 'p2_repetition') setOrderList(DEFAULT_ORDER_PB2);
    if (nextStepId === 'p7_pb3_sum') {
      setSumOrderList(DEFAULT_ORDER_PB3);
      setSumTotalPred('');
    }
  };

  const goToStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(SOCRATIC_STEPS.length - 1, idx));
    const nextStep = SOCRATIC_STEPS[clamped];
    setShowSynthesis(false);
    setCurrentIdx(clamped);
    resetLocalInputsForStep(nextStep.id);
    void persistProgress({ current_step_id: nextStep.id });
  };

  const handleRequestNextHint = () => {
    if (revealedHintLevel >= 3) return;
    const nextLevel = revealedHintLevel + 1;
    const nextHints = { ...hintsByStep, [step.id]: nextLevel };
    setHintsByStep(nextHints);
    void persistProgress({ hints_by_step: nextHints });
  };

  const handleRequestReframe = () => {
    setShowReframePanel(true);
    if (!reframedSteps.includes(step.id)) {
      const next = [...reframedSteps, step.id];
      setReframedSteps(next);
      void persistProgress({ reframed_steps: next });
    }
  };

  const buildPayload = (): unknown => {
    switch (step.interactionType) {
      case 'choice':
      case 'indent_choice':
        return choiceVal;
      case 'hypothesis':
        return { strategy: hypothesisStrategy, note: hypothesisNote };
      case 'order_steps':
        return orderList;
      case 'multi_choice':
        return multiChoiceVals;
      case 'code_click':
        return { token: clickedToken, role: roleVal };
      case 'number_line':
        return {
          numbers: selectedNumbers,
          why_zero: step.id === 'p5_range_5' ? numberLineFollowUp : undefined,
          rule: step.id === 'p5_range_1_6' ? numberLineFollowUp : undefined,
          step_meaning: step.id === 'p5_range_step' ? numberLineFollowUp : undefined,
        };
      case 'prediction_sim':
        return predictionVals;
      case 'pb1_fill':
        return { var: pb1Var, arg: pb1Arg };
      case 'pb2_bounds':
        return { start: pb2Start, stop: pb2Stop };
      case 'pb3_sum_order':
        return { order: sumOrderList, total: sumTotalPred };
      case 'pb4_list_fill':
        return { var: pb4Var, target: pb4Target, printed: pb4Print };
      case 'pb5_string_fill':
        return { var: pb5Var, seq: pb5Seq, printed: pb5Print };
      case 'final_challenge':
        return {
          bug_reason: challengeBugReason,
          old_output: challengeOldOutput,
          fixed_code: challengeFixedCode,
          personal_rule: challengeRule,
        };
    }
  };

  const isAnswerReady = (): boolean => {
    switch (step.interactionType) {
      case 'choice':
      case 'indent_choice':
        return choiceVal !== '';
      case 'hypothesis':
        return hypothesisStrategy !== '' || hypothesisNote.trim().length > 0;
      case 'order_steps':
        return orderList.length === 4;
      case 'multi_choice':
        return multiChoiceVals.length > 0;
      case 'code_click':
        return clickedToken !== '' && roleVal !== '';
      case 'number_line':
        return selectedNumbers.length > 0 && numberLineFollowUp !== '';
      case 'prediction_sim':
        return (
          predictionVals.first_i.trim() !== '' &&
          predictionVals.exec_count.trim() !== '' &&
          predictionVals.last_printed.trim() !== '' &&
          predictionVals.stop_reason !== ''
        );
      case 'pb1_fill':
        return pb1Var.trim() !== '' && pb1Arg.trim() !== '';
      case 'pb2_bounds':
        return pb2Start.trim() !== '' && pb2Stop.trim() !== '';
      case 'pb3_sum_order':
        return sumOrderList.length === 4 && sumTotalPred.trim() !== '';
      case 'pb4_list_fill':
        return pb4Var.trim() !== '' && pb4Target.trim() !== '' && pb4Print.trim() !== '';
      case 'pb5_string_fill':
        return pb5Var.trim() !== '' && pb5Seq.trim() !== '' && pb5Print.trim() !== '';
      case 'final_challenge':
        return (
          challengeBugReason !== '' &&
          challengeOldOutput.trim() !== '' &&
          challengeFixedCode.trim() !== '' &&
          challengeRule.trim() !== ''
        );
    }
  };

  const handleValidateStep = async () => {
    if (!isAnswerReady()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await api.submitStyle2StepAttempt({
        learner_id: learnerState.learner.id,
        session_id: learnerState.session.id,
        step_id: step.id,
        answer: buildPayload(),
        hint_used: revealedHintLevel > 0,
        hints_level: revealedHintLevel,
      });
      setEvaluation(res);
      onStateUpdate(res.state);
      if (res.is_correct && !solvedIds.includes(step.id)) {
        const nextSolved = [...solvedIds, step.id];
        setSolvedIds(nextSolved);
        void persistProgress({ completed_step_ids: nextSolved });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la vérification.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishAndSynthesize = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    const totalHints = Object.values(hintsByStep).reduce((acc, v) => acc + v, 0);
    const summaryReflection =
      hypothesisNote.trim() ||
      existing?.reflection_text ||
      'Découverte guidée en 10 étapes : boucle for, indentation, range() et accumulation.';
    try {
      const comp = await api.completeStyle2({
        learner_id: learnerState.learner.id,
        session_id: learnerState.session.id,
        duration_seconds: Math.max(1, getDuration()),
        reflection_text: summaryReflection,
        hints_used: totalHints,
        mode: 'socratic_journey',
        hints_by_step: hintsByStep,
        reframed_steps: reframedSteps,
      });
      onStateUpdate(comp.state);
      onDirtyChange(false);
      setShowSynthesis(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde du bilan.');
    } finally {
      setSubmitting(false);
    }
  };

  const moveItem = (list: string[], setList: (next: string[]) => void, idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const copy = [...list];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setList(copy);
  };

  // Grouper les étapes par phase pour la barre de progression pédagogique
  const highestUnlockedIdx = Math.min(
    SOCRATIC_STEPS.length - 1,
    Math.max(
      currentIdx,
      SOCRATIC_STEPS.reduce((max, s, idx) => (solvedIds.includes(s.id) ? Math.max(max, idx + 1) : max), 0)
    )
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* En-tête DIDACTIC LAB Style 2 */}
      <header className="grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
            <span>Style didactique 2</span>
            <span>·</span>
            <span>Découverte socratique progressive</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white tracking-tight">
            Questionnement guidé — Construire la boucle for par soi-même
          </h1>
          <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed max-w-2xl">
            Ici, personne ne te récite le cours : un enseignant virtuel te pose des questions
            enchaînées, te laisse formuler des hypothèses et te guide à partir de tes propres
            observations.
          </p>
        </div>

        <div className="lg:col-span-4">
          <div className="surface-card overflow-hidden h-36 sm:h-44">
            {!imgFailed ? (
              <img
                src="/src/assets/images/style_guided_light_1795563638229.jpg"
                alt="Parcours de découverte guidée étape par étape vers la boucle for"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#F0FDFA] dark:bg-slate-900">
                <Compass className="w-8 h-8 text-[#0D9488] dark:text-teal-400" />
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Barre de progression des 10 étapes & phases */}
      <nav aria-label="Progression du questionnement guidé" className="surface-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="font-medium text-[#172033] dark:text-slate-100">
            {showSynthesis
              ? 'Synthèse des découvertes'
              : `${step.phaseLabel} · Question ${currentIdx + 1} sur ${SOCRATIC_STEPS.length}`}
          </span>
          <span className="font-mono font-semibold text-[#0D9488] dark:text-teal-400 tabular-nums">
            {solvedIds.length} / {SOCRATIC_STEPS.length} découvertes validées
          </span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
          {SOCRATIC_STEPS.map((s, idx) => {
            const solved = solvedIds.includes(s.id);
            const active = !showSynthesis && idx === currentIdx;
            const accessible = solved || idx <= highestUnlockedIdx || Boolean(existing?.completed);
            return (
              <button
                key={s.id}
                type="button"
                disabled={!accessible}
                onClick={() => accessible && goToStep(idx)}
                title={`${s.phaseLabel} : ${s.title}`}
                className={`h-2.5 rounded-full transition-colors ${
                  active
                    ? 'bg-[#2563EB] cursor-pointer'
                    : solved
                    ? 'bg-[#0D9488] cursor-pointer'
                    : accessible
                    ? 'bg-slate-300 dark:bg-slate-700 cursor-pointer'
                    : 'bg-[#E2E8F0] dark:bg-slate-800/60 cursor-not-allowed opacity-60'
                }`}
              />
            );
          })}
        </div>
      </nav>

      {/* PHASE 11 : Synthèse ou Sandbox Interactive à 2 zones */}
      {showSynthesis ? (
        <DiscoverySynthesisReport
          learnerState={learnerState}
          solvedIds={solvedIds}
          hintsByStep={hintsByStep}
          reframedSteps={reframedSteps}
          reflectionText={hypothesisNote.trim() || existing?.reflection_text || ''}
          durationSeconds={isStyle2Completed ? existing?.duration_seconds ?? elapsedSeconds : elapsedSeconds}
          onReviewSteps={() => goToStep(0)}
          onNextStyle={onNextStyle}
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* ZONE GAUCHE : Scène visuelle interactive & dynamique */}
          <div className="lg:col-span-6 space-y-4">
            <GuidedVisualStage
              step={step}
              isSolved={isStepSolved}
              clickedToken={clickedToken}
              onTokenClick={(tok) => setClickedToken(tok)}
              selectedNumbers={selectedNumbers}
              onToggleNumber={(n) =>
                setSelectedNumbers((prev) =>
                  prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]
                )
              }
              predictionValues={predictionVals}
            />

            {/* Dialogue de reformulation (Phase 9 : si l'apprenant clique "Je ne comprends pas") */}
            {showReframePanel && (
              <div className="surface-soft-blue p-5 space-y-2.5 animate-fade-in">
                <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-300 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4" />
                  Reformulation & analogie du quotidien
                </p>
                <p className="text-sm text-[#172033] dark:text-slate-100 leading-relaxed">
                  {step.reframe.analogy}
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#2563EB] dark:text-blue-300">
                  Question simplifiée : {step.reframe.simplerQuestion}
                </p>
                <div className="code-panel px-3.5 py-2 font-mono text-xs text-teal-300">
                  {step.reframe.example}
                </div>
              </div>
            )}
          </div>

          {/* ZONE DROITE : Enseignant virtuel, question active, indices 3 niveaux, feedback adaptatif */}
          <section className="lg:col-span-6 surface-card p-6 sm:p-7 space-y-5">
            {/* Bulle Enseignant */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#0D9488] dark:text-teal-400">
                <span className="flex items-center gap-1.5">
                  <MessageCircleQuestion className="w-4 h-4" />
                  Guide pédagogique · {step.phaseLabel}
                </span>
                {isStepSolved && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Étape validée ✓
                  </span>
                )}
              </div>

              <div className="surface-elevated p-4 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
                {step.tutorContext}
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#172033] dark:text-white pt-1">
                {step.question}
              </h2>
            </div>

            {/* INTERACTIONS ADAPTÉES AU TYPE D'ÉTAPE */}
            {(step.interactionType === 'choice' || step.interactionType === 'indent_choice') && (
              <div className="space-y-2.5">
                {step.options?.map((opt) => {
                  const active = choiceVal === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChoiceVal(opt.id)}
                      className={`w-full p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                          : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200 hover:border-[#2563EB]/60'
                      }`}
                    >
                      <span className="text-sm sm:text-base block">{opt.label}</span>
                      {opt.detail && (
                        <span className="text-xs text-[#64748B] dark:text-slate-400 block mt-0.5">
                          {opt.detail}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {step.interactionType === 'hypothesis' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  {step.options?.map((opt) => {
                    const active = hypothesisStrategy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setHypothesisStrategy(opt.id)}
                        className={`w-full p-3.5 rounded-xl border text-left text-sm transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                            : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200 hover:border-[#2563EB]/60'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <div>
                  <label
                    htmlFor="hypo-note"
                    className="block text-xs text-[#64748B] dark:text-slate-400 mb-1.5"
                  >
                    Formule ton idée avec tes mots (optionnel si tu as choisi une piste) :
                  </label>
                  <textarea
                    id="hypo-note"
                    rows={2}
                    value={hypothesisNote}
                    onChange={(e) => setHypothesisNote(e.target.value)}
                    placeholder="Ex. : Donner une seule instruction et la répéter pour chaque étudiant..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-sm text-[#172033] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            )}

            {step.interactionType === 'order_steps' && (
              <div className="space-y-2">
                {orderList.map((item, idx) => (
                  <div
                    key={item}
                    className="p-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <span className="text-xs sm:text-sm text-[#172033] dark:text-slate-100 flex items-center gap-2.5">
                      <span className="font-mono font-bold text-[#2563EB] tabular-nums">
                        {idx + 1}.
                      </span>
                      <span>{item}</span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(orderList, setOrderList, idx, -1)}
                        aria-label="Monter l'étape"
                        className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 disabled:opacity-30 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderList.length - 1}
                        onClick={() => moveItem(orderList, setOrderList, idx, 1)}
                        aria-label="Descendre l'étape"
                        className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 disabled:opacity-30 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {step.interactionType === 'multi_choice' && (
              <div className="space-y-2.5">
                {step.options?.map((opt) => {
                  const checked = multiChoiceVals.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setMultiChoiceVals((prev) =>
                          prev.includes(opt.id)
                            ? prev.filter((x) => x !== opt.id)
                            : [...prev, opt.id]
                        )
                      }
                      className={`w-full p-3.5 rounded-xl border text-left text-sm flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        checked
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                          : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center text-xs ${
                          checked
                            ? 'bg-[#2563EB] border-[#2563EB] text-white'
                            : 'border-slate-400'
                        }`}
                      >
                        {checked ? '✓' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {step.interactionType === 'code_click' && step.roleQuestion && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/30 border border-[#2563EB]/25 text-xs sm:text-sm text-[#172033] dark:text-slate-100">
                  Élément cliqué dans le code à gauche :{' '}
                  <strong className="font-mono text-[#2563EB] dark:text-cyan-300">
                    {clickedToken || 'Cliquez d’abord sur un élément du code ci-contre'}
                  </strong>
                </div>
                <p className="text-sm font-medium text-[#172033] dark:text-slate-100">
                  {step.roleQuestion.prompt}
                </p>
                <div className="space-y-2">
                  {step.roleQuestion.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRoleVal(opt.id)}
                      className={`w-full p-3.5 rounded-xl border text-left text-sm transition-colors cursor-pointer ${
                        roleVal === opt.id
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                          : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step.interactionType === 'number_line' && step.numberLineConfig && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-[#172033] dark:text-slate-100">
                  {step.numberLineConfig.followUpPrompt}
                </p>
                <div className="space-y-2">
                  {step.numberLineConfig.followUpOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNumberLineFollowUp(opt.id)}
                      className={`w-full p-3.5 rounded-xl border text-left text-sm transition-colors cursor-pointer ${
                        numberLineFollowUp === opt.id
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                          : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step.interactionType === 'prediction_sim' && (
              <div className="space-y-3">
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="pred-first"
                      className="block text-xs text-[#64748B] dark:text-slate-400 mb-1"
                    >
                      1re valeur de i
                    </label>
                    <input
                      id="pred-first"
                      type="number"
                      value={predictionVals.first_i}
                      onChange={(e) =>
                        setPredictionVals((p) => ({ ...p, first_i: e.target.value }))
                      }
                      placeholder="?"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 font-mono text-sm text-[#172033] dark:text-white focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pred-count"
                      className="block text-xs text-[#64748B] dark:text-slate-400 mb-1"
                    >
                      Nb d’exécutions
                    </label>
                    <input
                      id="pred-count"
                      type="number"
                      value={predictionVals.exec_count}
                      onChange={(e) =>
                        setPredictionVals((p) => ({ ...p, exec_count: e.target.value }))
                      }
                      placeholder="?"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 font-mono text-sm text-[#172033] dark:text-white focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pred-last"
                      className="block text-xs text-[#64748B] dark:text-slate-400 mb-1"
                    >
                      Dernière valeur affichée
                    </label>
                    <input
                      id="pred-last"
                      type="number"
                      value={predictionVals.last_printed}
                      onChange={(e) =>
                        setPredictionVals((p) => ({ ...p, last_printed: e.target.value }))
                      }
                      placeholder="?"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 font-mono text-sm text-[#172033] dark:text-white focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Quand la boucle va-t-elle s’arrêter ?
                  </p>
                  {[
                    {
                      id: 'sequence_exhausted',
                      label: 'Dès que toutes les valeurs de range(1, 6) ont été parcourues (avant 6).',
                    },
                    {
                      id: 'never_stops',
                      label: 'Elle tourne indéfiniment tant qu’on ne ferme pas Python.',
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPredictionVals((p) => ({ ...p, stop_reason: opt.id }))}
                      className={`w-full p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${
                        predictionVals.stop_reason === opt.id
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                          : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step.interactionType === 'pb1_fill' && (
              <div className="code-panel p-5 font-mono text-sm space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-blue-300">for</span>
                  <input
                    type="text"
                    aria-label="Nom de variable"
                    value={pb1Var}
                    onChange={(e) => setPb1Var(e.target.value)}
                    className="w-16 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-amber-300 focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-blue-300">in</span>
                  <span className="text-teal-300">range(</span>
                  <input
                    type="text"
                    aria-label="Argument de range"
                    value={pb1Arg}
                    onChange={(e) => setPb1Arg(e.target.value)}
                    placeholder="?"
                    className="w-16 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-white focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-teal-300">):</span>
                </div>
                <div className="pl-6 text-emerald-300">print("Bienvenue")</div>
              </div>
            )}

            {step.interactionType === 'pb2_bounds' && (
              <div className="code-panel p-5 font-mono text-sm space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-blue-300">for</span>
                  <span className="text-amber-300">n</span>
                  <span className="text-blue-300">in</span>
                  <span className="text-teal-300">range(</span>
                  <input
                    type="number"
                    aria-label="Début de range"
                    value={pb2Start}
                    onChange={(e) => setPb2Start(e.target.value)}
                    placeholder="?"
                    className="w-16 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-white focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-slate-400">,</span>
                  <input
                    type="number"
                    aria-label="Fin exclue de range"
                    value={pb2Stop}
                    onChange={(e) => setPb2Stop(e.target.value)}
                    placeholder="?"
                    className="w-16 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-white focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-teal-300">):</span>
                </div>
                <div className="pl-6 text-emerald-300">print(n)</div>
              </div>
            )}

            {step.interactionType === 'pb3_sum_order' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  {sumOrderList.map((line, idx) => (
                    <div
                      key={line}
                      className="p-3 rounded-xl bg-[#0B1528] border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <code className="font-mono text-xs sm:text-sm text-cyan-200 whitespace-pre">
                        {line}
                      </code>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(sumOrderList, setSumOrderList, idx, -1)}
                          aria-label="Monter la ligne"
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sumOrderList.length - 1}
                          onClick={() => moveItem(sumOrderList, setSumOrderList, idx, 1)}
                          aria-label="Descendre la ligne"
                          className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div>
                  <label
                    htmlFor="pb3-total"
                    className="block text-xs text-[#64748B] dark:text-slate-400 mb-1"
                  >
                    Quelle valeur finale sera affichée par print(somme) ?
                  </label>
                  <input
                    id="pb3-total"
                    type="number"
                    value={sumTotalPred}
                    onChange={(e) => setSumTotalPred(e.target.value)}
                    placeholder="Ex. : 15"
                    className="w-32 px-3 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 font-mono text-sm text-[#172033] dark:text-white focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            )}

            {step.interactionType === 'pb4_list_fill' && (
              <div className="code-panel p-5 font-mono text-sm space-y-2.5">
                <div className="text-slate-400">etudiants = ["Ali", "Sara", "Youssef"]</div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-blue-300">for</span>
                  <input
                    type="text"
                    aria-label="Variable d'itération"
                    value={pb4Var}
                    onChange={(e) => setPb4Var(e.target.value)}
                    placeholder="nom"
                    className="w-24 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-amber-300 focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-blue-300">in</span>
                  <input
                    type="text"
                    aria-label="Nom de la liste"
                    value={pb4Target}
                    onChange={(e) => setPb4Target(e.target.value)}
                    placeholder="liste"
                    className="w-28 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-teal-300 focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-slate-300">:</span>
                </div>
                <div className="pl-6 flex items-center gap-1.5">
                  <span className="text-emerald-300">print(</span>
                  <input
                    type="text"
                    aria-label="Variable à afficher"
                    value={pb4Print}
                    onChange={(e) => setPb4Print(e.target.value)}
                    placeholder="?"
                    className="w-24 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-amber-300 focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-emerald-300">)</span>
                </div>
              </div>
            )}

            {step.interactionType === 'pb5_string_fill' && (
              <div className="code-panel p-5 font-mono text-sm space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-blue-300">for</span>
                  <input
                    type="text"
                    aria-label="Variable caractère"
                    value={pb5Var}
                    onChange={(e) => setPb5Var(e.target.value)}
                    placeholder="lettre"
                    className="w-24 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-amber-300 focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-blue-300">in</span>
                  <input
                    type="text"
                    aria-label="Chaîne à parcourir"
                    value={pb5Seq}
                    onChange={(e) => setPb5Seq(e.target.value)}
                    placeholder='"PYTHON"'
                    className="w-28 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-teal-300 focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-slate-300">:</span>
                </div>
                <div className="pl-6 flex items-center gap-1.5">
                  <span className="text-emerald-300">print(</span>
                  <input
                    type="text"
                    aria-label="Variable affichée"
                    value={pb5Print}
                    onChange={(e) => setPb5Print(e.target.value)}
                    placeholder="?"
                    className="w-24 px-2 py-1 rounded-lg bg-[#1E293B] border border-slate-600 text-center text-amber-300 focus:outline-none focus:border-cyan-400"
                  />
                  <span className="text-emerald-300">)</span>
                </div>
              </div>
            )}

            {step.interactionType === 'final_challenge' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#172033] dark:text-slate-200">
                    1. Pourquoi le script initial `range(2, 10, 2)` oublie-t-il 10h ?
                  </p>
                  {[
                    {
                      id: 'ten_excluded',
                      label: 'La borne de fin (10) est exclue par range(), donc l’arrêt se fait avant 10.',
                    },
                    {
                      id: 'step_too_big',
                      label: 'Le pas de 2 empêche toujours d’atteindre le chiffre 10.',
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChallengeBugReason(opt.id)}
                      className={`w-full p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${
                        challengeBugReason === opt.id
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                          : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="chal-old"
                    className="block text-xs font-medium text-[#172033] dark:text-slate-200 mb-1"
                  >
                    2. Qu’affichait exactement l’ancien script `range(2, 10, 2)` ?
                  </label>
                  <input
                    id="chal-old"
                    type="text"
                    value={challengeOldOutput}
                    onChange={(e) => setChallengeOldOutput(e.target.value)}
                    placeholder="Ex. : 2, 4, 6, 8"
                    className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 font-mono text-sm text-[#172033] dark:text-white focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="chal-code"
                      className="block text-xs font-medium text-[#172033] dark:text-slate-200"
                    >
                      3. Corrige le code Python pour afficher 2, 4, 6, 8, 10 :
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setChallengeFixedCode('for h in range(2, 10, 2):\n    print(h)\n')
                      }
                      className="text-xs text-[#64748B] hover:text-[#2563EB] flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Réinitialiser
                    </button>
                  </div>
                  <textarea
                    id="chal-code"
                    rows={3}
                    spellCheck={false}
                    value={challengeFixedCode}
                    onChange={(e) => setChallengeFixedCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Tab') {
                        e.preventDefault();
                        const target = e.currentTarget;
                        const s = target.selectionStart;
                        const end = target.selectionEnd;
                        setChallengeFixedCode(
                          challengeFixedCode.slice(0, s) + '    ' + challengeFixedCode.slice(end)
                        );
                      }
                    }}
                    className="w-full p-3.5 rounded-xl bg-[#0B1528] border border-slate-700 font-mono text-sm text-teal-200 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="chal-rule"
                    className="block text-xs font-medium text-[#172033] dark:text-slate-200 mb-1"
                  >
                    4. Résume avec tes mots comment fonctionne une boucle for et range() :
                  </label>
                  <textarea
                    id="chal-rule"
                    rows={2}
                    value={challengeRule}
                    onChange={(e) => setChallengeRule(e.target.value)}
                    placeholder="Explique le rôle de la variable, de range(début, fin_exclue, pas) et de l'indentation..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-sm text-[#172033] dark:text-white focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            )}

            {/* PHASE 8 : Indices progressifs en 3 niveaux */}
            {revealedHintLevel > 0 && (
              <div className="space-y-2">
                {step.hints.slice(0, revealedHintLevel).map((hText, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/35 text-xs sm:text-sm text-amber-950 dark:text-amber-100 flex items-start gap-2.5"
                  >
                    <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-mono font-semibold text-xs block mb-0.5">
                        Indice niveau {i + 1} / 3
                      </span>
                      <span>{hText}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PHASE 9 : Feedback adaptatif intelligent */}
            {evaluation && (
              <div
                className={`p-4 rounded-xl border text-xs sm:text-sm leading-relaxed space-y-1.5 ${
                  evaluation.is_correct
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/40 text-emerald-950 dark:text-emerald-100'
                    : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/40 text-amber-950 dark:text-amber-100'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {evaluation.is_correct ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <p>{evaluation.feedback}</p>
                    {evaluation.is_correct && evaluation.takeaway && (
                      <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                        À retenir : {evaluation.takeaway}
                      </p>
                    )}
                    {!evaluation.is_correct && evaluation.encouragement && (
                      <p className="text-xs text-amber-800 dark:text-amber-300">
                        {evaluation.encouragement}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {errorMsg && <p className="text-sm text-rose-600 dark:text-rose-400">{errorMsg}</p>}

            {/* Barre d'actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                {currentIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => goToStep(currentIdx - 1)}
                    className="btn-secondary px-3 py-2 rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Précédent</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={revealedHintLevel >= 3}
                  onClick={handleRequestNextHint}
                  className="btn-secondary px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {revealedHintLevel >= 3
                      ? '3/3 indices affichés'
                      : `Indice (${revealedHintLevel}/3)`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleRequestReframe}
                  className="btn-secondary px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Je ne comprends pas</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={!isAnswerReady() || submitting}
                  onClick={() => void handleValidateStep()}
                  className="btn-primary px-4 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  {submitting ? 'Analyse...' : 'Vérifier mon raisonnement'}
                </button>

                {isStepSolved && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      if (currentIdx < SOCRATIC_STEPS.length - 1) {
                        goToStep(currentIdx + 1);
                      } else {
                        void handleFinishAndSynthesize();
                      }
                    }}
                    className="btn-secondary px-4 py-2.5 rounded-xl text-xs sm:text-sm border-[#0D9488]/50 text-[#0D9488] dark:text-teal-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>
                      {currentIdx < SOCRATIC_STEPS.length - 1
                        ? 'Question suivante'
                        : 'Générer ma synthèse'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
