import { useEffect, useMemo, useState } from 'react';
import { Play, AlertTriangle, RotateCcw } from 'lucide-react';

export function Step5RangeNumberLineLab() {
  const [start, setStart] = useState<number>(1);
  const [stop, setStop] = useState<number>(6);
  const [step, setStep] = useState<number>(1);
  const [useSingleArg, setUseSingleArg] = useState<boolean>(false);
  const [useStepArg, setUseStepArg] = useState<boolean>(false);
  const [revealedCount, setRevealedCount] = useState<number>(5);
  const [animating, setAnimating] = useState<boolean>(false);

  const generatedValues = useMemo(() => {
    const actualStart = useSingleArg ? 0 : start;
    const actualStep = useStepArg ? step : 1;
    if (actualStep === 0) return [];
    const arr: number[] = [];
    if (actualStep > 0) {
      for (let v = actualStart; v < stop && arr.length < 16; v += actualStep) {
        arr.push(v);
      }
    } else {
      for (let v = actualStart; v > stop && arr.length < 16; v += actualStep) {
        arr.push(v);
      }
    }
    return arr;
  }, [start, stop, step, useSingleArg, useStepArg]);

  useEffect(() => {
    if (!animating) return;
    if (revealedCount >= generatedValues.length) {
      setAnimating(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setRevealedCount((c) => c + 1);
    }, 480);
    return () => window.clearTimeout(timer);
  }, [animating, revealedCount, generatedValues.length]);

  const triggerAnimation = () => {
    setRevealedCount(0);
    setAnimating(true);
  };

  const applyPreset = (preset: 'one' | 'two' | 'three') => {
    setAnimating(false);
    if (preset === 'one') {
      setUseSingleArg(true);
      setUseStepArg(false);
      setStart(0);
      setStop(5);
      setStep(1);
      setRevealedCount(0);
      setAnimating(true);
    } else if (preset === 'two') {
      setUseSingleArg(false);
      setUseStepArg(false);
      setStart(1);
      setStop(6);
      setStep(1);
      setRevealedCount(0);
      setAnimating(true);
    } else {
      setUseSingleArg(false);
      setUseStepArg(true);
      setStart(0);
      setStop(10);
      setStep(2);
      setRevealedCount(0);
      setAnimating(true);
    }
  };

  const rangeCallText = useSingleArg
    ? `range(${stop})`
    : useStepArg
    ? `range(${start}, ${stop}, ${step})`
    : `range(${start}, ${stop})`;

  // Axe numérique de -2 à 12 pour une lecture claire
  const minTick = Math.min(-1, useSingleArg ? 0 : start, stop) - 1;
  const maxTick = Math.max(10, useSingleArg ? 0 : start, stop) + 1;
  const tickRange: number[] = [];
  for (let t = minTick; t <= maxTick && tickRange.length <= 20; t += 1) {
    tickRange.push(t);
  }

  const getX = (val: number) => {
    const span = Math.max(1, tickRange[tickRange.length - 1] - tickRange[0]);
    return 44 + ((val - tickRange[0]) / span) * 672;
  };

  const visibleValues = animating
    ? generatedValues.slice(0, revealedCount)
    : generatedValues;

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
            Le générateur de nombres de Python
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
            Comprendre <code className="font-mono text-[#2563EB] dark:text-blue-400">range()</code> pas à pas
          </h2>
          <p className="text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            La fonction <code className="font-mono font-semibold text-[#2563EB] dark:text-blue-300">range()</code>{' '}
            fabrique une suite d’entiers. Cliquez sur les 3 formes progressives ou modifiez
            vous-même les curseurs pour observer le résultat en direct.
          </p>
        </div>

        {/* 3 cartes de formes progressives */}
        <div className="grid md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => applyPreset('one')}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              useSingleArg && stop === 5
                ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB]'
                : 'surface-elevated hover:border-[#2563EB]/50'
            }`}
          >
            <p className="font-mono text-base font-bold text-[#2563EB] dark:text-blue-300">
              1. range(5)
            </p>
            <p className="text-xs sm:text-sm text-[#172033] dark:text-slate-200 mt-1">
              Génère <strong className="font-mono">0, 1, 2, 3, 4</strong>
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
              Commence toujours à 0 par défaut.
            </p>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('two')}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              !useSingleArg && !useStepArg && start === 1 && stop === 6
                ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB]'
                : 'surface-elevated hover:border-[#2563EB]/50'
            }`}
          >
            <p className="font-mono text-base font-bold text-[#0D9488] dark:text-teal-300">
              2. range(1, 6)
            </p>
            <p className="text-xs sm:text-sm text-[#172033] dark:text-slate-200 mt-1">
              Génère <strong className="font-mono">1, 2, 3, 4, 5</strong>
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
              Début = 1 (inclus), Fin = 6 (exclue).
            </p>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('three')}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              !useSingleArg && useStepArg && start === 0 && stop === 10 && step === 2
                ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB]'
                : 'surface-elevated hover:border-[#2563EB]/50'
            }`}
          >
            <p className="font-mono text-base font-bold text-[#2563EB] dark:text-blue-300">
              3. range(0, 10, 2)
            </p>
            <p className="text-xs sm:text-sm text-[#172033] dark:text-slate-200 mt-1">
              Génère <strong className="font-mono">0, 2, 4, 6, 8</strong>
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1">
              Début = 0, Fin = 10 (exclue), Pas = +2.
            </p>
          </button>
        </div>

        {/* Règle d'or */}
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-400/35 flex items-start gap-3 text-sm text-amber-950 dark:text-amber-100">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
          <div>
            <strong>Règle essentielle : la valeur de fin (stop) n’est JAMAIS incluse !</strong>{' '}
            Pour s’arrêter à 5, il faut écrire <code className="font-mono font-bold">6</code> en
            borne de fin. Sur la ligne ci-dessous, le cercle vide indique la limite exclue.
          </div>
        </div>

        {/* Atelier interactif : curseurs + ligne numérique animée */}
        <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 space-y-6 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-mono text-lg sm:text-xl font-bold text-cyan-300">
                {rangeCallText}
              </span>
              <span className="text-xs text-slate-400">
                → {generatedValues.length} valeur(s)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyPreset('two')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Réinitialiser
              </button>
              <button
                type="button"
                onClick={triggerAnimation}
                className="px-4 py-1.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Animer l’apparition
              </button>
            </div>
          </div>

          {/* Ligne numérique SVG */}
          <svg
            viewBox="0 0 760 155"
            className="w-full h-auto rounded-xl bg-[#070E1C] border border-slate-800"
            role="img"
            aria-label="Ligne numérique animée pour range()"
          >
            {/* Axe horizontal */}
            <line x1="36" y1="95" x2="724" y2="95" stroke="#334155" strokeWidth="2.5" />

            {/* Graduations */}
            {tickRange.map((tk) => {
              const x = getX(tk);
              const isStop = tk === stop;
              const isIncluded = visibleValues.includes(tk);
              return (
                <g key={tk} transform={`translate(${x}, 95)`}>
                  <line y1="-7" y2="7" stroke={isStop ? '#F59E0B' : '#475569'} strokeWidth="2" />
                  <text
                    y="28"
                    textAnchor="middle"
                    fill={isIncluded ? '#5EEAD4' : isStop ? '#FBBF24' : '#64748B'}
                    fontSize="12"
                    fontWeight={isIncluded || isStop ? '700' : '400'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tk}
                  </text>

                  {/* Cercle de valeur générée */}
                  {isIncluded && (
                    <circle cy="0" r="10" fill="#14B8A6" stroke="#ECFEFF" strokeWidth="2" />
                  )}

                  {/* Cercle creux pour stop exclu */}
                  {isStop && !isIncluded && (
                    <g>
                      <circle cy="0" r="10" fill="#070E1C" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="3 2" />
                      <text
                        y="46"
                        textAnchor="middle"
                        fill="#FBBF24"
                        fontSize="10"
                        fontFamily="Inter, sans-serif"
                      >
                        Exclue
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Arcs de sauts entre valeurs visibles */}
            {visibleValues.map((val, idx) => {
              if (idx === visibleValues.length - 1) return null;
              const x1 = getX(val);
              const x2 = getX(visibleValues[idx + 1]);
              const mid = (x1 + x2) / 2;
              return (
                <path
                  key={`${val}-${idx}`}
                  d={`M ${x1} 82 Q ${mid} 32 ${x2} 82`}
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              );
            })}
          </svg>

          {/* Valeurs générées en direct */}
          <div className="flex flex-wrap items-center gap-2 min-h-[38px]">
            <span className="text-xs text-slate-400 mr-1">Valeurs générées :</span>
            {visibleValues.length === 0 ? (
              <span className="text-xs font-mono text-amber-300">
                Aucune valeur (séquence vide avec ces paramètres)
              </span>
            ) : (
              visibleValues.map((val, idx) => (
                <span
                  key={`${val}-${idx}`}
                  className="px-3 py-1 rounded-lg bg-[#14B8A6]/20 border border-teal-400/50 font-mono text-sm font-bold text-teal-200 tabular-nums"
                >
                  {val}
                </span>
              ))
            )}
          </div>

          {/* Sliders des 3 paramètres */}
          <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-800">
            <div className="p-3.5 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="range-start" className="text-slate-300 font-medium">
                  Début (start) : <strong className="font-mono text-cyan-300">{useSingleArg ? '0 (auto)' : start}</strong>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setUseSingleArg((v) => !v);
                    setAnimating(false);
                  }}
                  className="text-[11px] text-teal-300 underline cursor-pointer"
                >
                  {useSingleArg ? 'Définir' : 'Auto (0)'}
                </button>
              </div>
              <input
                id="range-start"
                type="range"
                min={-1}
                max={8}
                disabled={useSingleArg}
                value={useSingleArg ? 0 : start}
                onChange={(e) => {
                  setAnimating(false);
                  setStart(Number(e.target.value));
                }}
                className="w-full accent-[#14B8A6] cursor-pointer disabled:opacity-40"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2">
              <label htmlFor="range-stop" className="block text-xs text-slate-300 font-medium">
                Fin exclue (stop) : <strong className="font-mono text-amber-300">{stop}</strong>
              </label>
              <input
                id="range-stop"
                type="range"
                min={0}
                max={12}
                value={stop}
                onChange={(e) => {
                  setAnimating(false);
                  setStop(Number(e.target.value));
                }}
                className="w-full accent-[#F59E0B] cursor-pointer"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#070E1C] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="range-step" className="text-slate-300 font-medium">
                  Pas (step) : <strong className="font-mono text-cyan-300">{useStepArg ? step : '1 (auto)'}</strong>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setUseStepArg((v) => !v);
                    setAnimating(false);
                  }}
                  className="text-[11px] text-teal-300 underline cursor-pointer"
                >
                  {useStepArg ? 'Auto (1)' : 'Personnaliser'}
                </button>
              </div>
              <input
                id="range-step"
                type="range"
                min={1}
                max={4}
                disabled={!useStepArg}
                value={useStepArg ? Math.max(1, step) : 1}
                onChange={(e) => {
                  setAnimating(false);
                  setStep(Number(e.target.value));
                }}
                className="w-full accent-[#22D3EE] cursor-pointer disabled:opacity-40"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
