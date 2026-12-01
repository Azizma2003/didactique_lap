import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowRight,
} from 'lucide-react';

interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

interface VideoChapter {
  id: number;
  start: number;
  end: number;
  title: string;
  narration: string;
  cues: SubtitleCue[];
}

const TOTAL_DURATION = 48;

const CHAPTERS: VideoChapter[] = [
  {
    id: 1,
    start: 0,
    end: 9,
    title: '01 · Découvrir DIDACTIC LAB',
    narration:
      "Bienvenue sur DIDACTIC LAB, la plateforme interactive de micro-apprentissage dédiée aux styles didactiques et à l'algorithmique.",
    cues: [
      {
        start: 0,
        end: 4.5,
        text: 'Bienvenue sur DIDACTIC LAB, votre laboratoire interactif de micro-apprentissage.',
      },
      {
        start: 4.5,
        end: 9,
        text: "Découvrez comment différentes approches pédagogiques transforment l'apprentissage de l'algorithmique.",
      },
    ],
  },
  {
    id: 2,
    start: 9,
    end: 19,
    title: '02 · Maîtriser la boucle FOR',
    narration:
      'Autour d’un concept essentiel, la boucle FOR en Python, vous passez de répétitions manuelles à une automatisation élégante avec range.',
    cues: [
      {
        start: 9,
        end: 14,
        text: 'Objectif central : maîtriser la boucle FOR et la fonction range() en Python.',
      },
      {
        start: 14,
        end: 19,
        text: 'Passez de cinq instructions répétées à deux lignes de code automatisées et dynamiques.',
      },
    ],
  },
  {
    id: 3,
    start: 19,
    end: 30,
    title: '03 · Vivre trois styles didactiques',
    narration:
      "Vous expérimentez trois méthodes successives : la démonstration magistrale, le questionnement guidé en dix étapes, puis la recherche autonome dans un éditeur sécurisé.",
    cues: [
      {
        start: 19,
        end: 23,
        text: "Style 1 : la démonstration magistrale avec simulateur d'exécution pas à pas.",
      },
      {
        start: 23,
        end: 26.5,
        text: 'Style 2 : le questionnement guidé en dix étapes pour construire la règle vous-même.',
      },
      {
        start: 26.5,
        end: 30,
        text: 'Style 3 : la recherche autonome dans un éditeur Python sécurisé avec retour instantané.',
      },
    ],
  },
  {
    id: 4,
    start: 30,
    end: 40,
    title: '04 · Comparer et valider ses acquis',
    narration:
      "Après la pratique, vous comparez les trois approches, testez vos connaissances avec quinze questions et évaluez votre ressenti pédagogique.",
    cues: [
      {
        start: 30,
        end: 35,
        text: 'Comparez les trois expériences sur neuf dimensions pédagogiques et vos propres résultats.',
      },
      {
        start: 35,
        end: 40,
        text: 'Validez vos acquis via quinze questions corrigées et notez chaque style sur sept critères.',
      },
    ],
  },
  {
    id: 5,
    start: 40,
    end: 48,
    title: '05 · Bilan personnalisé et suivi réel',
    narration:
      "Enfin, téléchargez votre bilan personnalisé en PDF. Chaque parcours alimente en temps réel le tableau de bord enseignant. Lancez votre parcours dès maintenant.",
    cues: [
      {
        start: 40,
        end: 44,
        text: 'Obtenez un bilan personnalisé illustré par des graphiques et exportable en PDF.',
      },
      {
        start: 44,
        end: 48,
        text: "Toutes vos données enrichissent le tableau de bord enseignant. Commencez votre parcours !",
      },
    ],
  },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function renderVideoFrame(
  ctx: CanvasRenderingContext2D,
  t: number,
  width: number,
  height: number,
  isDark: boolean
) {
  const palette = isDark
    ? {
        bgStart: '#0B1120',
        bgEnd: '#11192C',
        grid: 'rgba(148, 163, 184, 0.08)',
        cardBg: '#17223B',
        cardBorder: 'rgba(148, 163, 184, 0.2)',
        title: '#F1F5F9',
        subtitle: '#94A3B8',
        primary: '#3B82F6',
        secondary: '#14B8A6',
        softBlue: 'rgba(37, 99, 235, 0.16)',
        codeBg: '#090F1D',
      }
    : {
        bgStart: '#F7F9FC',
        bgEnd: '#EFF6FF',
        grid: 'rgba(37, 99, 235, 0.05)',
        cardBg: '#FFFFFF',
        cardBorder: '#E2E8F0',
        title: '#172033',
        subtitle: '#64748B',
        primary: '#2563EB',
        secondary: '#0D9488',
        softBlue: '#EFF6FF',
        codeBg: '#0F172A',
      };

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, palette.bgStart);
  bg.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  const gridStep = 64;
  for (let x = 0; x < width; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.fillStyle = palette.primary;
  ctx.font = '600 17px "Inter", sans-serif';
  ctx.fillText('DIDACTIC LAB  ·  PRÉSENTATION DE LA PLATEFORME', 64, 56);

  const chapter = CHAPTERS.find((c) => t >= c.start && t < c.end) || CHAPTERS[CHAPTERS.length - 1];
  ctx.fillStyle = palette.subtitle;
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(chapter.title, width - 64, 56);
  ctx.textAlign = 'left';

  if (t < 9) {
    const p = Math.min(1, t / 1.0);
    ctx.globalAlpha = p;

    ctx.fillStyle = palette.title;
    ctx.font = '700 52px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Apprenez l’algorithmique', 64, 178);
    ctx.fillStyle = palette.primary;
    ctx.fillText('à travers trois expériences.', 64, 244);

    ctx.fillStyle = palette.subtitle;
    ctx.font = '400 22px "Inter", sans-serif';
    ctx.fillText(
      'Un laboratoire pédagogique comparant trois styles didactiques en Python.',
      64,
      302
    );

    const cx = 960;
    const cy = 350;
    for (let i = 0; i < 3; i++) {
      const angle = t * 0.65 + (i * Math.PI * 2) / 3;
      const nx = cx + Math.cos(angle) * 140;
      const ny = cy + Math.sin(angle) * 108;
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.fillStyle = palette.cardBg;
      drawRoundedRect(ctx, nx - 64, ny - 32, 128, 64, 14);
      ctx.fill();
      ctx.strokeStyle = i === 1 ? palette.secondary : palette.primary;
      ctx.stroke();

      ctx.fillStyle = palette.title;
      ctx.font = '600 16px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Style ${i + 1}`, nx, ny + 6);
    }

    ctx.fillStyle = palette.primary;
    drawRoundedRect(ctx, cx - 72, cy - 34, 144, 68, 16);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('Boucle FOR', cx, cy + 7);
    ctx.textAlign = 'left';

    const tags = ['Observation & Raisonnement', 'Code Python sécurisé', 'Bilan & Données réelles'];
    tags.forEach((label, idx) => {
      const bx = 64 + idx * 245;
      ctx.fillStyle = palette.cardBg;
      drawRoundedRect(ctx, bx, 395, 225, 78, 14);
      ctx.fill();
      ctx.strokeStyle = palette.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = palette.secondary;
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillText(`0${idx + 1}`, bx + 20, 426);
      ctx.fillStyle = palette.title;
      ctx.font = '500 15px "Inter", sans-serif';
      ctx.fillText(label, bx + 20, 454);
    });
    ctx.globalAlpha = 1;
  } else if (t < 19) {
    const local = t - 9;
    ctx.fillStyle = palette.title;
    ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Concept cible : automatiser la répétition', 64, 146);

    ctx.fillStyle = palette.cardBg;
    drawRoundedRect(ctx, 64, 196, 470, 330, 16);
    ctx.fill();
    ctx.strokeStyle = palette.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#DC2626';
    ctx.font = '600 17px "Inter", sans-serif';
    ctx.fillText('Approche répétitive (5 instructions)', 92, 238);

    ctx.fillStyle = palette.codeBg;
    drawRoundedRect(ctx, 92, 260, 414, 238, 12);
    ctx.fill();

    ctx.font = '500 20px "JetBrains Mono", monospace';
    for (let i = 1; i <= 5; i++) {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(`print(${i})`, 118, 268 + i * 40);
    }

    ctx.fillStyle = palette.primary;
    ctx.font = '700 36px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('→', 585, 372);
    ctx.textAlign = 'left';

    ctx.fillStyle = palette.cardBg;
    drawRoundedRect(ctx, 635, 196, 580, 330, 16);
    ctx.fill();
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.secondary;
    ctx.font = '600 17px "Inter", sans-serif';
    ctx.fillText('Solution itérative en Python', 665, 238);

    ctx.fillStyle = palette.codeBg;
    drawRoundedRect(ctx, 665, 260, 520, 102, 12);
    ctx.fill();

    ctx.fillStyle = '#60A5FA';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('for i in range(1, 6):', 690, 302);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText('    print(i)', 690, 338);

    const activeIter = Math.min(5, Math.floor((local / 10) * 6) + 1);
    ctx.fillStyle = palette.softBlue;
    drawRoundedRect(ctx, 665, 380, 520, 118, 12);
    ctx.fill();
    ctx.fillStyle = palette.subtitle;
    ctx.font = '500 15px "Inter", sans-serif';
    ctx.fillText('Exécution pas à pas :', 685, 410);

    for (let step = 1; step <= 5; step++) {
      const sx = 685 + (step - 1) * 96;
      const isReached = step <= activeIter;
      ctx.fillStyle = isReached ? palette.secondary : palette.cardBg;
      drawRoundedRect(ctx, sx, 428, 82, 52, 10);
      ctx.fill();
      ctx.strokeStyle = isReached ? palette.secondary : palette.cardBorder;
      ctx.stroke();
      ctx.fillStyle = isReached ? '#FFFFFF' : palette.subtitle;
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`i = ${step}`, sx + 41, 460);
    }
    ctx.textAlign = 'left';
  } else if (t < 30) {
    const local = t - 19;
    const activeIdx = Math.min(2, Math.floor(local / 3.7));
    ctx.fillStyle = palette.title;
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Un même concept vécu selon 3 postures didactiques', 64, 145);

    const cards = [
      {
        num: 'Style 1',
        title: 'Démonstration magistrale',
        bullets: ['Code commenté cliquable', 'Simulateur « Itération suivante »', 'Quiz de vérification'],
      },
      {
        num: 'Style 2',
        title: 'Questionnement guidé',
        bullets: ['10 questions progressives', 'Indices sans dévoiler la réponse', 'Construction active du savoir'],
      },
      {
        num: 'Style 3',
        title: 'Recherche autonome',
        bullets: ['Défi Python nombres pairs', 'Éditeur & validateur AST sûr', 'Réflexion sur la stratégie'],
      },
    ];

    cards.forEach((card, idx) => {
      const cx = 64 + idx * 395;
      const isFocused = idx === activeIdx;
      ctx.fillStyle = palette.cardBg;
      drawRoundedRect(ctx, cx, 195, 365, 340, 16);
      ctx.fill();
      ctx.strokeStyle = isFocused ? palette.primary : palette.cardBorder;
      ctx.lineWidth = isFocused ? 2.5 : 1.5;
      ctx.stroke();

      ctx.fillStyle = isFocused ? palette.primary : palette.secondary;
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.fillText(card.num, cx + 28, 240);

      ctx.fillStyle = palette.title;
      ctx.font = '700 23px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(card.title, cx + 28, 282);

      card.bullets.forEach((b, bi) => {
        ctx.fillStyle = palette.subtitle;
        ctx.font = '400 16px "Inter", sans-serif';
        ctx.fillText(`•  ${b}`, cx + 28, 345 + bi * 50);
      });
    });
  } else if (t < 40) {
    const local = t - 30;
    const progressAnim = Math.min(1, local / 3.5);
    ctx.fillStyle = palette.title;
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Comparaison scientifique & Évaluation finale', 64, 145);

    ctx.fillStyle = palette.cardBg;
    drawRoundedRect(ctx, 64, 195, 550, 340, 16);
    ctx.fill();
    ctx.strokeStyle = palette.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.primary;
    ctx.font = '600 18px "Inter", sans-serif';
    ctx.fillText('Évaluation finale en 15 questions', 96, 242);

    const bars = [
      { label: 'Compréhension de range()', val: 0.92 },
      { label: 'Prédiction de sorties', val: 0.85 },
      { label: 'Construction de boucles', val: 0.88 },
    ];
    bars.forEach((bar, i) => {
      const y = 295 + i * 74;
      ctx.fillStyle = palette.title;
      ctx.font = '500 16px "Inter", sans-serif';
      ctx.fillText(bar.label, 96, y);

      ctx.fillStyle = isDark ? '#1E293B' : '#E2E8F0';
      drawRoundedRect(ctx, 96, y + 14, 480, 16, 8);
      ctx.fill();

      ctx.fillStyle = i === 1 ? palette.secondary : palette.primary;
      drawRoundedRect(ctx, 96, y + 14, 480 * bar.val * progressAnim, 16, 8);
      ctx.fill();
    });

    ctx.fillStyle = palette.cardBg;
    drawRoundedRect(ctx, 650, 195, 565, 340, 16);
    ctx.fill();
    ctx.strokeStyle = palette.cardBorder;
    ctx.stroke();

    ctx.fillStyle = palette.secondary;
    ctx.font = '600 18px "Inter", sans-serif';
    ctx.fillText('Évaluation du ressenti (7 critères · Échelle 1 à 5)', 682, 242);

    const rcx = 932;
    const rcy = 392;
    const radius = 112;
    const axes = 7;

    for (let ring = 1; ring <= 3; ring++) {
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.22)' : '#E2E8F0';
      ctx.beginPath();
      for (let i = 0; i <= axes; i++) {
        const a = (i * Math.PI * 2) / axes - Math.PI / 2;
        const rr = (radius * ring) / 3;
        const px = rcx + Math.cos(a) * rr;
        const py = rcy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    const vals = [0.85, 0.9, 0.75, 0.88, 0.92, 0.8, 0.86];
    ctx.fillStyle = 'rgba(37, 99, 235, 0.2)';
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    vals.forEach((v, i) => {
      const a = (i * Math.PI * 2) / axes - Math.PI / 2;
      const rr = radius * v * progressAnim;
      const px = rcx + Math.cos(a) * rr;
      const py = rcy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = palette.title;
    ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Bilan personnalisé & Tableau de bord enseignant', 64, 150);

    ctx.fillStyle = palette.cardBg;
    drawRoundedRect(ctx, 64, 200, 560, 325, 16);
    ctx.fill();
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.primary;
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Mon bilan d’apprentissage · Export PDF', 96, 250);
    ctx.fillStyle = palette.subtitle;
    ctx.font = '400 17px "Inter", sans-serif';
    ctx.fillText('• Scores comparés sur les 3 styles didactiques', 96, 305);
    ctx.fillText('• Style préféré et réflexions personnelles', 96, 350);
    ctx.fillText('• Graphiques interactifs et rapport imprimable', 96, 395);

    ctx.fillStyle = palette.cardBg;
    drawRoundedRect(ctx, 656, 200, 560, 325, 16);
    ctx.fill();
    ctx.strokeStyle = palette.secondary;
    ctx.stroke();

    ctx.fillStyle = palette.secondary;
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Espace Enseignant · Base SQLite réelle', 688, 250);
    ctx.fillStyle = palette.subtitle;
    ctx.font = '400 17px "Inter", sans-serif';
    ctx.fillText('• Suivi des apprenants et taux de réussite', 688, 305);
    ctx.fillText('• Identification des activités difficiles', 688, 350);
    ctx.fillText('• Export CSV complet pour analyse Master', 688, 395);
  }
}

interface PlatformVideoShowcaseProps {
  isDark: boolean;
  onStartJourney: () => void;
}

export function PlatformVideoShowcase({ isDark, onStartJourney }: PlatformVideoShowcaseProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [muted, setMuted] = useState(false);
  const lastSpokenChapterRef = useRef<number | null>(null);
  const currentTimeRef = useRef(0);

  const activeChapter = useMemo(
    () =>
      CHAPTERS.find((c) => currentTime >= c.start && currentTime < c.end) ||
      CHAPTERS[CHAPTERS.length - 1],
    [currentTime]
  );

  const activeSubtitle = useMemo(() => {
    for (const ch of CHAPTERS) {
      const cue = ch.cues.find((c) => currentTime >= c.start && currentTime < c.end);
      if (cue) return cue.text;
    }
    return CHAPTERS[CHAPTERS.length - 1].cues[1].text;
  }, [currentTime]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakChapter = useCallback(
    (chapter: VideoChapter) => {
      if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(chapter.narration);
        utter.lang = 'fr-FR';
        utter.rate = 1.0;
        utter.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const frVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('fr-fr')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
        if (frVoice) {
          utter.voice = frVoice;
        }
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignorer si le navigateur bloque speechSynthesis
      }
    },
    [muted]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderVideoFrame(ctx, currentTime, canvas.width, canvas.height, isDark);
  }, [currentTime, isDark]);

  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    let lastTimestamp = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const next = currentTimeRef.current + dt;

      if (next >= TOTAL_DURATION) {
        currentTimeRef.current = TOTAL_DURATION;
        setCurrentTime(TOTAL_DURATION);
        setIsPlaying(false);
        stopSpeech();
        return;
      }

      currentTimeRef.current = next;
      setCurrentTime(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, stopSpeech]);

  useEffect(() => {
    if (!isPlaying || muted) return;
    if (lastSpokenChapterRef.current !== activeChapter.id) {
      lastSpokenChapterRef.current = activeChapter.id;
      speakChapter(activeChapter);
    }
  }, [isPlaying, muted, activeChapter, speakChapter]);

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopSpeech();
    } else {
      if (currentTimeRef.current >= TOTAL_DURATION - 0.1) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
      }
      lastSpokenChapterRef.current = null;
      setIsPlaying(true);
    }
  };

  const handleSeek = (newTime: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION, newTime));
    currentTimeRef.current = clamped;
    setCurrentTime(clamped);
    lastSpokenChapterRef.current = null;
    if (isPlaying && !muted) {
      const targetCh =
        CHAPTERS.find((c) => clamped >= c.start && clamped < c.end) || CHAPTERS[0];
      lastSpokenChapterRef.current = targetCh.id;
      speakChapter(targetCh);
    } else {
      stopSpeech();
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) {
      stopSpeech();
    } else if (isPlaying) {
      lastSpokenChapterRef.current = activeChapter.id;
      speakChapter(activeChapter);
    }
  };

  const handleReplay = () => {
    currentTimeRef.current = 0;
    setCurrentTime(0);
    lastSpokenChapterRef.current = null;
    setIsPlaying(true);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-[#0D9488] dark:text-teal-400">
            Présentation vidéo · Voix française et sous-titres synchronisés
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#172033] dark:text-white">
            Comprendre DIDACTIC LAB en moins d'une minute
          </h2>
          <p className="text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            Lancez la présentation animée pour découvrir le contenu du micro-cours, les trois
            styles didactiques et ce que vous allez maîtriser.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartJourney}
          className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 whitespace-nowrap self-start cursor-pointer"
        >
          <span>Passer directement au parcours</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="surface-card overflow-hidden">
        {/* Cadre vidéo 16:9 */}
        <div className="relative aspect-video bg-[#F7F9FC] dark:bg-[#0B1120] w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="w-full h-full block object-contain"
            aria-label="Vidéo animée de présentation de la plateforme DIDACTIC LAB"
          />

          {/* Overlay lecture initiale */}
          {!isPlaying && currentTime === 0 && (
            <button
              type="button"
              onClick={handleTogglePlay}
              className="absolute inset-0 flex flex-col items-center justify-center bg-[#172033]/25 hover:bg-[#172033]/15 dark:bg-slate-950/45 transition-colors cursor-pointer group"
              aria-label="Lancer la vidéo de présentation"
            >
              <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#2563EB] text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                <Play className="w-7 h-7 sm:w-8 sm:h-8 ml-1" />
              </span>
              <span className="mt-4 px-4 py-2 rounded-xl bg-white/95 dark:bg-slate-900/95 text-[#172033] dark:text-white font-display text-sm sm:text-base font-semibold shadow-sm border border-[#E2E8F0] dark:border-slate-700">
                Lancer la présentation (00:48 · Français)
              </span>
            </button>
          )}

          {/* Sous-titres synchronisés */}
          {showSubtitles && (
            <div className="absolute inset-x-4 bottom-4 sm:bottom-6 flex justify-center pointer-events-none">
              <p className="max-w-3xl px-4 py-2 rounded-xl bg-[#172033]/90 text-white text-center text-xs sm:text-base leading-snug shadow-md">
                {activeSubtitle}
              </p>
            </div>
          )}
        </div>

        {/* Barre de contrôle vidéo */}
        <div className="p-4 sm:px-6 bg-white dark:bg-[#11192C] border-t border-[#E2E8F0] dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={TOTAL_DURATION}
              step={0.1}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Progression de la vidéo"
              className="w-full accent-[#2563EB] cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="btn-primary px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>
                  {isPlaying ? 'Pause' : currentTime >= TOTAL_DURATION ? 'Revoir' : 'Lecture'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="btn-secondary p-2 rounded-xl cursor-pointer"
                title="Recommencer au début"
                aria-label="Recommencer la vidéo"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <span className="font-mono text-xs text-[#64748B] dark:text-slate-300 tabular-nums pl-1">
                {formatTime(currentTime)} / {formatTime(TOTAL_DURATION)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMute}
                className="btn-secondary px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#64748B]" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
                )}
                <span>{muted ? 'Voix coupée' : 'Voix FR active'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSubtitles((s) => !s)}
                className={`px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 border whitespace-nowrap cursor-pointer transition-colors ${
                  showSubtitles
                    ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB]/40 text-[#2563EB] dark:text-blue-300 font-medium'
                    : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-400'
                }`}
              >
                <Captions className="w-3.5 h-3.5" />
                <span>Sous-titres</span>
              </button>
            </div>
          </div>

          {/* Chapitres cliquables */}
          <div className="flex items-center gap-2 overflow-x-auto pt-1">
            {CHAPTERS.map((ch) => {
              const isCurrent = activeChapter.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSeek(ch.start + 0.05)}
                  className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 border border-[#2563EB]/30 font-medium'
                      : 'bg-[#F8FAFC] dark:bg-slate-900 text-[#64748B] dark:text-slate-400 border border-[#E2E8F0] dark:border-slate-800 hover:text-[#172033] dark:hover:text-slate-200'
                  }`}
                >
                  {ch.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
