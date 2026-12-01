import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import { ChartCanvas } from '../components/ChartCanvas';
import { JoinBarcodeCard } from '../components/JoinBarcodeCard';
import { StudentReportView } from '../components/StudentReportView';
import { api } from '../services/api';
import { formatDuration } from '../utils/formatDuration';
import { downloadStudentReportPdf } from '../utils/pdfReport';
import type { LearnerState, TeacherAuthStatus, TeacherDashboardData } from '../types';

interface TeacherDashboardPageProps {
  isDark: boolean;
}

const STYLE_SHORT: Record<string, string> = {
  style_1: 'Style 1 · Démonstration',
  style_2: 'Style 2 · Guidé',
  style_3: 'Style 3 · Autonome',
};

const ACTIVITY_LABELS: Record<string, string> = {
  intro_problem: 'Découverte initiale',
  style_1_demo: 'Style 1 · Démonstration',
  style_2_guided: 'Style 2 · Questionnement guidé',
  style_3_autonomous: 'Style 3 · Recherche autonome',
};

const REQUIRED_STAGE_IDS = new Set([
  'onboarding',
  'discovery',
  'style_1',
  'style_2',
  'style_3',
  'comparison',
  'assessment',
  'feedback',
]);

const STAGE_LABELS: Record<string, string> = {
  onboarding: 'Inscription',
  discovery: 'Découverte',
  style_1: 'Style 1 · Démonstration',
  style_2: 'Style 2 · Questionnement guidé',
  style_3: 'Style 3 · Recherche autonome',
  comparison: 'Comparaison',
  assessment: 'Évaluation finale',
  feedback: 'Questionnaire',
  report: 'Bilan final',
};

