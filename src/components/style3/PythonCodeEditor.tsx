import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';

interface PythonCodeEditorProps {
  title: string;
  code: string;
  onChange: (nextCode: string) => void;
  onReset: () => void;
  starterCode?: string;
  rows?: number;
  ariaLabel?: string;
  actions?: ReactNode;
}

const KEYWORDS = new Set([
  'for',
  'in',
  'if',
  'elif',
  'else',
  'and',
  'or',
  'not',
  'while',
  'def',
  'return',
  'pass',
  'True',
  'False',
]);

const BUILTINS = new Set(['range', 'print', 'int', 'str', 'sum', 'pow', 'abs', 'min', 'max', 'len', 'input']);

function renderHighlightedLine(line: string, lineIndex: number): ReactNode {
  if (!line) return '\u00A0';

  const commentIdx = (() => {
    let inSingle = false;
    let inDouble = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === "'" && !inDouble) inSingle = !inSingle;
      else if (ch === '"' && !inSingle) inDouble = !inDouble;
      else if (ch === '#' && !inSingle && !inDouble) return i;
    }
    return -1;
  })();

  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens = codePart.match(/("[^"]*"|'[^']*'|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+\b|\*\*|\/\/|[+\-*/%=<>!:(),]+|\s+|.)/g) || [];

  return (
    <span key={lineIndex}>
      {tokens.map((tok, idx) => {
        if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
          return (
            <span key={idx} className="text-emerald-300">
              {tok}
            </span>
          );
        }
        if (KEYWORDS.has(tok)) {
          return (
            <span key={idx} className="text-sky-300 font-semibold">
              {tok}
            </span>
          );
        }
        if (BUILTINS.has(tok)) {
          return (
            <span key={idx} className="text-teal-300">
              {tok}
            </span>
          );
        }
        if (/^\d+$/.test(tok)) {
          return (
            <span key={idx} className="text-amber-300">
              {tok}
            </span>
          );
        }
        return (
          <span key={idx} className="text-slate-100">
            {tok}
          </span>
        );
      })}
      {commentPart && <span className="text-slate-400 italic">{commentPart}</span>}
    </span>
  );
}

export function PythonCodeEditor({
  title,
  code,
  onChange,
  onReset,
  rows = 11,
  ariaLabel = 'Éditeur de code Python',
  actions,
}: PythonCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLPreElement | null>(null);

  const lines = code.split('\n');

  const syncScroll = () => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;

    if (e.key === 'Tab') {
      e.preventDefault();
      const updated = code.slice(0, start) + '    ' + code.slice(end);
      onChange(updated);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 4;
          textareaRef.current.selectionEnd = start + 4;
        }
      });
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const beforeCursor = code.slice(0, start);
      const lineStart = beforeCursor.lastIndexOf('\n') + 1;
      const currentLine = beforeCursor.slice(lineStart);
      const leadingSpacesMatch = currentLine.match(/^\s*/);
      const baseIndent = leadingSpacesMatch ? leadingSpacesMatch[0] : '';
      const trimmed = currentLine.trimEnd();
      const extraIndent = trimmed.endsWith(':') ? '    ' : '';
      const insertion = '\n' + baseIndent + extraIndent;
      const updated = beforeCursor + insertion + code.slice(end);
      onChange(updated);
      const nextPos = start + insertion.length;
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = nextPos;
          textareaRef.current.selectionEnd = nextPos;
        }
      });
    }
  };

  return (
    <div className="rounded-2xl bg-[#0B1528] border border-slate-800 overflow-hidden text-slate-100">
      {/* Barre supérieure de l'éditeur */}
      <div className="px-4 py-2.5 bg-[#070E1C] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
          <span className="font-semibold text-cyan-300">{title}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400">Indentation auto (Tab = 4 espaces)</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
          <button
            type="button"
            onClick={() => onChange('')}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-950/70 hover:text-rose-200 text-xs text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Effacer</span>
          </button>
        </div>
      </div>

      {/* Zone de saisie avec numéros de lignes et coloration syntaxique synchronisée */}
      <div
        className="flex relative bg-[#070E1C]"
        style={{ minHeight: `${rows * 24 + 32}px` }}
      >
        <div
          aria-hidden="true"
          className="py-4 px-3 bg-[#050A14] border-r border-slate-800 font-mono text-xs text-slate-500 select-none text-right leading-6 tabular-nums shrink-0 min-w-[42px]"
        >
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        <div className="relative flex-1 overflow-hidden">
          <pre
            ref={highlightRef}
            aria-hidden="true"
            className="pointer-events-none m-0 p-4 font-mono text-sm leading-6 whitespace-pre overflow-hidden min-h-full"
          >
            {lines.map((line, i) => (
              <div key={i}>{renderHighlightedLine(line, i)}</div>
            ))}
          </pre>

          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            rows={Math.max(rows, lines.length)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label={ariaLabel}
            className="absolute inset-0 w-full h-full p-4 bg-transparent font-mono text-sm leading-6 text-transparent caret-cyan-300 selection:bg-blue-500/35 focus:outline-none resize-none whitespace-pre overflow-auto"
          />
        </div>
      </div>

      {actions && (
        <div className="px-4 py-3 bg-[#091224] border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          {actions}
        </div>
      )}
    </div>
  );
}
