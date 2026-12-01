import { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import type { LearnerState } from '../types';

interface DiscoveryPageProps {
  learnerState: LearnerState;
  onStateUpdate: (state: LearnerState) => void;
  onProceedToStyle1: () => void;
}

const DISCOVERY_CHOICES = [
  {
    id: 'manual_copy',
    label: 'Copier-coller la ligne print() autant de fois que nécessaire',
  },
  {
    id: 'automate_structure',
    label:
      'Utiliser une structure permettant de répéter automatiquement une instruction avec une valeur qui change',
  },
  {
    id: 'impossible',
    label: "Ce n'est pas possible en Python : il faut obligatoirement une ligne par nombre",
  },
];

export function DiscoveryPage({
  learnerState,
  onStateUpdate,
  onProceedToStyle1,
}: DiscoveryPageProps) {
  const [selected, setSelected] = useState<string>(learnerState.session.intro_choice || '');
  const [feedback, setFeedback] = useState<string | null>(
    learnerState.session.intro_correct
      ? 'Excellente intuition ! Vous êtes prêt à découvrir comment automatiser cette répétition à travers trois styles didactiques.'
      : null
  );
  const [isCorrect, setIsCorrect] = useState<boolean>(learnerState.session.intro_correct);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleValidate = async () => {
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.submitIntroChoice(
        learnerState.learner.id,
        learnerState.session.id,
        selected
      );
      setIsCorrect(res.correct);
      setFeedback(res.feedback);
      onStateUpdate(res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la validation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2.5">
        <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
          Étape 2 · Découverte du problème algorithmique
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white">
          Mission : Comprendre la répétition en algorithmique
        </h1>
        <p className="text-base sm:text-lg text-[#64748B] dark:text-slate-300 max-w-3xl leading-relaxed">
          Avant d'étudier la syntaxe Python, posons le problème fondamental : comment afficher les
          nombres de <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-300">1</span> à{' '}
          <span className="font-mono font-semibold text-[#2563EB] dark:text-blue-300">5</span> sans écrire cinq
          instructions <code className="font-mono text-[#2563EB] dark:text-blue-300">print()</code> différentes ?
        </p>
      </div>

      {/* Comparaison Approche A vs Approche B */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="surface-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
              Approche A — Instructions répétées
            </h2>
            <span className="text-xs font-mono text-[#64748B] dark:text-slate-400">5 lignes</span>
          </div>
          <pre className="code-panel p-4 font-mono text-sm text-slate-200 leading-relaxed overflow-x-auto">
{`print(1)
print(2)
print(3)
print(4)
print(5)`}
          </pre>
          <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
            Cette méthode fonctionne pour 5 nombres, mais elle deviendrait fastidieuse et source
            d'erreurs s'il fallait afficher jusqu'à 100 ou 10 000.
          </p>
        </div>

        <div className="surface-card p-6 space-y-4 border-[#2563EB]/25">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
              Approche B — Une solution automatisée à découvrir
            </h2>
            <span className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
              2 lignes
            </span>
          </div>
          <div className="code-panel p-4 font-mono text-sm text-blue-200 leading-relaxed space-y-1.5">
            <p className="text-slate-400"># Mécanisme itératif à explorer</p>
            <p>
              <span className="text-teal-300">[Structure de répétition]</span> valeur{' '}
              <span className="text-slate-400">de 1 à 5 :</span>
            </p>
            <p className="pl-6">print(valeur)</p>
          </div>
          <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
            L'ordinateur exécute une seule instruction d'affichage en faisant évoluer
            automatiquement la valeur à chaque passage.
          </p>
        </div>
      </div>

      {/* Question interactive de mise en curiosité */}
      <div className="surface-card p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-[#2563EB] dark:text-blue-400 shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
              Comment pourrait-on automatiser cette répétition ?
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
              Choisissez la proposition qui vous semble la plus pertinente en algorithmique.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {DISCOVERY_CHOICES.map((opt) => {
            const active = selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelected(opt.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-medium'
                    : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-300 hover:border-[#94A3B8] dark:hover:border-slate-600'
                }`}
              >
                <span className="text-sm sm:text-base">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {feedback && (
          <div
            className={`p-4 rounded-xl border text-sm sm:text-base leading-relaxed flex items-start gap-3 ${
              isCorrect
                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/35 text-emerald-900 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/35 text-amber-900 dark:text-amber-200'
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            )}
            <span>{feedback}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            disabled={!selected || submitting}
            onClick={handleValidate}
            className="btn-primary px-5 py-2.5 rounded-xl text-sm cursor-pointer"
          >
            {submitting ? 'Vérification...' : 'Valider mon idée'}
          </button>

          {isCorrect && (
            <button
              type="button"
              onClick={onProceedToStyle1}
              className="btn-secondary px-5 py-2.5 rounded-xl text-sm border-[#0D9488]/40 text-[#0D9488] dark:text-teal-300 flex items-center gap-2 cursor-pointer"
            >
              <span>Découvrir le Style 1 — Démonstration</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
