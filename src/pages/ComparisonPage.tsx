import { useMemo } from 'react';
import { ArrowRight, Scale } from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import { ChartCanvas } from '../components/ChartCanvas';
import type { LearnerState } from '../types';

interface ComparisonPageProps {
  isDark: boolean;
  learnerState: LearnerState | null;
  onProceedToAssessment: () => void;
}

const COMPARISON_ROWS = [
  {
    criterion: "Rôle de l'enseignant",
    s1: 'Transmetteur, démonstrateur et garant de la structure du savoir.',
    s2: 'Médiateur qui questionne, relance et fournit des indices ciblés.',
    s3: 'Concepteur de situation-problème ; n’intervient qu’en dernier recours.',
  },
  {
    criterion: "Rôle de l'apprenant",
    s1: 'Observateur attentif qui assimile et vérifie sa compréhension.',
    s2: 'Co-constructeur actif qui formule des hypothèses et répond.',
    s3: 'Chercheur autonome qui explore, teste et corrige ses erreurs.',
  },
  {
    criterion: 'Interaction pédagogique',
    s1: 'Principalement descendante (enseignant → apprenant).',
    s2: 'Dialogique et bidirectionnelle tout au long du raisonnement.',
    s3: 'Interaction directe entre l’apprenant et l’environnement de test.',
  },
  {
    criterion: 'Niveau de guidage',
    s1: 'Très élevé : chemin balisé du début à la fin.',
    s2: 'Intermédiaire et progressif selon les réponses.',
    s3: 'Minimal : indices optionnels à la demande.',
  },
  {
    criterion: 'Activité cognitive',
    s1: 'Compréhension, décodage syntaxique et mémorisation.',
    s2: 'Observation, inférence, prédiction et formulation de règles.',
    s3: 'Résolution de problème, transfert et débogage autonome.',
  },
  {
    criterion: 'Autonomie',
    s1: 'Faible durant l’exposition, ciblée lors du quiz.',
    s2: 'Encadrée : liberté de réflexion dans un cadre séquencé.',
    s3: 'Élevée : prise de décision complète sur le code écrit.',
  },
  {
    criterion: 'Rétroaction (Feedback)',
    s1: 'Correction immédiate à l’issue de la démonstration.',
    s2: 'Encouragements et indices immédiats à chaque étape.',
    s3: 'Diagnostic technique immédiat sur le code soumis (AST).',
  },
  {
    criterion: 'Avantages principaux',
    s1: 'Gain de temps, clarté conceptuelle rapide, faible anxiété.',
    s2: 'Engagement fort, compréhension profonde du « pourquoi ».',
    s3: 'Mémorisation durable, transfert pratique et confiance.',
  },
  {
    criterion: 'Limites éventuelles',
    s1: 'Risque de passivité ou d’illusion de maîtrise.',
    s2: 'Temps d’apprentissage plus long, exige une attention soutenue.',
    s3: 'Risque de blocage ou de frustration sans prérequis suffisants.',
  },
];

