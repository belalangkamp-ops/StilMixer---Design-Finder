import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  ClipboardCopy,
  Code2,
  Lightbulb,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { STYLE_BLOCKS } from '../data/blocks';
import { STYLE_CATEGORIES } from '../data/categories';
import { BacklogBlockItem } from '../types/style';
import {
  buildMissingBlocksCodingPrompt,
  buildMissingBlocksJson,
  resolveCategoryLabels,
} from '../utils/missingBlocks';

interface MissingBlocksModalProps {
  open: boolean;
  onClose: () => void;
  items: BacklogBlockItem[];
  onToggleStatus: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onClearDone: () => void;
  onOpenAssistant: () => void;
}

/**
 * Entwickler-Bereich „Fehlende Bausteine / Dev-Liste":
 * - Zeigt alle vom KI-Assistenten gesammelten Baustein-Wünsche (inkl. Zähler & Status)
 * - Einzelne Einträge lassen sich als „erledigt" markieren oder löschen
 * - Zwei Export-Buttons: „Als Coding-Prompt kopieren" & „Als JSON kopieren"
 */
export const MissingBlocksModal: React.FC<MissingBlocksModalProps> = ({
  open,
  onClose,
  items,
  onToggleStatus,
  onDeleteItem,
  onClearDone,
  onOpenAssistant,
}) => {
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const [copiedMode, setCopiedMode] = useState<'none' | 'prompt' | 'json'>('none');

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const openCount = items.filter((i) => i.status === 'open').length;
  const doneCount = items.filter((i) => i.status === 'done').length;

  const visibleItems = items
    .filter((i) => (filter === 'all' ? true : i.status === filter))
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return b.count - a.count || b.lastSeenAt - a.lastSeenAt;
    });

  const copyText = async (text: string, mode: 'prompt' | 'json') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedMode(mode);
    window.setTimeout(() => setCopiedMode('none'), 2200);
  };

  const handleCopyPrompt = () => {
    const prompt = buildMissingBlocksCodingPrompt(items, STYLE_CATEGORIES, STYLE_BLOCKS.length, {
      onlyOpen: openCount > 0,
    });
    copyText(prompt, 'prompt');
  };

  const handleCopyJson = () => {
    const json = buildMissingBlocksJson(items, { onlyOpen: false });
    copyText(json, 'json');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Fehlende Bausteine und Dev-Liste"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Kopfzeile */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Lightbulb className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc] leading-tight">
                Baustein-Wünsche &amp; Export
              </h2>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5">
                Entwickler-Backlog aller fehlenden Bausteine, die der KI-Assistent erkannt hat ({openCount} offen · {doneCount} erledigt).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dev-Liste schließen"
            className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter & Export-Leiste */}
        <div className="px-5 py-3 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-2.5">
          <div
            className="inline-flex items-center bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/80 dark:border-white/10"
            role="group"
            aria-label="Einträge filtern"
          >
            {(
              [
                { id: 'all', label: `Alle (${items.length})` },
                { id: 'open', label: `Offen (${openCount})` },
                { id: 'done', label: `Erledigt (${doneCount})` },
              ] as const
            ).map(({ id, label }) => {
              const active = filter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-950/90 text-[#0f172a] dark:text-[#f8fafc] shadow-xs ring-1 ring-slate-200/80 dark:ring-cyan-400/40'
                      : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyPrompt}
              disabled={items.length === 0}
              data-testid="copy-missing-prompt-btn"
              className="sm-rgb-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
            >
              {copiedMode === 'prompt' ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Prompt kopiert!
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" />
                  Als Coding-Prompt kopieren
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyJson}
              disabled={items.length === 0}
              data-testid="copy-missing-json-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200/90 dark:border-white/15 bg-white/85 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] hover:border-cyan-500/60 dark:hover:border-cyan-400/60 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-45 disabled:pointer-events-none"
            >
              {copiedMode === 'json' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  JSON kopiert!
                </>
              ) : (
                <>
                  <Code2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                  Als JSON kopieren
                </>
              )}
            </button>
          </div>
        </div>

        {/* Liste der gesammelten Ideen */}
        <div className="flex-1 overflow-y-auto p-5 space-y-2.5 sm-scroll min-h-[240px]">
          {items.length === 0 ? (
            <div className="py-12 px-4 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 text-amber-500 flex items-center justify-center mx-auto mb-3">
                <Lightbulb className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                Noch keine fehlenden Bausteine gesammelt.
              </p>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-1.5 leading-relaxed">
                Beschreibe im KI-Assistenten dein Wunsch-Design. Falls ein Baustein im Katalog ({STYLE_BLOCKS.length} Einträge) noch fehlt, landet er automatisch hier ohne Dubletten.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAssistant();
                }}
                className="mt-4 sm-rgb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                KI-Assistent öffnen
              </button>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-[#94a3b8]">
              In dieser Ansicht gibt es aktuell keine Einträge.
            </div>
          ) : (
            visibleItems.map((item) => {
              const isDone = item.status === 'done';
              const { categoryLabel, subgroupLabel } = resolveCategoryLabels(
                item.category,
                item.subgroup,
                STYLE_CATEGORIES,
              );
              return (
                <article
                  key={item.id}
                  data-testid="missing-block-item"
                  className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                    isDone
                      ? 'border-slate-200/60 dark:border-white/5 bg-slate-50/60 dark:bg-slate-950/30 opacity-75'
                      : 'border-slate-200/90 dark:border-white/15 bg-white/85 dark:bg-slate-950/55 hover:border-cyan-500/45 dark:hover:border-cyan-400/45'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleStatus(item.id)}
                    aria-label={isDone ? `„${item.name}“ wieder öffnen` : `„${item.name}“ als erledigt markieren`}
                    aria-pressed={isDone}
                    title={isDone ? 'Wieder öffnen' : 'Als erledigt markieren'}
                    className={`mt-0.5 shrink-0 cursor-pointer transition-colors ${
                      isDone
                        ? 'text-emerald-500 hover:text-emerald-600'
                        : 'text-slate-400 hover:text-cyan-500 dark:text-slate-500 dark:hover:text-cyan-400'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <Circle className="w-5 h-5" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-bold leading-tight ${
                          isDone
                            ? 'line-through text-slate-500 dark:text-[#94a3b8]'
                            : 'text-[#0f172a] dark:text-[#f8fafc]'
                        }`}
                      >
                        {item.name}
                      </h3>
                      <span className="font-mono-ui text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 whitespace-nowrap">
                        {item.count}× gewünscht
                      </span>
                      {isDone && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 whitespace-nowrap">
                          Erledigt
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] font-medium text-cyan-700 dark:text-cyan-400">
                      {categoryLabel} · {subgroupLabel}
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      <span className="font-semibold">Wirkung:</span> {item.description}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-[#94a3b8] leading-relaxed">
                      <span className="font-semibold">Warum es fehlt:</span> {item.reason}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`„${item.name}“ löschen`}
                    title="Eintrag löschen"
                    className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </article>
              );
            })
          )}
        </div>

        {/* Fußzeile */}
        <div className="px-5 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/45 flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500 dark:text-[#94a3b8]">
            {doneCount > 0 ? (
              <button
                type="button"
                onClick={onClearDone}
                className="font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                Erledigte ({doneCount}) entfernen
              </button>
            ) : (
              <span>Wird automatisch lokal im Browser gespeichert.</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-xl cursor-pointer transition-colors"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
