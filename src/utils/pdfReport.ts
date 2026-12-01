import { jsPDF } from 'jspdf';
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  RadarController,
  PointElement,
  LineElement,
  Filler,
  Legend,
  type ChartConfiguration,
} from 'chart.js';
import type { LearnerState } from '../types';
import { formatDuration } from './formatDuration';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  RadarController,
  PointElement,
  LineElement,
  Filler,
  Legend
);

const STYLE_LABELS: Record<string, string> = {
  style_1: 'Style 1 - Démonstration magistrale',
  style_2: 'Style 2 - Questionnement guidé',
  style_3: 'Style 3 - Recherche autonome',
};

export const REPORT_STAGE_CHECKLIST: Array<{ id: string; label: string }> = [
  { id: 'onboarding', label: 'Inscription étudiant' },
  { id: 'discovery', label: 'Découverte du problème' },
  { id: 'style_1', label: 'Style 1 - Démonstration' },
  { id: 'style_2', label: 'Style 2 - Questionnement guidé' },
  { id: 'style_3', label: 'Style 3 - Recherche autonome' },
  { id: 'comparison', label: 'Comparaison des styles' },
  { id: 'assessment', label: 'Évaluation finale (15 Q)' },
  { id: 'feedback', label: "Questionnaire d'expérience" },
];

function toPdfText(raw: string | null | undefined): string {
  if (!raw) return '';
  return String(raw)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D\u00AB\u00BB]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2192/g, '->')
    .replace(/\u2026/g, '...');
}

function sanitizeFilePart(raw: string): string {
  return (
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'etudiant'
  );
}

function renderOffscreenChartPng(
  config: ChartConfiguration,
  width = 640,
  height = 360
): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const chart = new Chart(ctx, {
      ...config,
      options: {
        ...config.options,
        responsive: false,
        animation: false,
      },
    });

    // Composite sur fond blanc pur pour garantir la lisibilité sur papier PDF
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const outCtx = out.getContext('2d');
    if (!outCtx) {
      chart.destroy();
      return null;
    }
    outCtx.fillStyle = '#FFFFFF';
    outCtx.fillRect(0, 0, width, height);
    outCtx.drawImage(canvas, 0, 0);
    const dataUrl = out.toDataURL('image/png', 1.0);
    chart.destroy();
    return dataUrl;
  } catch {
    return null;
  }
}

export function extractStyle3Reflections(
  learnerState: LearnerState
): Array<{ label: string; value: string }> {
  const s3 = learnerState.styles['3'];
  const meta = (s3?.metadata || {}) as Record<string, unknown>;
  let parsed: Record<string, unknown> = {};
  if (s3?.reflection_text) {
    try {
      const obj = JSON.parse(s3.reflection_text);
      if (obj && typeof obj === 'object') {
        parsed = obj as Record<string, unknown>;
      }
    } catch {
      parsed = {};
    }
  }
  const metaRefs =
    meta.reflections && typeof meta.reflections === 'object'
      ? (meta.reflections as Record<string, unknown>)
      : {};
  const merged = { ...metaRefs, ...parsed };

  const items: Array<{ label: string; value: string }> = [];
  const pushIfPresent = (key: string, label: string) => {
    const val = typeof merged[key] === 'string' ? merged[key].trim() : '';
    if (val) items.push({ label, value: val });
  };

  pushIfPresent('how_started', 'Comment l\'élève a commencé');
  pushIfPresent('chosen_strategy', 'Stratégie choisie');
  pushIfPresent('main_difficulty', 'Difficulté principale');
  pushIfPresent('difficulties', 'Difficultés rencontrées');
  pushIfPresent('strategy', 'Stratégie adoptée');
  pushIfPresent('needed_hints', 'Recours aux indices');

  return items;
}