export function TeacherDashboardPage({ isDark }: TeacherDashboardPageProps) {
  const [authStatus, setAuthStatus] = useState<TeacherAuthStatus | null>(null);
  const [authenticated, setAuthenticated] = useState<boolean>(() => api.hasTeacherToken());
  const [teacherUsername, setTeacherUsername] = useState<string>('');
  const [checkingAuth, setCheckingAuth] = useState<boolean>(!api.hasTeacherToken());

  // Formulaire de connexion ou création du compte unique
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Données du tableau de bord
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [preferredFilter, setPreferredFilter] = useState('all');
  const [expandedLearnerId, setExpandedLearnerId] = useState<number | null>(null);
  const [selectedStudentState, setSelectedStudentState] = useState<LearnerState | null>(null);
  const [loadingStudentId, setLoadingStudentId] = useState<number | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<number | null>(null);
  const [refreshingReport, setRefreshingReport] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkStatus() {
      try {
        const status = await api.getTeacherAuthStatus();
        if (active) setAuthStatus(status);
      } catch (err) {
        if (active) {
          setAuthError(err instanceof Error ? err.message : 'Erreur de vérification.');
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    }
    checkStatus();
    return () => {
      active = false;
    };
  }, []);

  const fetchDashboard = useCallback(async () => {
    if (!authenticated) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getTeacherDashboard({
        search: search.trim() || undefined,
        status: statusFilter,
        preferred: preferredFilter,
      });
      setData(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur de chargement du tableau de bord.';
      if (msg.toLowerCase().includes('réservé') || msg.toLowerCase().includes('connecter')) {
        api.setTeacherToken(null);
        setAuthenticated(false);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [authenticated, search, statusFilter, preferredFilter]);

  useEffect(() => {
    if (authenticated) {
      fetchDashboard();
    }
  }, [authenticated, fetchDashboard]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = usernameInput.trim();
    if (!cleanUser) {
      setAuthError("Veuillez saisir l'identifiant enseignant.");
      return;
    }
    if (!passwordInput) {
      setAuthError('Veuillez saisir le mot de passe.');
      return;
    }

    const isSetup = authStatus?.mode === 'setup_required';
    if (isSetup) {
      if (passwordInput.length < 6) {
        setAuthError('Le mot de passe enseignant doit contenir au moins 6 caractères.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Les deux mots de passe ne correspondent pas.');
        return;
      }
    }

    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = isSetup
        ? await api.setupTeacherAccount(cleanUser, passwordInput)
        : await api.loginTeacher(cleanUser, passwordInput);
      setTeacherUsername(res.username);
      setAuthenticated(true);
      setAuthStatus({ configured: true, mode: isSetup ? 'database' : authStatus?.mode || 'database' });
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Échec de connexion.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogoutTeacher = () => {
    api.setTeacherToken(null);
    setAuthenticated(false);
    setData(null);
    setSelectedStudentState(null);
    setTeacherUsername('');
    setPasswordInput('');
  };

  const handleViewStudentReport = async (learnerId: number) => {
    setLoadingStudentId(learnerId);
    setError(null);
    try {
      const state = await api.getLearnerState(learnerId);
      setSelectedStudentState(state);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de charger le bilan complet de l'étudiant."
      );
    } finally {
      setLoadingStudentId(null);
    }
  };

  const handleRefreshSelectedReport = async () => {
    if (!selectedStudentState) return;
    setRefreshingReport(true);
    setError(null);
    try {
      const freshState = await api.getLearnerState(selectedStudentState.learner.id);
      setSelectedStudentState(freshState);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'actualiser le bilan de l'étudiant."
      );
    } finally {
      setRefreshingReport(false);
    }
  };

  const handleDownloadStudentPdf = async (learnerId: number) => {
    setDownloadingPdfId(learnerId);
    setError(null);
    try {
      const state =
        selectedStudentState && selectedStudentState.learner.id === learnerId
          ? selectedStudentState
          : await api.getLearnerState(learnerId);
      downloadStudentReportPdf(state);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de générer le fichier PDF du bilan.'
      );
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError(null);
    try {
      const blob = await api.downloadTeacherCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'didactic_lab_export.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'export CSV.");
    } finally {
      setExporting(false);
    }
  };

  const styleAvgChartConfig = useMemo<ChartConfiguration>(() => {
    const s = data?.kpis.style_averages;
    return {
      type: 'bar',
      data: {
        labels: ['Style 1 · Démonstration', 'Style 2 · Guidé', 'Style 3 · Autonome'],
        datasets: [
          {
            label: 'Score moyen (%)',
            data: [
              s?.style_1?.avg_score ?? 0,
              s?.style_2?.avg_score ?? 0,
              s?.style_3?.avg_score ?? 0,
            ],
            backgroundColor: ['#2563EB', '#0D9488', '#0284C7'],
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, max: 100 },
          x: { grid: { display: false } },
        },
        plugins: { legend: { display: false } },
      },
    };
  }, [data]);

  const preferredDoughnutConfig = useMemo<ChartConfiguration>(() => {
    const p = data?.preferred_styles || { style_1: 0, style_2: 0, style_3: 0 };
    return {
      type: 'doughnut',
      data: {
        labels: ['Style 1 · Démonstration', 'Style 2 · Guidé', 'Style 3 · Autonome'],
        datasets: [
          {
            data: [p.style_1 || 0, p.style_2 || 0, p.style_3 || 0],
            backgroundColor: ['#2563EB', '#0D9488', '#0284C7'],
            borderColor: isDark ? '#11192C' : '#FFFFFF',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { padding: 16 } },
        },
      },
    };
  }, [data, isDark]);

  // Portail privé d'authentification enseignant
  if (checkingAuth) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-[#64748B] dark:text-slate-400">
        Vérification de l'espace privé enseignant...
      </div>
    );
  }

  if (!authenticated) {
    const isSetup = authStatus?.mode === 'setup_required';
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="surface-card p-7 sm:p-9 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB] dark:text-blue-400 pt-1">
              Accès privé réservé · Enseignant unique
            </p>
            <h1 className="font-display text-2xl font-bold text-[#172033] dark:text-white">
              {isSetup
                ? 'Initialiser le compte privé enseignant'
                : 'Connexion — Espace enseignant'}
            </h1>
            <p className="text-sm text-[#64748B] dark:text-slate-300 leading-relaxed">
              {isSetup
                ? "Aucun compte enseignant n'est encore enregistré. Créez l'unique compte privé (nom et mot de passe) pour superviser les étudiants et leurs données."
                : 'Cet espace est strictement privé et masqué aux étudiants. Saisissez votre nom et votre mot de passe enseignant.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="teacher-username"
                className="block text-sm font-medium text-[#172033] dark:text-slate-200 mb-1.5"
              >
                Nom / Identifiant enseignant
              </label>
              <input
                id="teacher-username"
                type="text"
                autoComplete="username"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Ex. : Prof_Algorithmique"
                maxLength={60}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>

            <div>
              <label
                htmlFor="teacher-password"
                className="block text-sm font-medium text-[#172033] dark:text-slate-200 mb-1.5"
              >
                Mot de passe privé
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="teacher-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={isSetup ? 'Minimum 6 caractères' : 'Votre mot de passe privé'}
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Masquer' : 'Afficher'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172033] dark:hover:text-slate-200 p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSetup && (
              <div>
                <label
                  htmlFor="teacher-password-confirm"
                  className="block text-sm font-medium text-[#172033] dark:text-slate-200 mb-1.5"
                >
                  Confirmer le mot de passe
                </label>
                <input
                  id="teacher-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Répétez le mot de passe"
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>
            )}

            {authError && (
              <p className="text-sm text-rose-600 dark:text-rose-400" role="alert">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="btn-primary w-full py-3 rounded-xl text-sm font-semibold cursor-pointer"
            >
              {authSubmitting
                ? 'Vérification...'
                : isSetup
                ? 'Créer le compte privé et accéder'
                : 'Accéder à l’espace enseignant'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (selectedStudentState) {
    return (
      <StudentReportView
        isDark={isDark}
        learnerState={selectedStudentState}
        viewerRole="teacher"
        refreshing={refreshingReport}
        onRefresh={handleRefreshSelectedReport}
        onBack={() => setSelectedStudentState(null)}
      />
    );
  }

  const isEmptyDb = !loading && data && data.kpis.total_learners === 0;
  const totalPrefs =
    (data?.preferred_styles.style_1 || 0) +
    (data?.preferred_styles.style_2 || 0) +
    (data?.preferred_styles.style_3 || 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-[#2563EB] dark:text-blue-400">
            <UserCheck className="w-4 h-4" />
            <span>
              Espace privé enseignant {teacherUsername ? `· ${teacherUsername}` : ''}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white">
            Tableau de bord enseignant
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400">
            Suivi complet des étudiants inscrits, de leurs résultats et de tout ce qui leur est rattaché.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={fetchDashboard}
            className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Export...' : 'Exporter CSV'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogoutTeacher}
            className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-2 text-rose-600 dark:text-rose-400 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      {/* Code-barres d'invitation à projeter ou partager aux étudiants */}
      <JoinBarcodeCard
        compact
        allowDownload
        title="Code-barres d'invitation pour vos étudiants"
        subtitle="Projetez ce QR code en classe ou téléchargez-le : les étudiants scannent pour s'inscrire avec leur nom de famille, nom personnel et mot de passe."
      />

      {error && (
        <div className="surface-card p-4 border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 text-sm text-rose-800 dark:text-rose-300">
          {error}
        </div>
      )}

      {isEmptyDb ? (
        <div className="surface-card p-12 text-center space-y-3">
          <Users className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <h2 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
            Aucun étudiant inscrit pour le moment
          </h2>
          <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Dès qu'un étudiant rejoint la plateforme via le code-barres ou le formulaire d'inscription,
            toutes ses données apparaîtront ici.
          </p>
        </div>
      ) : (
        data && (
          <>
            {/* KPIs */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="surface-card p-5 space-y-1">
                <p className="text-xs text-[#64748B] dark:text-slate-400">Étudiants inscrits</p>
                <p className="font-mono text-3xl font-bold text-[#172033] dark:text-white tabular-nums">
                  {data.kpis.total_learners}
                </p>
              </div>
              <div className="surface-card p-5 space-y-1">
                <p className="text-xs text-[#64748B] dark:text-slate-400">Parcours complets</p>
                <p className="font-mono text-3xl font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
                  {data.kpis.completed_journeys}
                </p>
              </div>
              <div className="surface-card p-5 space-y-1">
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Moyenne évaluation finale
                </p>
                <p className="font-mono text-3xl font-bold text-[#0D9488] dark:text-teal-400 tabular-nums">
                  {data.kpis.avg_assessment_score !== null
                    ? `${data.kpis.avg_assessment_score}%`
                    : '—'}
                </p>
              </div>
              <div className="surface-card p-5 space-y-1">
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Moyennes par style (S1 / S2 / S3)
                </p>
                <p className="font-mono text-sm font-semibold text-[#172033] dark:text-slate-200 tabular-nums pt-2">
                  {data.kpis.style_averages.style_1?.avg_score ?? '—'}% ·{' '}
                  {data.kpis.style_averages.style_2?.avg_score ?? '—'}% ·{' '}
                  {data.kpis.style_averages.style_3?.avg_score ?? '—'}%
                </p>
              </div>
            </div>

            {/* Graphiques */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="surface-card p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
                  Scores moyens par style didactique
                </h2>
                <ChartCanvas
                  isDark={isDark}
                  config={styleAvgChartConfig}
                  ariaLabel="Scores moyens par style didactique"
                />
              </div>
              <div className="surface-card p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
                  Styles préférés par les étudiants
                </h2>
                {totalPrefs > 0 ? (
                  <ChartCanvas
                    isDark={isDark}
                    config={preferredDoughnutConfig}
                    ariaLabel="Répartition des styles préférés"
                  />
                ) : (
                  <p className="text-sm text-[#64748B] dark:text-slate-400 py-16 text-center">
                    Aucun questionnaire d'expérience soumis pour l'instant.
                  </p>
                )}
              </div>
            </div>

            {/* Activités les plus difficiles */}
            <div className="surface-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
                Activités présentant le taux d'erreur le plus élevé
              </h2>
              {data.challenging_activities.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  Aucune tentative enregistrée.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-xs text-[#64748B] dark:text-slate-400">
                        <th className="py-2.5 px-3">Activité</th>
                        <th className="py-2.5 px-3">Élément / Question</th>
                        <th className="py-2.5 px-3 text-right">Tentatives</th>
                        <th className="py-2.5 px-3 text-right">Échecs</th>
                        <th className="py-2.5 px-3 text-right">Taux d'erreur</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800/80">
                      {data.challenging_activities.map((item) => (
                        <tr key={`${item.activity_code}-${item.question_key}`}>
                          <td className="py-3 px-3 text-[#172033] dark:text-slate-200">
                            {ACTIVITY_LABELS[item.activity_code] || item.activity_code}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-[#2563EB] dark:text-blue-400">
                            {item.question_key}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#64748B] dark:text-slate-300">
                            {item.total_attempts}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-rose-600 dark:text-rose-400">
                            {item.failed_attempts}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                            {item.error_rate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Suivi individuel complet des étudiants */}
            <div className="surface-card p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
                  Suivi individuel des étudiants et dossier complet
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Nom de famille ou prénom..."
                      className="pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-xs sm:text-sm text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filtrer par statut"
                    className="px-3 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-xs sm:text-sm text-[#172033] dark:text-slate-200"
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="all_completed">Toutes les étapes terminées</option>
                    <option value="completed">Parcours terminés</option>
                    <option value="in_progress">En cours</option>
                  </select>
                  <select
                    value={preferredFilter}
                    onChange={(e) => setPreferredFilter(e.target.value)}
                    aria-label="Filtrer par style préféré"
                    className="px-3 py-2 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-xs sm:text-sm text-[#172033] dark:text-slate-200"
                  >
                    <option value="all">Tous les styles préférés</option>
                    <option value="style_1">Style 1 préféré</option>
                    <option value="style_2">Style 2 préféré</option>
                    <option value="style_3">Style 3 préféré</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-xs text-[#64748B] dark:text-slate-400">
                      <th className="py-3 px-3">Nom de famille</th>
                      <th className="py-3 px-3">Nom personnel</th>
                      <th className="py-3 px-3">Progression</th>
                      <th className="py-3 px-3 text-right">Style 1</th>
                      <th className="py-3 px-3 text-right">Style 2</th>
                      <th className="py-3 px-3 text-right">Style 3</th>
                      <th className="py-3 px-3 text-right">Éval. finale</th>
                      <th className="py-3 px-3">Style préféré</th>
                      <th className="py-3 px-3 text-right">Bilan & PDF</th>
                      <th className="py-3 px-3 text-right">Détails</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800/80">
                    {data.learners.map((lr) => {
                      const isExpanded = expandedLearnerId === lr.learner_id;
                      const isLoadingBilan = loadingStudentId === lr.learner_id;
                      const isDownloadingPdf = downloadingPdfId === lr.learner_id;
                      const requiredDoneCount = (lr.completed_stages || []).filter((st) =>
                        REQUIRED_STAGE_IDS.has(st)
                      ).length;
                      return (
                        <React.Fragment key={lr.learner_id}>
                          <tr className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/25">
                            <td className="py-3 px-3 font-medium text-[#172033] dark:text-slate-100">
                              {lr.last_name || '—'}
                            </td>
                            <td className="py-3 px-3 font-medium text-[#172033] dark:text-slate-100">
                              {lr.first_name || lr.display_name}
                            </td>
                            <td className="py-3 px-3 text-xs">
                              {lr.all_stages_completed ? (
                                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0D9488] dark:text-teal-400 whitespace-nowrap">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span className="tabular-nums">100% · Toutes les étapes</span>
                                </span>
                              ) : (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1.5 font-medium text-[#172033] dark:text-slate-200 whitespace-nowrap">
                                    <Clock className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                                    <span className="tabular-nums">
                                      {lr.progress_percentage}% ({requiredDoneCount}/8)
                                    </span>
                                  </span>
                                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                                    {STAGE_LABELS[lr.current_stage] || lr.current_stage}
                                  </p>
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-[#172033] dark:text-slate-300">
                              {lr.style_1_score !== null ? `${lr.style_1_score}%` : '—'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-[#172033] dark:text-slate-300">
                              {lr.style_2_score !== null ? `${lr.style_2_score}%` : '—'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-[#172033] dark:text-slate-300">
                              {lr.style_3_score !== null ? `${lr.style_3_score}%` : '—'}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#0D9488] dark:text-teal-400">
                              {lr.assessment_percentage !== null
                                ? `${lr.assessment_percentage}%`
                                : '—'}
                            </td>
                            <td className="py-3 px-3 text-xs text-[#2563EB] dark:text-blue-400 font-medium">
                              {lr.preferred_style ? STYLE_SHORT[lr.preferred_style] : '—'}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleViewStudentReport(lr.learner_id)}
                                  disabled={isLoadingBilan}
                                  className="btn-secondary px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <FileText className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
                                  <span>{isLoadingBilan ? 'Chargement...' : 'Voir le bilan'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadStudentPdf(lr.learner_id)}
                                  disabled={isDownloadingPdf}
                                  title="Télécharger le bilan en PDF"
                                  className="btn-primary px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <FileDown className="w-3.5 h-3.5" />
                                  <span>{isDownloadingPdf ? 'PDF...' : 'PDF'}</span>
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedLearnerId(isExpanded ? null : lr.learner_id)
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <span>{isExpanded ? 'Masquer' : 'Voir'}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr className="bg-[#F8FAFC] dark:bg-[#0B1120]/70">
                              <td colSpan={10} className="p-4 sm:p-5">
                                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                                  <div className="space-y-1">
                                    <p className="font-semibold text-[#172033] dark:text-slate-200">
                                      Session & Activité
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Début : {lr.started_at}
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Dernière activité : {lr.last_active_at}
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Tentatives totales : {lr.total_attempts}
                                    </p>
                                  </div>
                                  <div className="space-y-1">
                                    <p className="font-semibold text-[#172033] dark:text-slate-200">
                                      Durées par style
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Style 1 : {formatDuration(lr.style_1_duration)}
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Style 2 : {formatDuration(lr.style_2_duration)}
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Style 3 : {formatDuration(lr.style_3_duration)}
                                    </p>
                                  </div>
                                  <div className="space-y-1">
                                    <p className="font-semibold text-[#172033] dark:text-slate-200">
                                      Évaluation & Étapes
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Découverte initiale :{' '}
                                      {lr.intro_correct ? 'Réussie' : 'En attente'}
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Note finale :{' '}
                                      {lr.assessment_score !== null && lr.assessment_total
                                        ? `${lr.assessment_score}/${lr.assessment_total} (${lr.assessment_percentage}%)`
                                        : 'Non passée'}
                                    </p>
                                    <p className="text-[#64748B] dark:text-slate-400">
                                      Étapes validées : {lr.completed_stages.length}
                                    </p>
                                  </div>
                                  <div className="space-y-1">
                                    <p className="font-semibold text-[#172033] dark:text-slate-200">
                                      Ressenti & Retour
                                    </p>
                                    {lr.feedback ? (
                                      <>
                                        <p className="text-[#64748B] dark:text-slate-400">
                                          Plus facile :{' '}
                                          {STYLE_SHORT[lr.feedback.easiest_style] ||
                                            lr.feedback.easiest_style}
                                        </p>
                                        <p className="text-[#172033] dark:text-slate-300 italic">
                                          « {lr.feedback.why_preferred} »
                                        </p>
                                        {lr.feedback.comment && (
                                          <p className="text-[#64748B] dark:text-slate-400">
                                            Commentaire : {lr.feedback.comment}
                                          </p>
                                        )}
                                      </>
                                    ) : (
                                      <p className="text-[#64748B] dark:text-slate-400">
                                        Questionnaire final non encore soumis.
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Retours qualitatifs */}
            <div className="surface-card p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
                Retours qualitatifs des étudiants
              </h2>
              {data.feedback_entries.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-slate-400">
                  Aucun retour d'expérience enregistré.
                </p>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {data.feedback_entries.map((entry, idx) => (
                    <div
                      key={`${entry.display_name}-${idx}`}
                      className="surface-elevated p-4 space-y-2 text-sm"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#172033] dark:text-slate-100">
                          {entry.last_name || entry.first_name
                            ? `${entry.last_name || ''} ${entry.first_name || ''}`.trim()
                            : entry.display_name}
                        </span>
                        <span className="text-[#0D9488] dark:text-teal-400 font-medium">
                          {STYLE_SHORT[entry.preferred_style] || entry.preferred_style}
                        </span>
                      </div>
                      <p className="text-[#172033] dark:text-slate-300 italic">
                        « {entry.why_preferred} »
                      </p>
                      {entry.comment && (
                        <p className="text-xs text-[#64748B] dark:text-slate-400">
                          Note : {entry.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )
      )}
    </div>
  );
}
