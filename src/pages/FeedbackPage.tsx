import React, { useState } from 'react';
import { ArrowRight, ClipboardCheck } from 'lucide-react';
import { api } from '../services/api';
import type { LearnerState } from '../types';

interface FeedbackPageProps {
  learnerState: LearnerState;
  onStateUpdate: (state: LearnerState) => void;
  onProceedToReport: () => void;
}

const LIKERT_CRITERIA = [
  { key: 'comprehension', label: '1. Facilité de compréhension' },
  { key: 'clarte', label: '2. Clarté des explications' },
  { key: 'participation', label: '3. Participation active' },
  { key: 'motivation', label: '4. Motivation' },
  { key: 'autonomie', label: '5. Autonomie' },
  { key: 'memorisation', label: '6. Facilité de mémorisation' },
  { key: 'confiance', label: "7. Confiance dans la résolution d'exercices" },
];

const STYLES = [
  { id: 'style_1', label: 'Style 1 — Démonstration magistrale' },
  { id: 'style_2', label: 'Style 2 — Questionnement guidé' },
  { id: 'style_3', label: 'Style 3 — Recherche autonome' },
];

function buildDefaultRatings() {
  const obj: Record<string, Record<string, number>> = {};
  for (const st of STYLES) {
    obj[st.id] = {};
    for (const c of LIKERT_CRITERIA) {
      obj[st.id][c.key] = 3;
    }
  }
  return obj;
}

export function FeedbackPage({
  learnerState,
  onStateUpdate,
  onProceedToReport,
}: FeedbackPageProps) {
  const existing = learnerState.feedback;
  const [ratings, setRatings] = useState<Record<string, Record<string, number>>>(
    existing?.ratings && Object.keys(existing.ratings).length === 3
      ? existing.ratings
      : buildDefaultRatings()
  );
  const [easiestStyle, setEasiestStyle] = useState<string>(existing?.easiest_style || '');
  const [mostActiveStyle, setMostActiveStyle] = useState<string>(existing?.most_active_style || '');
  const [mostAutonomousStyle, setMostAutonomousStyle] = useState<string>(
    existing?.most_autonomous_style || ''
  );
  const [preferredStyle, setPreferredStyle] = useState<string>(existing?.preferred_style || '');
  const [whyPreferred, setWhyPreferred] = useState<string>(existing?.why_preferred || '');
  const [comment, setComment] = useState<string>(existing?.comment || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setRatingValue = (styleId: string, criterionKey: string, val: number) => {
    setRatings((prev) => ({
      ...prev,
      [styleId]: {
        ...prev[styleId],
        [criterionKey]: val,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!easiestStyle || !mostActiveStyle || !mostAutonomousStyle || !preferredStyle) {
      setError('Veuillez sélectionner un style pour chacune des quatre questions comparatives.');
      return;
    }
    if (!whyPreferred.trim()) {
      setError('Veuillez expliquer brièvement pourquoi vous avez préféré ce style.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.submitFeedback({
        learner_id: learnerState.learner.id,
        session_id: learnerState.session.id,
        ratings,
        easiest_style: easiestStyle,
        most_active_style: mostActiveStyle,
        most_autonomous_style: mostAutonomousStyle,
        preferred_style: preferredStyle,
        why_preferred: whyPreferred,
        comment,
      });
      onStateUpdate(res.state);
      onProceedToReport();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2.5 max-w-3xl">
        <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
          Étape 8 · Évaluation scientifique de l'expérience
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white">
          Évaluez votre expérience d'apprentissage
        </h1>
        <p className="text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
          Vos perceptions permettent d'analyser l'impact réel de chaque style didactique sur votre
          compréhension, votre participation et votre autonomie. Notez chaque critère de 1 (très
          faible) à 5 (très élevé).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Échelle de Likert 1 à 5 sur les 3 styles */}
        <div className="surface-card overflow-hidden">
          <div className="p-6 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center gap-2.5">
            <ClipboardCheck className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
              Évaluation comparative sur 7 critères (échelle de 1 à 5)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 text-xs font-semibold text-[#64748B] dark:text-slate-300">
                  <th className="py-3.5 px-5 min-w-[230px]">Critère d'évaluation</th>
                  {STYLES.map((st) => (
                    <th key={st.id} className="py-3.5 px-4 min-w-[200px]">
                      {st.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800/80 text-sm">
                {LIKERT_CRITERIA.map((criterion) => (
                  <tr key={criterion.key}>
                    <td className="py-4 px-5 font-medium text-[#172033] dark:text-slate-200">
                      {criterion.label}
                    </td>
                    {STYLES.map((st) => {
                      const val = ratings[st.id]?.[criterion.key] ?? 3;
                      return (
                        <td key={st.id} className="py-4 px-4">
                          <div className="flex items-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((score) => (
                              <button
                                key={score}
                                type="button"
                                onClick={() => setRatingValue(st.id, criterion.key, score)}
                                className={`w-8 h-8 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer ${
                                  val === score
                                    ? 'bg-[#2563EB] text-white'
                                    : 'bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-300 hover:border-[#2563EB]'
                                }`}
                              >
                                {score}
                              </button>
                            ))}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Questions comparatives directes */}
        <div className="surface-card p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
            Synthèse de vos préférences pédagogiques
          </h2>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                label: 'Quel style vous a semblé le plus facile à comprendre ?',
                value: easiestStyle,
                setter: setEasiestStyle,
              },
              {
                label: 'Quel style vous a permis de participer le plus activement ?',
                value: mostActiveStyle,
                setter: setMostActiveStyle,
              },
              {
                label: "Quel style vous a demandé le plus d'autonomie ?",
                value: mostAutonomousStyle,
                setter: setMostAutonomousStyle,
              },
              {
                label: 'Quel style avez-vous préféré ?',
                value: preferredStyle,
                setter: setPreferredStyle,
              },
            ].map((q) => (
              <div key={q.label} className="surface-elevated p-4 space-y-3">
                <p className="text-sm font-medium text-[#172033] dark:text-slate-100">{q.label}</p>
                <div className="space-y-2">
                  {STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => q.setter(st.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer ${
                        q.value === st.id
                          ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172033] dark:text-white font-semibold'
                          : 'bg-white dark:bg-[#0B1120] border-[#E2E8F0] dark:border-slate-800 text-[#172033] dark:text-slate-300 hover:border-[#94A3B8] dark:hover:border-slate-600'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="why-pref"
                className="block text-sm font-medium text-[#172033] dark:text-slate-200 mb-2"
              >
                Pourquoi avez-vous préféré ce style ?
              </label>
              <textarea
                id="why-pref"
                rows={3}
                value={whyPreferred}
                onChange={(e) => setWhyPreferred(e.target.value)}
                placeholder="Expliquez ce qui a fait la différence pour votre compréhension..."
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-sm text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label
                htmlFor="fb-comment"
                className="block text-sm font-medium text-[#172033] dark:text-slate-200 mb-2"
              >
                Commentaire libre (optionnel)
              </label>
              <textarea
                id="fb-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Remarques sur la clarté du parcours, la difficulté ou votre ressenti..."
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-sm text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary px-6 py-3 rounded-xl text-sm flex items-center gap-2 cursor-pointer"
            >
              <span>
                {submitting ? 'Génération du bilan...' : 'Enregistrer et générer mon bilan personnalisé'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