export function ComparisonPage({
  isDark,
  learnerState,
  onProceedToAssessment,
}: ComparisonPageProps) {
  const s1 = learnerState?.styles['1'];
  const s2 = learnerState?.styles['2'];
  const s3 = learnerState?.styles['3'];

  const hasPersonalData = Boolean(s1?.completed || s2?.completed || s3?.completed);

  const scoreBarConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: ['Style 1 · Démonstration', 'Style 2 · Guidé', 'Style 3 · Autonome'],
        datasets: [
          {
            label: 'Votre score (%)',
            data: [s1?.score ?? 0, s2?.score ?? 0, s3?.score ?? 0],
            backgroundColor: ['#2563EB', '#0D9488', '#0284C7'],
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
          },
          x: {
            grid: { display: false },
          },
        },
        plugins: {
          legend: { display: true },
        },
      },
    }),
    [s1?.score, s2?.score, s3?.score]
  );

  const durationBarConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: ['Style 1 · Démonstration', 'Style 2 · Guidé', 'Style 3 · Autonome'],
        datasets: [
          {
            label: 'Temps passé (secondes)',
            data: [
              s1?.duration_seconds ?? 0,
              s2?.duration_seconds ?? 0,
              s3?.duration_seconds ?? 0,
            ],
            backgroundColor: ['rgba(37, 99, 235, 0.72)', 'rgba(13, 148, 136, 0.72)', 'rgba(2, 132, 199, 0.72)'],
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
          },
          x: {
            grid: { display: false },
          },
        },
        plugins: {
          legend: { display: true },
        },
      },
    }),
    [s1?.duration_seconds, s2?.duration_seconds, s3?.duration_seconds]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2.5 max-w-3xl">
          <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
            Analyse comparative des expériences
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white">
            Comparer les trois expériences d'apprentissage
          </h1>
          <p className="text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            Vous venez de parcourir un même concept algorithmique selon trois postures
            didactiques distinctes. Mettons en regard leurs caractéristiques et vos résultats réels.
          </p>
        </div>

        {learnerState && (
          <button
            type="button"
            onClick={onProceedToAssessment}
            className="btn-primary px-5 py-3 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap self-start cursor-pointer"
          >
            <span>Passer à l'évaluation finale</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Graphiques des résultats réels de l'apprenant */}
      {hasPersonalData ? (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="surface-card p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
              Vos scores obtenus par style didactique
            </h2>
            <ChartCanvas
              isDark={isDark}
              config={scoreBarConfig}
              ariaLabel="Graphique des scores par style didactique"
            />
          </div>
          <div className="surface-card p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
              Temps consacré à chaque approche
            </h2>
            <ChartCanvas
              isDark={isDark}
              config={durationBarConfig}
              ariaLabel="Graphique du temps passé par style didactique"
            />
          </div>
        </div>
      ) : (
        <div className="surface-card p-6 text-sm text-[#64748B] dark:text-slate-400">
          Complétez les Styles 1, 2 et 3 dans votre parcours pour visualiser vos graphiques de
          scores et de durée personnels ci-dessus.
        </div>
      )}

      {/* Tableau comparatif complet sur les 9 critères */}
      <div className="surface-card overflow-hidden">
        <div className="p-6 border-b border-[#E2E8F0] dark:border-slate-800">
          <h2 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
            Grille didactique comparative
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 text-xs font-semibold text-[#64748B] dark:text-slate-300">
                <th className="py-3.5 px-5 w-48">Dimension pédagogique</th>
                <th className="py-3.5 px-5">Style 1 · Démonstration magistrale</th>
                <th className="py-3.5 px-5">Style 2 · Questionnement guidé</th>
                <th className="py-3.5 px-5">Style 3 · Recherche autonome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800/80 text-sm">
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.criterion}
                  className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-4 px-5 font-semibold text-[#2563EB] dark:text-blue-300 align-top">
                    {row.criterion}
                  </td>
                  <td className="py-4 px-5 text-[#172033] dark:text-slate-300 align-top leading-relaxed">
                    {row.s1}
                  </td>
                  <td className="py-4 px-5 text-[#172033] dark:text-slate-300 align-top leading-relaxed">
                    {row.s2}
                  </td>
                  <td className="py-4 px-5 text-[#172033] dark:text-slate-300 align-top leading-relaxed">
                    {row.s3}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nuance scientifique : aucune approche n'est universellement supérieure */}
      <div className="surface-soft-blue p-6 sm:p-8 flex items-start gap-4">
        <Scale className="w-6 h-6 text-[#2563EB] dark:text-blue-400 shrink-0 mt-1" />
        <div className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
            Complémentarité des approches didactiques
          </h2>
          <p className="text-sm sm:text-base text-[#172033] dark:text-slate-300 leading-relaxed">
            Ces trois styles répondent à des moments et à des profils d'apprentissage différents.
            Aucune approche n'est universellement supérieure aux autres : la démonstration sécurise
            la découverte initiale, le questionnement guidé développe la compréhension conceptuelle,
            et la recherche autonome consolide la maîtrise pratique et la confiance.
          </p>
        </div>
      </div>
    </div>
  );
}
