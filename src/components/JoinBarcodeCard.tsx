import { useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Globe,
  QrCode,
  RotateCcw,
  Smartphone,
} from 'lucide-react';

interface JoinBarcodeCardProps {
  title?: string;
  subtitle?: string;
  allowDownload?: boolean;
  compact?: boolean;
  onDirectJoin?: () => void;
}

const PUBLIC_ORIGIN_STORAGE_KEY = 'didactic_lab_public_join_origin';

function normalizeCustomOrigin(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    return parsed.origin;
  } catch {
    return null;
  }
}

function readSavedOrigin(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(PUBLIC_ORIGIN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

// Encodage Code 39 standard pour afficher un code-barres 1D authentique et lisible
const CODE39_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  ' ': 'nwwnnnwnn',
  '*': 'nwnnwnwnn',
};

function buildCode39Bars(code: string): Array<{ x: number; w: number }> {
  const full = `*${code.toUpperCase()}*`;
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  const narrow = 2;
  const wide = 5;

  for (let c = 0; c < full.length; c++) {
    const ch = full[c];
    const pattern = CODE39_PATTERNS[ch] || CODE39_PATTERNS['-'];
    for (let i = 0; i < pattern.length; i++) {
      const width = pattern[i] === 'w' ? wide : narrow;
      if (i % 2 === 0) {
        bars.push({ x: cursor, w: width });
      }
      cursor += width;
    }
    cursor += narrow;
  }
  return bars;
}

export function JoinBarcodeCard({
  title = 'Rejoindre la plateforme par code-barres',
  subtitle = 'Scannez ce QR code ou utilisez le lien étudiant depuis un smartphone, une tablette ou un ordinateur.',
  allowDownload = false,
  compact = false,
  onDirectJoin,
}: JoinBarcodeCardProps) {
  const [copied, setCopied] = useState(false);
  const [customOrigin, setCustomOrigin] = useState<string>(() => readSavedOrigin());
  const [editingOrigin, setEditingOrigin] = useState(false);
  const [originDraft, setOriginDraft] = useState<string>(() => readSavedOrigin());
  const [originError, setOriginError] = useState<string | null>(null);
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);

  const envInfo = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        isPrivateDevPreview: false,
        isLocalhost: false,
        defaultOrigin: '',
      };
    }
    const hostname = window.location.hostname;
    const isPrivateDevPreview = hostname.startsWith('ais-dev-');
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    const defaultOrigin = isPrivateDevPreview
      ? window.location.origin.replace('//ais-dev-', '//ais-pre-')
      : window.location.origin;

    return {
      isPrivateDevPreview,
      isLocalhost,
      defaultOrigin,
    };
  }, []);

  const activeOrigin = customOrigin || envInfo.defaultOrigin;
  const joinUrl = activeOrigin ? `${activeOrigin}/?join=student` : '/?join=student';

  const codeText = 'DIDACTIC-LAB';
  const bars = useMemo(() => buildCode39Bars(codeText), []);
  const totalWidth = useMemo(() => {
    if (bars.length === 0) return 200;
    const last = bars[bars.length - 1];
    return last.x + last.w + 4;
  }, [bars]);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(joinUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = joinUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadQr = () => {
    const svgEl = qrWrapperRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serialized = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'didactic_lab_code_acces_etudiant.svg';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveOrigin = () => {
    const normalized = normalizeCustomOrigin(originDraft);
    if (!normalized) {
      setOriginError('Saisissez une URL valide (ex. https://mon-app.run.app ou http://192.168.1.20:3000).');
      return;
    }
    if (normalized.includes('ais-dev-')) {
      setOriginError("L'URL privée ais-dev-... reste bloquée (403) sur les téléphones des étudiants.");
      return;
    }
    setOriginError(null);
    setCustomOrigin(normalized);
    setOriginDraft(normalized);
    setEditingOrigin(false);
    try {
      window.localStorage.setItem(PUBLIC_ORIGIN_STORAGE_KEY, normalized);
    } catch {
      // Ignorer si localStorage indisponible
    }
  };

  const handleResetOrigin = () => {
    setCustomOrigin('');
    setOriginDraft('');
    setOriginError(null);
    setEditingOrigin(false);
    try {
      window.localStorage.removeItem(PUBLIC_ORIGIN_STORAGE_KEY);
    } catch {
      // Ignorer
    }
  };

  const showDevWarning = !customOrigin && (envInfo.isPrivateDevPreview || envInfo.isLocalhost);

  return (
    <div className={`surface-card ${compact ? 'p-5' : 'p-6 sm:p-7'} space-y-5`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#2563EB] dark:text-blue-400 text-xs font-semibold uppercase tracking-wide">
            <QrCode className="w-4 h-4" />
            <span>Accès rapide étudiant</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-semibold text-[#172033] dark:text-white">
            {title}
          </h3>
          <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-300 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        </div>

        {onDirectJoin && (
          <button
            type="button"
            onClick={onDirectJoin}
            className="btn-primary px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            <Smartphone className="w-4 h-4" />
            <span>Ouvrir l'accès étudiant</span>
          </button>
        )}
      </div>

      {showDevWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5 leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {envInfo.isPrivateDevPreview ? (
              <>
                <p className="font-semibold">
                  Lien privé développeur détecté (ais-dev-...) — erreur 403 sur les téléphones des étudiants
                </p>
                <p>
                  Le domaine <code className="font-mono">ais-dev-...</code> est réservé uniquement au compte créateur.
                  Pour que vos étudiants ouvrent l’application sur leur téléphone sans erreur 403, publiez/partagez
                  d’abord l’application via <strong>Share / Deploy</strong> (lien public ou <code className="font-mono">ais-pre-...</code> activé),
                  ou collez votre URL publique ci-dessous.
                </p>
              </>
            ) : (
              <>
                <p className="font-semibold">
                  Adresse locale (<code className="font-mono">localhost</code>) détectée
                </p>
                <p>
                  Les téléphones des étudiants ne peuvent pas ouvrir <code className="font-mono">localhost</code>.
                  Indiquez l’adresse IP locale de cet ordinateur sur le même Wi-Fi (ex.{' '}
                  <code className="font-mono">http://192.168.1.25:3000</code>) ou l’URL déployée via{' '}
                  <strong>Configurer l’URL publique</strong>.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-12 gap-5 items-center">
        {/* QR Code scannable directement */}
        <div className="sm:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-slate-800">
          <div
            ref={qrWrapperRef}
            className="p-3 bg-white rounded-xl border border-[#E2E8F0] shadow-xs"
          >
            <QRCodeSVG
              value={joinUrl}
              size={compact ? 128 : 152}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#172033"
              title="QR code d'accès étudiant DIDACTIC LAB"
            />
          </div>
          <p className="mt-2.5 text-[11px] font-medium text-[#64748B] dark:text-slate-400 text-center">
            Scanner avec l'appareil photo
          </p>
        </div>

        {/* Code-barres 1D + Lien direct */}
        <div className="sm:col-span-7 space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] flex flex-col items-center justify-center">
            <svg
              viewBox={`0 0 ${totalWidth} 56`}
              className="w-full max-w-[280px] h-12"
              role="img"
              aria-label={`Code-barres ${codeText}`}
            >
              <rect x="0" y="0" width={totalWidth} height="56" fill="#FFFFFF" />
              {bars.map((b, idx) => (
                <rect key={idx} x={b.x + 2} y="4" width={b.w} height="48" fill="#172033" />
              ))}
            </svg>
            <span className="mt-1.5 font-mono text-xs tracking-[0.28em] text-[#172033] font-semibold">
              {codeText}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                Lien direct d'inscription étudiant :
              </p>
              <button
                type="button"
                onClick={() => {
                  setOriginDraft(customOrigin || envInfo.defaultOrigin);
                  setOriginError(null);
                  setEditingOrigin((prev) => !prev);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{editingOrigin ? 'Fermer' : 'Configurer l’URL publique'}</span>
              </button>
            </div>

            {editingOrigin && (
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-slate-700 space-y-2">
                <label
                  htmlFor="public-origin-input"
                  className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400"
                >
                  Collez votre URL publique partagée ou déployée (sans /?join=student) :
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="public-origin-input"
                    type="url"
                    value={originDraft}
                    onChange={(e) => setOriginDraft(e.target.value)}
                    placeholder="https://votre-app-publique.run.app"
                    className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#11192C] border border-[#CBD5E1] dark:border-slate-700 font-mono text-xs text-[#172033] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveOrigin}
                    className="btn-primary px-3 py-1.5 rounded-lg text-xs whitespace-nowrap cursor-pointer"
                  >
                    Appliquer
                  </button>
                  {customOrigin && (
                    <button
                      type="button"
                      onClick={handleResetOrigin}
                      className="btn-secondary px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Réinitialiser</span>
                    </button>
                  )}
                </div>
                {originError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">{originError}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <code className="flex-1 min-w-0 truncate px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-slate-700 font-mono text-xs text-[#172033] dark:text-slate-200">
                {joinUrl}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="btn-secondary px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                    <span>Copié</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copier</span>
                  </>
                )}
              </button>
              {allowDownload && (
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="btn-secondary px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Télécharger QR</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
