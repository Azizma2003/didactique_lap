import { useCallback, useEffect, useRef, useState } from 'react';

interface UseStyleTimerOptions {
  /** Identifiant unique de session + étape (ex: `${learnerId}:${sessionId}:style2`) */
  sessionKey: string;
  /** Durée déjà enregistrée en base au montage (en secondes) */
  initialSeconds: number;
  /** Si true, le chrono est figé sur la durée finale validée */
  isCompleted: boolean;
  /** Durée d'inactivité avant mise en pause automatique (par défaut 90 secondes) */
  idleTimeoutMs?: number;
  /** Callback optionnel appelé périodiquement / au masquage d'onglet tant que non terminé */
  onCheckpoint?: (seconds: number) => void;
}

/**
 * Chronomètre d'apprentissage actif par style :
 * - Compte uniquement le temps passé onglet visible et utilisateur actif (+1 s/tick, jamais Date.now() - t0)
 * - Évite les sauts aberrants lors de la mise en veille ou du changement d'onglet
 * - Reprend à partir de initialSeconds sans jamais additionner deux fois la base sauvegardée
 * - Se fige définitivement une fois le style terminé
 */
export function useStyleTimer({
  sessionKey,
  initialSeconds,
  isCompleted,
  idleTimeoutMs = 90_000,
  onCheckpoint,
}: UseStyleTimerOptions) {
  const safeInitial = Math.max(0, Math.round(initialSeconds || 0));
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(safeInitial);

  const elapsedRef = useRef<number>(safeInitial);
  const prevSessionKeyRef = useRef<string>(sessionKey);
  const lastActivityRef = useRef<number>(Date.now());
  const lastThrottleMoveRef = useRef<number>(0);
  const lastCheckpointRef = useRef<number>(safeInitial);
  const onCheckpointRef = useRef(onCheckpoint);

  useEffect(() => {
    onCheckpointRef.current = onCheckpoint;
  }, [onCheckpoint]);

  // Réinitialiser proprement uniquement si l'apprenant/la session change
  useEffect(() => {
    if (prevSessionKeyRef.current !== sessionKey) {
      prevSessionKeyRef.current = sessionKey;
      elapsedRef.current = safeInitial;
      lastCheckpointRef.current = safeInitial;
      lastActivityRef.current = Date.now();
      setElapsedSeconds(safeInitial);
    }
  }, [sessionKey, safeInitial]);

  // Une fois terminé, figer sur la valeur autoritaire enregistrée en base
  useEffect(() => {
    if (isCompleted && safeInitial > 0) {
      elapsedRef.current = safeInitial;
      lastCheckpointRef.current = safeInitial;
      setElapsedSeconds(safeInitial);
    }
  }, [isCompleted, safeInitial]);

  useEffect(() => {
    if (isCompleted) return;

    lastActivityRef.current = Date.now();

    const markActive = () => {
      lastActivityRef.current = Date.now();
    };

    const markMoveActive = () => {
      const now = Date.now();
      if (now - lastThrottleMoveRef.current >= 1000) {
        lastThrottleMoveRef.current = now;
        lastActivityRef.current = now;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        lastActivityRef.current = Date.now();
      } else if (
        document.visibilityState === 'hidden' &&
        elapsedRef.current > lastCheckpointRef.current
      ) {
        lastCheckpointRef.current = elapsedRef.current;
        onCheckpointRef.current?.(elapsedRef.current);
      }
    };

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'input',
      'scroll',
      'touchstart',
      'click',
    ];
    events.forEach((evt) => window.addEventListener(evt, markActive, { passive: true }));
    window.addEventListener('pointermove', markMoveActive, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (Date.now() - lastActivityRef.current > idleTimeoutMs) {
        return;
      }
      const next = elapsedRef.current + 1;
      elapsedRef.current = next;
      setElapsedSeconds(next);

      if (next - lastCheckpointRef.current >= 20) {
        lastCheckpointRef.current = next;
        onCheckpointRef.current?.(next);
      }
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
      events.forEach((evt) => window.removeEventListener(evt, markActive));
      window.removeEventListener('pointermove', markMoveActive);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isCompleted, idleTimeoutMs, sessionKey]);

  const getDuration = useCallback((): number => {
    if (isCompleted && safeInitial > 0) {
      return safeInitial;
    }
    return elapsedRef.current;
  }, [isCompleted, safeInitial]);

  return {
    elapsedSeconds: isCompleted && safeInitial > 0 ? safeInitial : elapsedSeconds,
    getDuration,
  };
}