export function computeJourneyProgress(learnerState: LearnerState): {
  completedCount: number;
  totalCount: number;
  percentage: number;
  allCompleted: boolean;
} {
  const completedSet = new Set(learnerState.session.completed_stages || []);
  const completedCount = REPORT_STAGE_CHECKLIST.filter((st) => completedSet.has(st.id)).length;
  const totalCount = REPORT_STAGE_CHECKLIST.length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  const allCompleted =
    completedCount === totalCount || Boolean(learnerState.session.completed_at);
  return { completedCount, totalCount, percentage, allCompleted };
}

export function downloadStudentReportPdf(learnerState: LearnerState): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  const s1 = learnerState.styles['1'];
  const s2 = learnerState.styles['2'];
  const s3 = learnerState.styles['3'];
  const fb = learnerState.feedback;
  const assess = learnerState.assessment;
  const progress = computeJourneyProgress(learnerState);

  const fullName =
    learnerState.learner.last_name || learnerState.learner.first_name
      ? `${learnerState.learner.first_name} ${learnerState.learner.last_name}`.trim()
      : learnerState.learner.display_name;

  // Bandeau d'en-tête
  doc.setFillColor(23, 32, 51);
  doc.roundedRect(margin, y, contentWidth, 28, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text("DIDACTIC LAB - Bilan d'apprentissage individuel", margin + 5, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  const statusLabel = progress.allCompleted
    ? 'Statut : Toutes les étapes terminées'
    : `Statut : En cours (${progress.completedCount}/${progress.totalCount} étapes)`;
  doc.text(
    toPdfText(`Étudiant : ${fullName}   |   Progression : ${progress.percentage}%   |   ${statusLabel}`),
    margin + 5,
    y + 18
  );
  doc.text(
    toPdfText(
      `Date du bilan : ${learnerState.report?.generated_at || learnerState.session.updated_at}`
    ),
    margin + 5,
    y + 23.5
  );
  y += 35;

  // Section 1 : Étapes du parcours
  ensureSpace(42);
  doc.setTextColor(23, 32, 51);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('1. Validation des étapes du parcours', margin, y);
  y += 5;

  const completedSet = new Set(learnerState.session.completed_stages || []);
  const colWidth = (contentWidth - 6) / 2;
  REPORT_STAGE_CHECKLIST.forEach((stage, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const xPos = margin + col * (colWidth + 6);
    const yPos = y + row * 7.5;
    const done = completedSet.has(stage.id);

    doc.setFillColor(done ? 240 : 248, done ? 253 : 250, done ? 250 : 252);
    doc.setDrawColor(done ? 13 : 203, done ? 148 : 213, done ? 136 : 225);
    doc.roundedRect(xPos, yPos, colWidth, 6.2, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(23, 32, 51);
    doc.text(toPdfText(stage.label), xPos + 2.5, yPos + 4.2);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(done ? 13 : 100, done ? 148 : 116, done ? 136 : 139);
    doc.text(done ? 'Terminée' : 'En attente', xPos + colWidth - 2.5, yPos + 4.2, {
      align: 'right',
    });
  });
  y += Math.ceil(REPORT_STAGE_CHECKLIST.length / 2) * 7.5 + 6;

  // Section 2 : Synthèse des performances (4 cartes)
  ensureSpace(34);
  doc.setTextColor(23, 32, 51);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('2. Synthèse des scores par étape', margin, y);
  y += 5;

  const cards = [
    {
      title: 'Style 1 | Démonstration',
      value: s1?.completed ? `${s1.score}%` : 'Non terminé',
      sub: `Durée : ${formatDuration(s1?.duration_seconds ?? 0)}`,
      color: [37, 99, 235] as [number, number, number],
    },
    {
      title: 'Style 2 | Guidé',
      value: s2?.completed ? `${s2.score}%` : 'Non terminé',
      sub: `Durée : ${formatDuration(s2?.duration_seconds ?? 0)} | Indices : ${s2?.hints_used ?? 0}`,
      color: [13, 148, 136] as [number, number, number],
    },
    {
      title: 'Style 3 | Autonome',
      value: s3?.completed ? `${s3.score}%` : 'Non terminé',
      sub: `Durée : ${formatDuration(s3?.duration_seconds ?? 0)} | Indices : ${s3?.hints_used ?? 0}`,
      color: [2, 132, 199] as [number, number, number],
    },
    {
      title: 'Évaluation finale',
      value: assess ? `${assess.score}/${assess.total_questions} (${assess.percentage}%)` : 'Non soumise',
      sub: `Durée : ${formatDuration(assess?.duration_seconds ?? 0)}`,
      color: [5, 150, 105] as [number, number, number],
    },
  ];

  const cardGap = 3.5;
  const cardW = (contentWidth - cardGap * 3) / 4;
  cards.forEach((c, i) => {
    const cx = margin + i * (cardW + cardGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(cx, y, cardW, 21, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(toPdfText(c.title), cx + 2.5, y + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(c.color[0], c.color[1], c.color[2]);
    doc.text(toPdfText(c.value), cx + 2.5, y + 12.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(toPdfText(c.sub), cx + 2.5, y + 17.5);
  });
  y += 28;

  // Section 3 : Graphiques Chart.js rendus en haute netteté sur fond blanc
  const barChartPng = renderOffscreenChartPng({
    type: 'bar',
    data: {
      labels: ['Style 1', 'Style 2', 'Style 3', 'Éval. finale'],
      datasets: [
        {
          label: 'Score (%)',
          data: [s1?.score ?? 0, s2?.score ?? 0, s3?.score ?? 0, assess?.percentage ?? 0],
          backgroundColor: ['#2563EB', '#0D9488', '#0284C7', '#059669'],
          borderRadius: 6,
        },
      ],
    },
    options: {
      scales: {
        y: { beginAtZero: true, max: 100, ticks: { color: '#475569' } },
        x: { grid: { display: false }, ticks: { color: '#172033' } },
      },
      plugins: { legend: { display: false } },
    },
  });

  const radarChartPng = fb
    ? renderOffscreenChartPng({
        type: 'radar',
        data: {
          labels: [
            'Compréhension',
            'Clarté',
            'Participation',
            'Motivation',
            'Autonomie',
            'Mémorisation',
            'Confiance',
          ],
          datasets: [
            {
              label: 'Style 1',
              data: [
                'comprehension',
                'clarte',
                'participation',
                'motivation',
                'autonomie',
                'memorisation',
                'confiance',
              ].map((k) => fb.ratings?.style_1?.[k] ?? 0),
              borderColor: '#2563EB',
              backgroundColor: 'rgba(37, 99, 235, 0.16)',
            },
            {
              label: 'Style 2',
              data: [
                'comprehension',
                'clarte',
                'participation',
                'motivation',
                'autonomie',
                'memorisation',
                'confiance',
              ].map((k) => fb.ratings?.style_2?.[k] ?? 0),
              borderColor: '#0D9488',
              backgroundColor: 'rgba(13, 148, 136, 0.16)',
            },
            {
              label: 'Style 3',
              data: [
                'comprehension',
                'clarte',
                'participation',
                'motivation',
                'autonomie',
                'memorisation',
                'confiance',
              ].map((k) => fb.ratings?.style_3?.[k] ?? 0),
              borderColor: '#0284C7',
              backgroundColor: 'rgba(2, 132, 199, 0.14)',
            },
          ],
        },
        options: {
          scales: {
            r: {
              min: 0,
              max: 5,
              ticks: { stepSize: 1, color: '#475569', backdropColor: 'transparent' },
              pointLabels: { color: '#172033', font: { size: 11 } },
            },
          },
          plugins: {
            legend: { display: true, labels: { color: '#172033' } },
          },
        },
      })
    : null;

  if (barChartPng) {
    ensureSpace(64);
    doc.setTextColor(23, 32, 51);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text('3. Analyse graphique des performances et ressentis', margin, y);
    y += 5;

    const chartW = radarChartPng ? (contentWidth - 6) / 2 : contentWidth * 0.65;
    const chartH = 50;
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, chartW, chartH + 6, 2, 2, 'D');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('Performance par étape (%)', margin + 3, y + 4.5);
    doc.addImage(barChartPng, 'PNG', margin + 2, y + 6, chartW - 4, chartH - 2);

    if (radarChartPng) {
      const rx = margin + chartW + 6;
      doc.roundedRect(rx, y, chartW, chartH + 6, 2, 2, 'D');
      doc.text('Profil ressenti sur 7 critères (1-5)', rx + 3, y + 4.5);
      doc.addImage(radarChartPng, 'PNG', rx + 2, y + 6, chartW - 4, chartH - 2);
    }
    y += chartH + 12;
  }

  // Section 4 : Préférences et perception didactique
  ensureSpace(40);
  doc.setTextColor(23, 32, 51);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('4. Préférences et perception didactique', margin, y);
  y += 5;

  if (fb) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const lines: string[] = [
      `Style préféré : ${STYLE_LABELS[fb.preferred_style] || fb.preferred_style}`,
      `Style le plus facile : ${STYLE_LABELS[fb.easiest_style] || fb.easiest_style}`,
      `Style le plus actif : ${STYLE_LABELS[fb.most_active_style] || fb.most_active_style}`,
      `Style le plus autonome : ${STYLE_LABELS[fb.most_autonomous_style] || fb.most_autonomous_style}`,
    ];
    if (fb.why_preferred) {
      lines.push(`Justification : "${fb.why_preferred}"`);
    }
    if (fb.comment) {
      lines.push(`Commentaire libre : ${fb.comment}`);
    }

    lines.forEach((rawLine) => {
      const wrapped = doc.splitTextToSize(toPdfText(rawLine), contentWidth - 4);
      ensureSpace(wrapped.length * 5 + 2);
      doc.setTextColor(51, 65, 85);
      doc.text(wrapped, margin + 2, y + 2);
      y += wrapped.length * 4.8 + 1.5;
    });
    y += 3;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("Questionnaire d'expérience non encore soumis.", margin + 2, y + 3);
    y += 9;
  }

  // Section 5 : Réflexions personnelles
  ensureSpace(34);
  doc.setTextColor(23, 32, 51);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('5. Réflexions personnelles des styles 2 et 3', margin, y);
  y += 5;

  const s2Text = s2?.reflection_text?.trim()
    ? `Synthèse Style 2 : "${s2.reflection_text.trim()}"`
    : 'Synthèse Style 2 : Non renseignée';
  const s2Wrapped = doc.splitTextToSize(toPdfText(s2Text), contentWidth - 4);
  ensureSpace(s2Wrapped.length * 5 + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(s2Wrapped, margin + 2, y + 2);
  y += s2Wrapped.length * 4.8 + 3;

  const s3Refs = extractStyle3Reflections(learnerState);
  if (s3Refs.length > 0) {
    s3Refs.forEach((item) => {
      const wrapped = doc.splitTextToSize(
        toPdfText(`${item.label} : ${item.value}`),
        contentWidth - 4
      );
      ensureSpace(wrapped.length * 5 + 2);
      doc.text(wrapped, margin + 2, y + 2);
      y += wrapped.length * 4.8 + 1.5;
    });
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('Bilan métacognitif Style 3 : Non renseigné.', margin + 2, y + 2);
  }

  // Numérotation de pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      toPdfText(`DIDACTIC LAB | Bilan individuel - ${fullName}`),
      margin,
      pageHeight - 8
    );
    doc.text(`Page ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: 'right',
    });
  }

  const fileSlug = sanitizeFilePart(
    learnerState.learner.last_name || learnerState.learner.first_name
      ? `${learnerState.learner.last_name}_${learnerState.learner.first_name}`
      : learnerState.learner.display_name
  );
  doc.save(`Bilan_DIDACTIC_LAB_${fileSlug}.pdf`);
}
