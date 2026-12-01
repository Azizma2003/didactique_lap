import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  Layers,
  Lock,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { JoinBarcodeCard } from '../components/JoinBarcodeCard';
import type { LearnerState } from '../types';

interface OnboardingPageProps {
  learnerState: LearnerState | null;
  onAuthenticateStudent: (payload: {
    mode: 'register' | 'login';
    first_name: string;
    last_name: string;
    password: string;
  }) => Promise<void>;
  onContinueExisting: () => void;
  onLogoutLearner: () => void;
}

export function OnboardingPage({
  learnerState,
  onAuthenticateStudent,
  onContinueExisting,
  onLogoutLearner,
}: OnboardingPageProps) {
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [lastName, setLastName] = useState(learnerState?.learner.last_name || '');
  const [firstName, setFirstName] = useState(learnerState?.learner.first_name || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLast = lastName.trim();
    const cleanFirst = firstName.trim();

    if (!cleanLast) {
      setError('Veuillez saisir votre nom de famille.');
      return;
    }
    if (!cleanFirst) {
      setError('Veuillez saisir votre nom personnel (prénom).');
      return;
    }
    if (!password) {
      setError('Veuillez saisir votre mot de passe.');
      return;
    }
    if (authMode === 'register' && password.length < 4) {
      setError('Le mot de passe doit contenir au moins 4 caractères.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await onAuthenticateStudent({
        mode: authMode,
        first_name: cleanFirst,
        last_name: cleanLast,
        password,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la connexion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <div className="space-y-3 max-w-3xl">
        <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400">
          Étape 1 · Option Étudiant & Préparation
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#172033] dark:text-white">
          Rejoindre le micro-parcours DIDACTIC LAB
        </h1>
        <p className="text-base sm:text-lg text-[#64748B] dark:text-slate-300 leading-relaxed">
          Complétez vos informations étudiantes (nom de famille, nom personnel et mot de passe) pour
          démarrer ou reprendre votre parcours d'apprentissage sur la boucle{' '}
          <code className="font-mono text-[#2563EB] dark:text-blue-300 font-semibold">for</code>.
        </p>
      </div>

      {/* Formulaire Option Étudiant */}
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#172033] dark:text-slate-100">
                Option Étudiant — Accès personnel
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
                Votre progression, vos tentatives et vos bilans sont associés à votre compte.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-[#F1F5F9] dark:bg-[#0B1120] p-1 border border-[#E2E8F0] dark:border-slate-800 self-start">
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setError(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                authMode === 'register'
                  ? 'bg-white dark:bg-[#1E293B] text-[#2563EB] dark:text-blue-300 shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Nouveau compte</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setError(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                authMode === 'login'
                  ? 'bg-white dark:bg-[#1E293B] text-[#2563EB] dark:text-blue-300 shadow-xs'
                  : 'text-[#64748B] dark:text-slate-400 hover:text-[#172033] dark:hover:text-slate-200'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Se connecter</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 max-w-xl">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-last-name"
                className="block text-sm font-medium text-[#172033] dark:text-slate-200 mb-2"
              >
                Nom de famille
              </label>
              <input
                id="student-last-name"
                type="text"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ex. : Benali"
                maxLength={40}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>

            <div>
              <label
                htmlFor="student-first-name"
                className="block text-sm font-medium text-[#172033] dark:text-slate-200 mb-2"
              >
                Nom personnel (Prénom)
              </label>
              <input
                id="student-first-name"
                type="text"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex. : Nadia"
                maxLength={40}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="student-password"
              className="block text-sm font-medium text-[#172033] dark:text-slate-200 mb-2"
            >
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="student-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  authMode === 'register'
                    ? 'Choisissez un mot de passe (min. 4 caractères)'
                    : 'Saisissez votre mot de passe'
                }
                maxLength={80}
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-white dark:bg-[#0B1120] border border-[#CBD5E1] dark:border-slate-700 text-[#172033] dark:text-slate-100 placeholder-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172033] dark:hover:text-slate-200 cursor-pointer p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-sm text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary px-6 py-3 rounded-xl text-sm flex items-center gap-2 cursor-pointer"
            >
              <span>
                {loading
                  ? 'Validation en cours...'
                  : authMode === 'register'
                  ? 'Créer mon compte et commencer'
                  : 'Me connecter et reprendre'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {learnerState && (
              <>
                <button
                  type="button"
                  onClick={onContinueExisting}
                  className="btn-secondary px-5 py-3 rounded-xl text-sm cursor-pointer"
                >
                  Continuer en tant que {learnerState.learner.display_name}
                </button>
                <button
                  type="button"
                  onClick={onLogoutLearner}
                  className="text-xs text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 underline underline-offset-4 cursor-pointer px-2"
                >
                  Se déconnecter
                </button>
              </>
            )}
          </div>
        </form>
      </div>

      {/* Code-barres d'accès rapide */}
      <JoinBarcodeCard
        compact
        title="Code-barres d'accès étudiant"
        subtitle="Partagez ou scannez ce code-barres pour ouvrir directement cette page d'inscription étudiante sur un autre appareil."
      />

      {/* Grille explicative */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="surface-card p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#2563EB] dark:text-blue-400">
            <BookOpen className="w-5 h-5" />
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
              Qu'est-ce que DIDACTIC LAB et un micro-cours ?
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
            Un micro-cours est une séquence ciblée et interactive de 15 à 20 minutes dédiée à une
            seule notion clé. Ici, vous allez explorer{' '}
            <strong className="text-[#172033] dark:text-white">la boucle FOR en Python</strong> sous
            trois angles pédagogiques complémentaires.
          </p>
        </div>

        <div className="surface-soft-blue p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#0D9488] dark:text-teal-400">
            <Compass className="w-5 h-5" />
            <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
              Résultat attendu à l'issue du parcours
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#172033] dark:text-slate-200 leading-relaxed">
            Vous saurez lire, prédire et écrire une boucle{' '}
            <code className="font-mono text-[#2563EB] dark:text-blue-300 font-semibold">for</code> avec{' '}
            <code className="font-mono text-[#2563EB] dark:text-blue-300 font-semibold">range()</code>,
            tout en ayant expérimenté et comparé comment la démonstration, le questionnement guidé et
            la recherche autonome influencent votre compréhension.
          </p>
        </div>
      </div>

      {/* Rappel des 3 styles */}
      <div className="surface-card p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2.5 text-[#2563EB] dark:text-blue-400">
          <Layers className="w-5 h-5" />
          <h2 className="font-display text-lg font-semibold text-[#172033] dark:text-slate-100">
            Ce que vous allez expérimenter successivement
          </h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="surface-elevated p-4 space-y-1.5">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">Style 1</p>
            <h3 className="font-display text-sm font-semibold text-[#172033] dark:text-slate-100">
              Démonstration magistrale
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              Explication structurée, exploration des mots-clés et simulation pas à pas.
            </p>
          </div>
          <div className="surface-elevated p-4 space-y-1.5">
            <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">Style 2</p>
            <h3 className="font-display text-sm font-semibold text-[#172033] dark:text-slate-100">
              Questionnement guidé
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              10 questions progressives avec indices pour construire vous-même le savoir.
            </p>
          </div>
          <div className="surface-elevated p-4 space-y-1.5">
            <p className="text-xs font-mono font-semibold text-[#2563EB] dark:text-blue-400">Style 3</p>
            <h3 className="font-display text-sm font-semibold text-[#172033] dark:text-slate-100">
              Recherche autonome
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              Défi de programmation Python à résoudre par essais successifs sans guidage imposé.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
