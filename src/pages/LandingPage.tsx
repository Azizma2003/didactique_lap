import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Cpu,
  Layers,
  LineChart,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Code2,
} from 'lucide-react';
import { JoinBarcodeCard } from '../components/JoinBarcodeCard';
import { PlatformVideoShowcase } from '../components/PlatformVideoShowcase';
import type { StageId } from '../types';

interface LandingPageProps {
  isDark: boolean;
  hasActiveLearner: boolean;
  learnerName?: string;
  onStartJourney: () => void;
  onDiscoverPlatform: () => void;
  onNavigate: (stage: StageId) => void;
}

export function LandingPage({
  isDark,
  hasActiveLearner,
  learnerName,
  onStartJourney,
  onDiscoverPlatform,
  onNavigate,
}: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const heroImgSrc = isDark
    ? '/src/assets/images/hero_didactic_algorithm_1795205706617.jpg'
    : '/src/assets/images/hero_edtech_light_1795220778757.jpg';

  const timelineSteps = [
    { num: '01', title: 'Problème', desc: 'Identifier la répétition en algorithmique' },
    { num: '02', title: 'Style 1', desc: 'Démonstration magistrale guidée' },
    { num: '03', title: 'Style 2', desc: 'Questionnement socratique progressif' },
    { num: '04', title: 'Style 3', desc: 'Recherche autonome et code AST' },
    { num: '05', title: 'Comparaison', desc: 'Analyser les trois expériences vécues' },
    { num: '06', title: 'Évaluation & Bilan', desc: 'Tester ses acquis et exporter son rapport' },
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'radial-gradient(circle at 18% 20%, rgba(37, 99, 235, 0.14), transparent 52%), radial-gradient(circle at 82% 25%, rgba(13, 148, 136, 0.10), transparent 45%)'
              : 'radial-gradient(circle at 15% 18%, rgba(37, 99, 235, 0.06), transparent 52%), radial-gradient(circle at 85% 24%, rgba(13, 148, 136, 0.05), transparent 45%)',
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 relative">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400 tracking-tight">
                DIDACTIC LAB <span aria-hidden="true">·</span> Learn differently. Understand deeply.
              </p>

              <h1
                className="font-display text-4xl sm:text-5xl lg:text-[52px] font-bold text-[#172033] dark:text-white leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Apprenez l'algorithmique à travers trois expériences pédagogiques.
              </h1>

              <p className="text-base sm:text-lg text-[#64748B] dark:text-slate-300 leading-relaxed max-w-xl">
                Découvrez comment trois approches didactiques distinctes transforment votre
                compréhension, votre autonomie et votre maîtrise de la boucle{' '}
                <code className="font-mono text-[#2563EB] dark:text-blue-300 font-semibold">for</code>{' '}
                en Python.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={onStartJourney}
                  className="btn-primary px-6 py-3.5 rounded-xl text-sm sm:text-base flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {hasActiveLearner
                      ? `Reprendre mon parcours (${learnerName})`
                      : 'Rejoindre en tant qu’étudiant'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onDiscoverPlatform}
                  className="btn-secondary px-6 py-3.5 rounded-xl text-sm sm:text-base whitespace-nowrap cursor-pointer"
                >
                  Découvrir la plateforme
                </button>
              </div>

              <div className="pt-5 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#64748B] dark:text-slate-400">
                <span>Boucle FOR en Python</span>
                <span aria-hidden="true">·</span>
                <span>3 styles didactiques vécus</span>
                <span aria-hidden="true">·</span>
                <span>Bilan personnalisé PDF</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="surface-card overflow-hidden">
                <div className="aspect-[16/10] bg-[#EFF6FF] dark:bg-[#0B1120] relative overflow-hidden">
                  {!heroImgFailed ? (
                    <img
                      src={heroImgSrc}
                      alt="Visualisation pédagogique d'une boucle itérative algorithmique"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-[#EFF6FF] dark:bg-[#11192C]">
                      <Cpu className="w-12 h-12 text-[#2563EB] dark:text-blue-400 mb-3" />
                      <p className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
                        Boucle FOR en Python
                      </p>
                      <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
                        Visualisation des structures itératives
                      </p>
                    </div>
                  )}
                </div>

                <div className="p-5 sm:p-6 bg-white dark:bg-[#11192C] border-t border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="code-panel px-4 py-2.5 font-mono text-xs sm:text-sm shrink-0">
                    <span className="text-blue-300">for</span> i{' '}
                    <span className="text-blue-300">in</span>{' '}
                    <span className="text-teal-300">range</span>(1, 6):{' '}
                    <span className="text-slate-100">print(i)</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-snug">
                    Un même concept algorithmique exploré par démonstration, questionnement guidé et autonomie.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vidéo de présentation de la plateforme */}
      <PlatformVideoShowcase isDark={isDark} onStartJourney={onStartJourney} />

      {/* Présentation et Objectifs pédagogiques */}
      <section id="platform-presentation" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-sm font-medium text-[#0D9488] dark:text-teal-400">
              À propos de la plateforme
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white leading-tight">
              Un laboratoire micro-pédagogique dédié à l'algorithmique
            </h2>
            <p className="text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
              DIDACTIC LAB est conçu pour faire vivre concrètement la différence entre trois
              méthodes d'enseignement autour d'un concept fondamental de la programmation Python :
              la boucle <code className="font-mono text-[#2563EB] dark:text-blue-300 font-semibold">for</code>.
            </p>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            {[
              {
                icon: BookOpen,
                title: 'Comprendre la répétition',
                desc: 'Identifier pourquoi et comment automatiser un traitement répétitif en programmation.',
              },
              {
                icon: Layers,
                title: 'Maîtriser for et range()',
                desc: 'Manipuler la variable d’itération, la borne de départ, la borne exclue et le pas.',
              },
              {
                icon: Compass,
                title: 'Comparer par l’expérience',
                desc: 'Mesurer l’impact du guidage, de l’explication magistrale et de la recherche autonome.',
              },
              {
                icon: LineChart,
                title: 'Évaluer et analyser',
                desc: 'Valider vos acquis par un test de 15 questions et générer un bilan détaillé.',
              },
            ].map((obj) => (
              <div
                key={obj.title}
                className="surface-card p-6 space-y-3 hover:border-[#2563EB]/35 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center">
                  <obj.icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
                  {obj.title}
                </h3>
                <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {obj.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Les Trois Styles Didactiques */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
            Architecture pédagogique
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white">
            Trois styles didactiques pour un même objectif
          </h2>
          <p className="text-base text-[#64748B] dark:text-slate-400 leading-relaxed">
            Chaque étape conserve le même concept cible tout en transformant le rôle de l'enseignant
            et l'activité cognitive de l'apprenant.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <article className="surface-card p-7 flex flex-col justify-between space-y-6 hover:-translate-y-0.5 hover:border-[#2563EB]/40 transition-all">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                  01 · Transmission structurée
                </span>
                <GraduationCap className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
                Style 1 — Démonstration magistrale
              </h3>
              <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
                L'enseignant expose le code, décortique chaque mot-clé et anime l'exécution
                pas à pas. L'apprenant observe, explore les annotations et vérifie sa compréhension.
              </p>
            </div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
              Guidage élevé · Observation active
            </p>
          </article>

          <article className="surface-card p-7 flex flex-col justify-between space-y-6 hover:-translate-y-0.5 hover:border-[#0D9488]/40 transition-all">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
                  02 · Co-construction progressive
                </span>
                <Sparkles className="w-5 h-5 text-[#0D9488] dark:text-teal-400" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
                Style 2 — Questionnement guidé
              </h3>
              <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
                À travers 10 questions enchaînées et des indices progressifs, l'apprenant observe,
                formule des hypothèses, prédit des sorties et construit lui-même la règle.
              </p>
            </div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
              Guidage adaptatif · Raisonnement actif
            </p>
          </article>

          <article className="surface-card p-7 flex flex-col justify-between space-y-6 hover:-translate-y-0.5 hover:border-[#2563EB]/40 transition-all">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">
                  03 · Résolution ouverte
                </span>
                <Code2 className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
                Style 3 — Recherche autonome
              </h3>
              <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
                Face à un défi de programmation concret, l'apprenant rédige son propre code Python,
                teste ses tentatives dans un validateur sécurisé et analyse sa stratégie.
              </p>
            </div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
              Autonomie maximale · Apprentissage par essai-erreur
            </p>
          </article>
        </div>
      </section>

      {/* Code-barres et QR code d'accès étudiant */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <JoinBarcodeCard
          title="Rejoindre la plateforme avec le code-barres étudiant"
          subtitle="Scannez le QR code ou le code-barres avec votre téléphone pour accéder directement à l'inscription étudiante (nom de famille, nom personnel et mot de passe)."
          onDirectJoin={() => onNavigate('onboarding')}
        />
      </section>

      {/* Frise du parcours & Bénéfices */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="surface-card p-7 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#0D9488] dark:text-teal-400">
                Parcours complet
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#172033] dark:text-white mt-1">
                Votre progression en 6 temps
              </h2>
            </div>
            <button
              type="button"
              onClick={onStartJourney}
              className="btn-primary px-5 py-2.5 rounded-xl text-sm whitespace-nowrap cursor-pointer self-start"
            >
              Démarrer le micro-cours
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {timelineSteps.map((st) => (
              <div key={st.num} className="surface-elevated p-4 space-y-2">
                <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  {st.num}
                </span>
                <h3 className="font-display text-sm font-semibold text-[#172033] dark:text-slate-100">
                  {st.title}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {st.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-6 pt-5 border-t border-[#E2E8F0] dark:border-slate-800">
            {[
              'Sauvegarde sécurisée par compte étudiant : reprenez votre progression à tout moment.',
              'Suivi pédagogique des 3 styles didactiques, des scores, des temps et de vos tentatives.',
              'Évaluation finale de 15 questions avec corrections détaillées et bilan imprimable en PDF.',
            ].map((benefit) => (
              <div key={benefit} className="flex items-start gap-2.5 text-sm text-[#64748B] dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-[#0D9488] dark:text-teal-400 shrink-0 mt-0.5" />
                <span>{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
