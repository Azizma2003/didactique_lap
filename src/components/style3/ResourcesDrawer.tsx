import { useEffect, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { ON_DEMAND_RESOURCES } from './style3Data';

interface ResourcesDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function ResourcesDrawer({ open, onClose }: ResourcesDrawerProps) {
  const [selectedId, setSelectedId] = useState<string>(ON_DEMAND_RESOURCES[0].id);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const active =
    ON_DEMAND_RESOURCES.find((r) => r.id === selectedId) || ON_DEMAND_RESOURCES[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resources-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] overflow-hidden rounded-2xl bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-slate-700 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#0D9488] dark:text-teal-400" />
            <div>
              <h2
                id="resources-modal-title"
                className="font-display text-lg font-bold text-[#172033] dark:text-white"
              >
                Bibliothèque de ressources Python
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Consultez librement ces fiches mémo lorsque vous en ressentez le besoin
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les ressources"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#172033] dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid md:grid-cols-12 flex-1 overflow-y-auto">
          <aside className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#E2E8F0] dark:border-slate-800 p-3 space-y-1.5 bg-[#F8FAFC] dark:bg-[#0B1120]">
            {ON_DEMAND_RESOURCES.map((sheet) => {
              const isSelected = sheet.id === active.id;
              return (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => setSelectedId(sheet.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 font-semibold border border-[#2563EB]/30'
                      : 'text-[#172033] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  <div>{sheet.title}</div>
                  <div className="text-xs text-[#64748B] dark:text-slate-400 font-normal">
                    {sheet.subtitle}
                  </div>
                </button>
              );
            })}
          </aside>

          <div className="md:col-span-8 p-6 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-mono font-semibold text-[#0D9488] dark:text-teal-400">
                Fiche ressource · {active.subtitle}
              </p>
              <h3 className="font-display text-xl font-bold text-[#172033] dark:text-white">
                {active.title}
              </h3>
              <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 leading-relaxed">
                {active.summary}
              </p>
            </div>

            <div className="surface-elevated p-4 space-y-2">
              <p className="text-xs font-semibold text-[#172033] dark:text-slate-200">
                Points essentiels
              </p>
              <ul className="space-y-1.5 text-sm text-[#64748B] dark:text-slate-300">
                {active.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <span className="text-[#0D9488] dark:text-teal-400 font-bold">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-mono text-[#64748B] dark:text-slate-400">
                Exemple syntaxique
              </p>
              <pre className="code-panel p-4 font-mono text-sm text-teal-300 overflow-x-auto leading-6">
                {active.codeExample}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
