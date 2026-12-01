import { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';

interface SimFrame {
  stepNum: number;
  activeLine: 1 | 2 | 'done';
  iValue: string;
  iterationLabel: string;
  loopStatus: string;
  outputs: number[];
  explanation: string;
}

const SIM_FRAMES: SimFrame[] = [
  {
    stepNum: 0,
    activeLine: 1,
    iValue: '—',
    iterationLabel: '0 / 5',
    loopStatus: 'Prête à démarrer',
    outputs: [],
    explanation:
      'Python s’apprête à exécuter range(1, 6), qui contient les valeurs 1, 2, 3, 4 et 5.',
  },
  {
    stepNum: 1,
    activeLine: 1,
    iValue: '1',
    iterationLabel: '1 / 5',
    loopStatus: 'En cours · Lecture de la valeur',
    outputs: [],
    explanation: 'Itération 1 : Python prend la 1re valeur (1) et la range dans la variable i.',
  },
  {
    stepNum: 2,
    activeLine: 2,
    iValue: '1',
    iterationLabel: '1 / 5',
    loopStatus: 'En cours · Exécution du corps',
    outputs: [1],
    explanation: 'Python entre dans le bloc indenté et exécute print(i) → affiche 1.',
  },
  {
    stepNum: 3,
    activeLine: 1,
    iValue: '2',
    iterationLabel: '2 / 5',
    loopStatus: 'En cours · Lecture de la valeur',
    outputs: [1],
    explanation: 'Itération 2 : Python remonte à l’en-tête et place la valeur suivante (2) dans i.',
  },
  {
    stepNum: 4,
    activeLine: 2,
    iValue: '2',
    iterationLabel: '2 / 5',
    loopStatus: 'En cours · Exécution du corps',
    outputs: [1, 2],
    explanation: 'Python exécute print(i) → affiche 2.',
  },
  {
    stepNum: 5,
    activeLine: 1,
    iValue: '3',
    iterationLabel: '3 / 5',
    loopStatus: 'En cours · Lecture de la valeur',
    outputs: [1, 2],
    explanation: 'Itération 3 : i reçoit la valeur 3.',
  },
  {
    stepNum: 6,
    activeLine: 2,
    iValue: '3',
    iterationLabel: '3 / 5',
    loopStatus: 'En cours · Exécution du corps',
    outputs: [1, 2, 3],
    explanation: 'Python exécute print(i) → affiche 3.',
  },
  {
    stepNum: 7,
    activeLine: 1,
    iValue: '4',
    iterationLabel: '4 / 5',
    loopStatus: 'En cours · Lecture de la valeur',
    outputs: [1, 2, 3],
    explanation: 'Itération 4 : i reçoit la valeur 4.',
  },
  {
    stepNum: 8,
    activeLine: 2,
    iValue: '4',
    iterationLabel: '4 / 5',
    loopStatus: 'En cours · Exécution du corps',
    outputs: [1, 2, 3, 4],
    explanation: 'Python exécute print(i) → affiche 4.',
  },
  {
    stepNum: 9,
    activeLine: 1,
    iValue: '5',
    iterationLabel: '5 / 5',
    loopStatus: 'En cours · Dernière valeur',
    outputs: [1, 2, 3, 4],
    explanation: 'Itération 5 : i reçoit la dernière valeur disponible (5).',
  },
  {
    stepNum: 10,
    activeLine: 2,
    iValue: '5',
    iterationLabel: '5 / 5',
    loopStatus: 'En cours · Exécution du corps',
    outputs: [1, 2, 3, 4, 5],
    explanation: 'Python exécute print(i) → affiche 5.',
  },
  {
    stepNum: 11,
    activeLine: 'done',
    iValue: '5 (figée)',
    iterationLabel: '5 / 5',
    loopStatus: 'Terminée ✓',
    outputs: [1, 2, 3, 4, 5],
    explanation:
      'Fin de la boucle ! La valeur suivante serait 6, mais 6 est la borne exclue de range(1, 6). Comme la séquence est épuisée, Python sort de la boucle.',
  },
];

export function Step6StepByStepSimulator() {
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);

  useEffect(() => {
    if (!autoPlay) return;
    if (frameIdx >= SIM_FRAMES.length - 1) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setFrameIdx((i) => Math.min(SIM_FRAMES.length - 1, i + 1));
    }, 950);
    return () => window.clearTimeout(timer);
  }, [autoPlay, frameIdx]);

  const frame = SIM_FRAMES[frameIdx];

  const handlePrev = () => {
    setAutoPlay(false);
    setFrameIdx((i) => Math.max(0, i - 1));
  };

  const handleNext = () => {
    setAutoPlay(false);
    setFrameIdx((i) => Math.min(SIM_FRAMES.length - 1, i + 1));
  };

  const handleReset = () => {
    setAutoPlay(false);
    setFrameIdx(0);
  };

  const handleToggleAuto = () => {
    if (autoPlay) {
      setAutoPlay(false);
    } else {
      if (frameIdx >= SIM_FRAMES.length - 1) {
        setFrameIdx(0);
      }
      setAutoPlay(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Cœur de la démonstration · Simulateur complet
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
              Observer l’exécution tour après tour
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300">
              Pilotez vous-même l’ordinateur : avancez, reculez ou lancez la lecture automatique
              pour comprendre chaque micro-opération.
            </p>
          </div>
        </div>

        {/* Barre de commandes de simulation */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={frameIdx === 0}
            onClick={handlePrev}
            className="btn-secondary px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
            <span>Étape précédente</span>
          </button>

          <button
            type="button"
            disabled={frameIdx >= SIM_FRAMES.length - 1}
            onClick={handleNext}
            className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <span>Étape suivante</span>
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleAuto}
            className="btn-secondary px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
          >
            {autoPlay ? <Pause className="w-4 h-4 text-amber-500" /> : <Play className="w-4 h-4 text-[#0D9488]" />}
            <span>{autoPlay ? 'Pause' : 'Lecture automatique'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="btn-secondary px-3.5 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Réinitialiser</span>
          </button>
        </div>

        {/* Studio visuel d'exécution */}
        <div className="grid lg:grid-cols-12 gap-5 rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 text-slate-100">
          {/* Code source + ligne active */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono">programme.py</span>
              <span>
                Ligne active :{' '}
                <strong className="font-mono text-cyan-300">
                  {frame.activeLine === 'done' ? 'Fin du script' : `Ligne ${frame.activeLine}`}
                </strong>
              </span>
            </div>

            <div className="rounded-xl bg-[#070E1C] border border-slate-800 p-4 font-mono text-sm sm:text-base space-y-2">
              <div
                className={`px-3 py-2 rounded-lg flex items-center gap-3 transition-colors ${
                  frame.activeLine === 1
                    ? 'bg-[#2563EB]/30 border border-blue-400/60 text-white'
                    : 'text-slate-300'
                }`}
              >
                <span className="text-xs text-slate-500 w-4 select-none">1</span>
                <span>
                  <span className="text-blue-300">for</span> i{' '}
                  <span className="text-blue-300">in</span>{' '}
                  <span className="text-teal-300">range</span>(1, 6):
                </span>
              </div>

              <div
                className={`px-3 py-2 rounded-lg flex items-center gap-3 transition-colors ${
                  frame.activeLine === 2
                    ? 'bg-[#14B8A6]/25 border border-teal-400/60 text-white'
                    : 'text-slate-300'
                }`}
              >
                <span className="text-xs text-slate-500 w-4 select-none">2</span>
                <span className="pl-6">
                  <span className="text-cyan-300">print</span>(i)
                </span>
              </div>
            </div>

            {/* Explication en direct */}
            <div className="p-4 rounded-xl bg-[#0F1E36] border border-slate-700/80 text-sm text-slate-200 leading-relaxed">
              {frame.explanation}
            </div>
          </div>

          {/* État mémoire + Itération + Console */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#070E1C] border border-slate-800">
                <p className="text-[11px] text-slate-400">Variable i</p>
                <p className="font-mono text-xl font-bold text-cyan-300 tabular-nums mt-1">
                  {frame.iValue}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#070E1C] border border-slate-800">
                <p className="text-[11px] text-slate-400">Itération</p>
                <p className="font-mono text-xl font-bold text-teal-300 tabular-nums mt-1">
                  {frame.iterationLabel}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#070E1C] border border-slate-800">
                <p className="text-[11px] text-slate-400">État de boucle</p>
                <p className="text-xs font-semibold text-white mt-1.5 leading-snug">
                  {frame.loopStatus}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2">
              <p className="text-xs text-slate-400 font-mono">Sortie console produite</p>
              <div className="font-mono text-sm sm:text-base min-h-[128px] space-y-1">
                {frame.outputs.length === 0 ? (
                  <span className="text-slate-500">// En attente du premier print(i)...</span>
                ) : (
                  frame.outputs.map((val) => (
                    <div key={val} className="text-emerald-300 tabular-nums">
                      {val}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Explication de fin quand l'utilisateur atteint l'état terminé */}
        {frame.activeLine === 'done' && (
          <div className="surface-soft-teal p-5 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#0D9488] dark:text-teal-400 shrink-0 mt-0.5" />
            <div className="text-sm text-[#172033] dark:text-slate-200 leading-relaxed">
              <strong>Pourquoi la boucle s’arrête-t-elle après 5 ?</strong> Parce que{' '}
              <code className="font-mono font-semibold text-[#0D9488] dark:text-teal-300">
                range(1, 6)
              </code>{' '}
              fournit exactement les entiers 1, 2, 3, 4 et 5. Une fois le 5 traité, il n’y a plus
              aucune valeur à parcourir (6 étant exclu), donc Python passe automatiquement à la suite
              du programme.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
