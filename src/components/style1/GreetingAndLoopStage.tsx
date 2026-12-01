import { useEffect, useState } from 'react';
import { Play, RotateCcw, Users, Repeat, CheckCircle2, Sparkles } from 'lucide-react';
import { LOOP_VOCABULARY } from './style1Data';

const STUDENTS = ['Ali', 'Sara', 'Youssef', 'Lina', 'Karim'];

export function Step1ProblemDiscovery({
  problemChecked,
  onProblemChecked,
}: {
  problemChecked: boolean;
  onProblemChecked: () => void;
}) {
  const [greetedCount, setGreetedCount] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [scaleDemoCount, setScaleDemoCount] = useState<5 | 50>(5);
  const [microChoice, setMicroChoice] = useState<string>(problemChecked ? 'loop' : '');
  const [microFeedback, setMicroFeedback] = useState<string | null>(
    problemChecked
      ? 'Exact ! Dès qu’une même instruction se répète plusieurs fois, on cherche à l’automatiser.'
      : null
  );

  useEffect(() => {
    if (!isAnimating) return;
    if (greetedCount >= 5) {
      setIsAnimating(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setGreetedCount((c) => c + 1);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [isAnimating, greetedCount]);

  const handlePlayGreeting = () => {
    setGreetedCount(0);
    setIsAnimating(true);
  };

  const handleCheckMicro = (choice: string) => {
    setMicroChoice(choice);
    if (choice === 'loop') {
      setMicroFeedback(
        'Exact ! Écrire 50 ou 500 lignes identiques est une perte de temps et une source d’erreurs. L’informatique sert justement à automatiser ces répétitions.'
      );
      onProblemChecked();
    } else {
      setMicroFeedback(
        'Imaginez faire cela pour 500 étudiants : copier-coller 500 lignes rendrait le programme illisible et impossible à modifier facilement !'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Situation concrète */}
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
            Mise en situation réelle
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white">
            Imagine que tu dois saluer 5 étudiants, un par un.
          </h2>
          <p className="text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            Vas-tu écrire cinq fois la même instruction à la main ? Observons ce qui se passe quand
            une personne répète la même action manuellement.
          </p>
        </div>

        {/* Animation SVG interactive : saluer 5 étudiants */}
        <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5 sm:p-6 space-y-5 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-teal-300">
              <Users className="w-4 h-4" />
              <span>Animation · Action répétée manuellement</span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setGreetedCount(0);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
              <button
                type="button"
                onClick={handlePlayGreeting}
                className="px-4 py-1.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-slate-950 font-semibold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isAnimating ? 'Salutation en cours...' : 'Lancer la salutation (5 fois)'}</span>
              </button>
            </div>
          </div>

          <svg
            viewBox="0 0 760 210"
            className="w-full h-auto rounded-xl bg-[#070E1C] border border-slate-800/80"
            role="img"
            aria-label="Animation d'un enseignant saluant 5 étudiants un par un"
          >
            {/* Enseignant à gauche */}
            <g transform="translate(80, 105)">
              <circle cx="0" cy="-36" r="22" fill="#1E293B" stroke="#22D3EE" strokeWidth="2.5" />
              <circle cx="0" cy="-40" r="8" fill="#22D3EE" opacity="0.85" />
              <path
                d="M-14,-20 C-14,-28 14,-28 14,-20"
                fill="none"
                stroke="#22D3EE"
                strokeWidth="2.5"
              />
              <rect x="-24" y="-8" width="48" height="44" rx="12" fill="#132238" stroke="#14B8A6" strokeWidth="2" />
              <text x="0" y="60" textAnchor="middle" fill="#CBD5E1" fontSize="13" fontFamily="Inter, sans-serif">
                Professeur
              </text>
              {greetedCount > 0 && greetedCount <= 5 && (
                <g transform="translate(26, -68)">
                  <rect x="0" y="0" width="118" height="30" rx="10" fill="#14B8A6" />
                  <text x="59" y="19" textAnchor="middle" fill="#071220" fontSize="12" fontWeight="700">
                    Bonjour {STUDENTS[greetedCount - 1]} !
                  </text>
                </g>
              )}
            </g>

            {/* Ligne de flux vers l'étudiant actif */}
            {greetedCount > 0 && (
              <line
                x1="115"
                y1="100"
                x2={215 + (greetedCount - 1) * 112}
                y2="100"
                stroke="#22D3EE"
                strokeWidth="2.5"
                strokeDasharray="6 4"
              />
            )}

            {/* 5 étudiants */}
            {STUDENTS.map((name, idx) => {
              const x = 240 + idx * 112;
              const isGreeted = idx < greetedCount;
              const isCurrent = idx === greetedCount - 1;
              return (
                <g key={name} transform={`translate(${x}, 105)`}>
                  <circle
                    cx="0"
                    cy="-24"
                    r="20"
                    fill={isCurrent ? '#0E7490' : isGreeted ? '#0F3D3E' : '#111C30'}
                    stroke={isCurrent ? '#22D3EE' : isGreeted ? '#14B8A6' : '#334155'}
                    strokeWidth={isCurrent ? '3' : '1.8'}
                  />
                  <text
                    x="0"
                    y="-19"
                    textAnchor="middle"
                    fill={isGreeted ? '#ECFEFF' : '#94A3B8'}
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {idx + 1}
                  </text>
                  <text
                    x="0"
                    y="16"
                    textAnchor="middle"
                    fill={isGreeted ? '#5EEAD4' : '#94A3B8'}
                    fontSize="13"
                    fontWeight={isCurrent ? '700' : '500'}
                  >
                    {name}
                  </text>
                  <text
                    x="0"
                    y="38"
                    textAnchor="middle"
                    fill={isGreeted ? '#22D3EE' : '#475569'}
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {isGreeted ? 'Salué ✓' : 'En attente'}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-slate-300">
            <span>
              Répétitions effectuées :{' '}
              <strong className="font-mono text-cyan-300 tabular-nums">{greetedCount} / 5</strong>
            </span>
            <span className="text-slate-400">
              C’est toujours la <strong className="text-teal-300">même action</strong> (« Dire Bonjour »), seule la personne change.
            </span>
          </div>
        </div>
      </div>

      {/* Comparaison 5 vs 50 étudiants */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
              Que se passe-t-il si le groupe grandit ?
            </h3>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setScaleDemoCount(5)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  scaleDemoCount === 5
                    ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-300 shadow-sm'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                5 étudiants
              </button>
              <button
                type="button"
                onClick={() => setScaleDemoCount(50)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  scaleDemoCount === 50
                    ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-300 shadow-sm'
                    : 'text-[#64748B] dark:text-slate-400'
                }`}
              >
                50 étudiants
              </button>
            </div>
          </div>

          <div className="code-panel p-4 font-mono text-xs sm:text-sm space-y-1 max-h-52 overflow-y-auto">
            {scaleDemoCount === 5 ? (
              <>
                <div className="text-slate-300">print("Bonjour Ali")</div>
                <div className="text-slate-300">print("Bonjour Sara")</div>
                <div className="text-slate-300">print("Bonjour Youssef")</div>
                <div className="text-slate-300">print("Bonjour Lina")</div>
                <div className="text-slate-300">print("Bonjour Karim")</div>
              </>
            ) : (
              <>
                <div className="text-rose-300"># 50 lignes presque identiques à écrire à la main !</div>
                {Array.from({ length: 8 }, (_, idx) => (
                  <div key={idx} className="text-slate-300">
                    print("Bonjour Étudiant {idx + 1}")
                  </div>
                ))}
                <div className="text-amber-300">... encore 42 lignes identiques à copier-coller !</div>
              </>
            )}
          </div>

          <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            {scaleDemoCount === 5
              ? 'Pour 5 personnes, écrire 5 lignes semble encore faisable... mais c’est déjà répétitif.'
              : 'Pour 50 (ou 1 000) personnes, la méthode manuelle devient interminable, illisible et très fragile s’il faut changer un seul mot.'}
          </p>
        </div>

        <div className="lg:col-span-5 surface-card p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
            Les 4 idées clés à comprendre
          </h3>
          <ul className="space-y-3 text-sm text-[#64748B] dark:text-slate-300">
            <li>
              <strong className="text-[#172033] dark:text-white">1. Une répétition :</strong> exécuter plusieurs fois la même action.
            </li>
            <li>
              <strong className="text-[#172033] dark:text-white">2. La limite manuelle :</strong> copier-coller 100 lignes fait perdre du temps et multiplie les fautes de frappe.
            </li>
            <li>
              <strong className="text-[#172033] dark:text-white">3. L’automatisation :</strong> l’ordinateur est conçu pour répéter rapidement des tâches sans se fatiguer.
            </li>
            <li>
              <strong className="text-[#172033] dark:text-white">4. Le besoin d’une boucle :</strong> écrire l’action <em>une seule fois</em> et demander à Python de la répéter.
            </li>
          </ul>
        </div>
      </div>

      {/* Mini-validation Étape 1 */}
      <div className="surface-soft-blue p-5 sm:p-6 space-y-4">
        <p className="text-sm font-semibold text-[#172033] dark:text-white">
          Vérification rapide · Si votre programme doit saluer 200 étudiants, quelle approche est la plus intelligente ?
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleCheckMicro('manual')}
            className={`p-3.5 rounded-xl border text-left text-sm cursor-pointer transition-colors ${
              microChoice === 'manual'
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-[#172033] dark:text-amber-100'
                : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-700 text-[#172033] dark:text-slate-200'
            }`}
          >
            Écrire 200 lignes print("Bonjour") à la main
          </button>
          <button
            type="button"
            onClick={() => handleCheckMicro('loop')}
            className={`p-3.5 rounded-xl border text-left text-sm cursor-pointer transition-colors ${
              microChoice === 'loop'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-medium'
                : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-700 text-[#172033] dark:text-slate-200'
            }`}
          >
            Écrire l’instruction une fois et utiliser une boucle pour la répéter
          </button>
        </div>
        {microFeedback && (
          <div className="flex items-start gap-2.5 text-sm text-[#172033] dark:text-slate-200">
            {microChoice === 'loop' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            )}
            <span>{microFeedback}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function Step2LoopConcept() {
  const [repeatTarget, setRepeatTarget] = useState<3 | 5>(3);
  const [currentTour, setCurrentTour] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [activeVocabId, setActiveVocabId] = useState<string>('boucle');

  useEffect(() => {
    if (!playing) return;
    if (currentTour >= repeatTarget) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setCurrentTour((t) => t + 1);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [playing, currentTour, repeatTarget]);

  const startAnimation = (target: 3 | 5) => {
    setRepeatTarget(target);
    setCurrentTour(0);
    setPlaying(true);
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              Analogie visuelle · Le circuit répétitif
            </p>
            <h2 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
              Une boucle, c’est comme une piste d’athlétisme à plusieurs tours
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
              Vous écrivez l’action une seule fois sur la piste. À chaque tour (<strong>itération</strong>),
              l’ordinateur exécute l’action, puis vérifie s’il reste encore des tours à faire.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => startAnimation(3)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                repeatTarget === 3
                  ? 'bg-[#2563EB] text-white'
                  : 'btn-secondary'
              }`}
            >
              Tester 3 répétitions
            </button>
            <button
              type="button"
              onClick={() => startAnimation(5)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                repeatTarget === 5
                  ? 'bg-[#2563EB] text-white'
                  : 'btn-secondary'
              }`}
            >
              Tester 5 répétitions
            </button>
          </div>
        </div>

        {/* Animation SVG circuit circulaire + console */}
        <div className="grid lg:grid-cols-12 gap-5 items-center rounded-2xl bg-[#0B1528] border border-slate-800 p-5 text-slate-100">
          <div className="lg:col-span-7">
            <svg
              viewBox="0 0 460 220"
              className="w-full h-auto rounded-xl bg-[#070E1C] border border-slate-800"
              role="img"
              aria-label="Schéma circulaire illustrant le principe d'une boucle"
            >
              {/* Piste ovale */}
              <rect
                x="55"
                y="45"
                width="350"
                height="130"
                rx="65"
                fill="none"
                stroke="#1E293B"
                strokeWidth="18"
              />
              <rect
                x="55"
                y="45"
                width="350"
                height="130"
                rx="65"
                fill="none"
                stroke={playing ? '#22D3EE' : '#14B8A6'}
                strokeWidth="3"
                strokeDasharray="10 6"
              />

              {/* Station Instruction en haut */}
              <rect x="135" y="22" width="190" height="46" rx="12" fill="#0F2942" stroke="#22D3EE" strokeWidth="2" />
              <text x="230" y="42" textAnchor="middle" fill="#93C5FD" fontSize="11" fontFamily="Inter, sans-serif">
                INSTRUCTION RÉPÉTÉE
              </text>
              <text x="230" y="59" textAnchor="middle" fill="#F8FAFC" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                print("Tour", tour)
              </text>

              {/* Compteur central */}
              <text x="230" y="108" textAnchor="middle" fill="#94A3B8" fontSize="12">
                Itération actuelle
              </text>
              <text
                x="230"
                y="134"
                textAnchor="middle"
                fill="#5EEAD4"
                fontSize="24"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {currentTour} / {repeatTarget}
              </text>

              {/* Station Arrêt en bas */}
              <rect x="155" y="154" width="150" height="38" rx="10" fill="#111C30" stroke="#334155" strokeWidth="1.5" />
              <text x="230" y="177" textAnchor="middle" fill="#CBD5E1" fontSize="12">
                {currentTour >= repeatTarget ? 'Boucle terminée ✓' : 'Encore un tour ? → Oui'}
              </text>
            </svg>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Sortie produite ({repeatTarget} répétitions)</span>
              <button
                type="button"
                onClick={() => startAnimation(repeatTarget)}
                className="text-teal-300 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Repeat className="w-3.5 h-3.5" />
                Rejouer
              </button>
            </div>
            <div className="p-4 rounded-xl bg-[#070E1C] border border-slate-800 font-mono text-sm min-h-[145px] space-y-1">
              {currentTour === 0 ? (
                <span className="text-slate-500">// Cliquez sur 3 ou 5 répétitions pour voir la boucle tourner</span>
              ) : (
                Array.from({ length: currentTour }, (_, idx) => (
                  <div key={idx} className="text-teal-300 tabular-nums">
                    Tour {idx + 1} exécuté !
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Comparaison Manuelle vs Automatisée */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="surface-elevated p-5 space-y-2">
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              Méthode manuelle (répétitive)
            </p>
            <pre className="code-panel p-3.5 font-mono text-xs text-slate-300">
{`print("Tour 1")
print("Tour 2")
print("Tour 3")
print("Tour 4")
print("Tour 5")`}
            </pre>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Il faut réécrire toute la ligne à chaque nouveau besoin.
            </p>
          </div>

          <div className="surface-elevated p-5 space-y-2 border-[#0D9488]/30">
            <p className="text-xs font-semibold text-[#0D9488] dark:text-teal-400">
              Méthode automatisée (avec boucle)
            </p>
            <pre className="code-panel p-3.5 font-mono text-xs text-teal-200">
{`for tour in range(1, 6):
    print("Tour", tour)`}
            </pre>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              2 lignes suffisent pour 5, 50 ou 5 000 répétitions !
            </p>
          </div>
        </div>
      </div>

      {/* Vocabulaire essentiel cliquable */}
      <div className="surface-card p-6 sm:p-8 space-y-4">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
            Les 4 mots essentiels à connaître (cliquez sur chaque terme)
          </h3>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Des définitions simples pour parler le langage de la programmation sans jargon inutile.
          </p>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          {LOOP_VOCABULARY.map((item) => {
            const active = item.id === activeVocabId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveVocabId(item.id)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#2563EB] dark:text-blue-300 font-semibold'
                    : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-200 hover:border-[#94A3B8]'
                }`}
              >
                <span className="text-sm">{item.term}</span>
              </button>
            );
          })}
        </div>

        {(() => {
          const current =
            LOOP_VOCABULARY.find((v) => v.id === activeVocabId) || LOOP_VOCABULARY[0];
          return (
            <div className="surface-soft-teal p-5 space-y-1.5">
              <p className="font-display text-base font-bold text-[#172033] dark:text-white">
                {current.term}
              </p>
              <p className="text-sm sm:text-base text-[#172033] dark:text-slate-200">
                {current.definition}
              </p>
              <p className="text-xs sm:text-sm font-mono text-[#0D9488] dark:text-teal-300 pt-1">
                Exemple : {current.example}
              </p>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
