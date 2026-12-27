import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { STYLE_CATEGORIES } from '../data/categories';
import { DEMO_TEMPLATES } from '../data/templates';
import {
  AiMixSuggestion,
  AppearanceMode,
  AssistantMessage,
  DemoTemplateId,
  MissingBlockProposal,
} from '../types/style';
import { sanitizeAiMixResponse } from '../utils/missingBlocks';

interface AiAssistantModalProps {
  open: boolean;
  onClose: () => void;
  activeIds: string[];
  templateId: DemoTemplateId;
  previewAppearance: AppearanceMode;
  messages: AssistantMessage[];
  onAddMessage: (msg: AssistantMessage) => void;
  onApplySuggestion: (suggestion: AiMixSuggestion) => void;
  onRecordMissingBlocks: (
    blocks: MissingBlockProposal[],
    prompt: string,
  ) => { addedCount: number; incrementedCount: number };
  openBacklogCount: number;
  onOpenBacklog: () => void;
}

const EXAMPLE_PROMPTS = [
  'Mystische Unterwasser-Seite mit Glas-Karten, Blasen & Seestern-Stickern',
  'Coole Skateboard-Vereinsseite im 90er-Look mit Neon und Funken-Effekt',
  'Ruhige Bäckerei-Webseite mit warmem Papier, Brot-Stickern & Handschrift',
  'Futuristischer Tech-Shop in Türkis mit Regen-Tropfen auf dem Glas',
];

/**
 * KI-Assistent für StyleMixer:
 * - Prüft über den Server den gesamten Baustein-Katalog (auch bei 500+ Bausteinen)
 * - Baut den bestmöglichen Mix ausschließlich aus echten Katalog-IDs
 * - Erkennt echte Lücken und speichert `missingBlocks` automatisch in der lokalen Ideen-Liste
 */
export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  open,
  onClose,
  activeIds,
  templateId,
  previewAppearance,
  messages,
  onAddMessage,
  onApplySuggestion,
  onRecordMissingBlocks,
  openBacklogCount,
  onOpenBacklog,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages, loading]);

  if (!open) return null;

  const submitPrompt = async (rawText: string) => {
    const prompt = rawText.trim();
    if (!prompt || loading) return;

    setInput('');
    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: prompt,
      createdAt: Date.now(),
    };
    onAddMessage(userMsg);
    setLoading(true);

    try {
      const compactCatalog = STYLE_BLOCKS.map((b) => ({
        id: b.id,
        name: b.name,
        categoryId: b.categoryId,
        subgroupId: b.subgroupId,
        description: b.description,
        tags: b.tags.slice(0, 5),
      }));

      const compactCategories = STYLE_CATEGORIES.map((c) => ({
        id: c.id,
        label: c.label,
        subgroups: c.subgroups.map((s) => ({ id: s.id, label: s.label })),
      }));

      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          catalog: compactCatalog,
          categories: compactCategories,
          activeIds,
          currentTemplateId: templateId,
          currentAppearance: previewAppearance,
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errText =
          typeof payload?.error === 'string'
            ? payload.error
            : `Fehler ${res.status}: Die KI-Anfrage ist fehlgeschlagen.`;
        throw new Error(errText);
      }

      const suggestion = sanitizeAiMixResponse(payload, STYLE_BLOCKS_BY_ID);

      if (suggestion.missingBlocks.length > 0) {
        onRecordMissingBlocks(suggestion.missingBlocks, prompt);
      }

      if (suggestion.selectedIds.length > 0 || suggestion.templateId || suggestion.colorFocus) {
        onApplySuggestion(suggestion);
      }

      onAddMessage({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: suggestion.reply,
        suggestion,
        createdAt: Date.now(),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Die Verbindung zum KI-Assistenten konnte nicht hergestellt werden.';
      onAddMessage({
        id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: message,
        isError: true,
        createdAt: Date.now(),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPrompt(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="KI-Assistent"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Kopfzeile */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-xl sm-rgb-btn-primary flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc] leading-tight">
                KI-Assistent
              </h2>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5 truncate">
                Durchsucht alle {STYLE_BLOCKS.length} Bausteine &amp; sammelt fehlende Ideen automatisch.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBacklog();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dev-Liste ({openBacklogCount})</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="KI-Assistent schließen"
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chat-Verlauf */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4 sm-scroll min-h-[260px]"
        >
          {messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="text-center max-w-md mx-auto">
                <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                  Beschreib mir deinen Wunsch-Look!
                </p>
                <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-1 leading-relaxed">
                  Ich wähle die passenden Bausteine aus dem gesamten Katalog direkt für dich aus. Fehlt etwas (z. B. ein neues Sticker-Set oder ein Effekt), merke ich es automatisch in der Dev-Liste vor.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {EXAMPLE_PROMPTS.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => submitPrompt(example)}
                    className="text-left p-3 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-slate-950/50 hover:border-cyan-500/60 dark:hover:border-cyan-400/60 text-xs text-slate-700 dark:text-slate-200 transition-all flex items-start justify-between gap-2 cursor-pointer"
                  >
                    <span className="leading-snug">{example}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-sm sm-rgb-btn-primary text-xs font-medium leading-relaxed shadow-xs">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              if (msg.isError) {
                return (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" aria-hidden="true" />
                    <span className="leading-relaxed">{msg.text}</span>
                  </div>
                );
              }

              const sug = msg.suggestion;
              return (
                <div key={msg.id} className="flex flex-col gap-2 max-w-[94%]">
                  <div className="p-3.5 rounded-2xl rounded-bl-sm border border-slate-200/90 dark:border-white/15 bg-slate-50/90 dark:bg-slate-950/65 text-xs text-[#0f172a] dark:text-[#f8fafc] leading-relaxed space-y-3">
                    <p>{msg.text}</p>

                    {sug && (sug.selectedIds.length > 0 || sug.templateId || sug.colorFocus) && (
                      <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-400">
                            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Mix angewendet ({sug.selectedIds.length} Bausteine
                            {sug.templateId ? ` · ${DEMO_TEMPLATES[sug.templateId].label}` : ''}
                            {sug.appearance ? ` · Demo ${sug.appearance === 'dark' ? 'Dunkel' : 'Hell'}` : ''})
                          </span>
                          <button
                            type="button"
                            onClick={() => onApplySuggestion(sug)}
                            className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                          >
                            Erneut anwenden
                          </button>
                        </div>
                        {sug.selectedIds.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {sug.selectedIds.map((id) => {
                              const b = STYLE_BLOCKS_BY_ID[id];
                              if (!b) return null;
                              return (
                                <span
                                  key={id}
                                  className="px-2 py-0.5 rounded-md bg-white/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 text-[10.5px] font-medium text-slate-700 dark:text-slate-200"
                                >
                                  {b.name}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Separat erkannte fehlende Bausteine */}
                    {sug && sug.missingBlocks.length > 0 && (
                      <div
                        data-testid="assistant-missing-blocks"
                        className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                            Auf deine Ideen-Liste gesetzt ({sug.missingBlocks.length}):
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenBacklog();
                            }}
                            className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 underline cursor-pointer"
                          >
                            Dev-Liste öffnen
                          </button>
                        </div>
                        <ul className="space-y-1.5">
                          {sug.missingBlocks.map((mb, idx) => (
                            <li
                              key={`${mb.name}-${idx}`}
                              className="text-[11px] text-amber-950 dark:text-amber-100 leading-snug"
                            >
                              <span className="font-bold">{mb.name}</span>{' '}
                              <span className="text-amber-800/80 dark:text-amber-300/80">
                                ({mb.category}/{mb.subgroup})
                              </span>
                              : {mb.description}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-[#94a3b8]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500" aria-hidden="true" />
              Prüfe alle {STYLE_BLOCKS.length} Bausteine &amp; suche nach Lücken …
            </div>
          )}
        </div>

        {/* Eingabezeile */}
        <form
          onSubmit={handleSubmit}
          className="px-4 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/45 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="z. B. Cozy Café mit Dampf-Animation, Kreidetafel & Kaffee-Stickern …"
            aria-label="Design-Wunsch eingeben"
            disabled={loading}
            className="flex-1 h-10 px-3.5 text-xs rounded-xl border border-slate-200/90 dark:border-white/15 bg-white/90 dark:bg-slate-900/90 text-[#0f172a] dark:text-[#f8fafc] placeholder:text-slate-400 dark:placeholder:text-[#94a3b8] focus:border-cyan-500 dark:focus:border-cyan-400 outline-none transition-colors disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="sm-rgb-btn-primary h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-45 disabled:pointer-events-none"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Mix bauen</span>
          </button>
        </form>
      </div>
    </div>
  );
};
