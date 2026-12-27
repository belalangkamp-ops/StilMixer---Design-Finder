import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  GripVertical,
  KeyRound,
  Lightbulb,
  Loader2,
  Send,
  Settings,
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
import {
  AiProgressUpdate,
  AiRequestError,
  buildCompactAiPayload,
  isApiKeyErrorMessage,
  requestAiRecommendation,
} from '../utils/aiRecommend';
import {
  clampPointToViewport,
  FloatingPoint,
  FULLSCREEN_AI_DRAWER_POS_KEY,
  loadFloatingPos,
  saveFloatingPos,
} from '../utils/floatingDrag';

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
  userApiKey: string;
  hasServerKey: boolean;
  apiKeyChecked: boolean;
  onOpenApiKeySettings: () => void;
  variant?: 'modal' | 'drawer';
}

const EXAMPLE_PROMPTS = [
  'Mystische Unterwasser-Seite mit Glas-Karten, Blasen & Seestern-Stickern',
  'Coole Skateboard-Vereinsseite im 90er-Look mit Neon und Funken-Effekt',
  'Ruhige Bäckerei-Webseite mit warmem Papier, Brot-Stickern & Handschrift',
  'Futuristischer Tech-Shop in Türkis mit Regen-Tropfen auf dem Glas',
];

/**
 * KI-Assistent für StyleMixer:
 * - Nutzt automatisch einen eigenen Gemini API-Key aus den Einstellungen (auch auf GitHub Pages)
 *   oder alternativ die Server-Route `/api/ai/recommend`
 * - Zeigt bei fehlendem oder falschem Key eine klare Fehlermeldung mit Direkt-Knopf zu den Einstellungen
 * - Baut den bestmöglichen Mix ausschließlich aus echten Katalog-IDs & sammelt Lücken in der Dev-Liste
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
  userApiKey,
  hasServerKey,
  apiKeyChecked,
  onOpenApiKeySettings,
  variant = 'modal',
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<AiProgressUpdate>({
    percent: 0,
    label: '',
  });
  const [elapsedMs, setElapsedMs] = useState(0);
  const [drawerPos, setDrawerPos] = useState<FloatingPoint | null>(() =>
    loadFloatingPos(FULLSCREEN_AI_DRAWER_POS_KEY),
  );
  const [isDraggingDrawer, setIsDraggingDrawer] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const drawerWrapRef = useRef<HTMLDivElement | null>(null);
  const drawerDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
    height: number;
  } | null>(null);
  const maxProgressRef = useRef(0);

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

  useEffect(() => {
    if (!loading) {
      maxProgressRef.current = 0;
      return;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const ms = Date.now() - startedAt;
      setElapsedMs(ms);
      // Gleichmäßiger Fortschritt während die KI analysiert (nie rückwärts, nie 100 % vor Abschluss)
      const curvePct = Math.min(88, Math.round(16 + 72 * (1 - Math.exp(-ms / 1800))));
      if (curvePct > maxProgressRef.current) {
        maxProgressRef.current = curvePct;
        const label =
          curvePct < 24
            ? `Katalog (${STYLE_BLOCKS.length} Bausteine) kompakt verpackt …`
            : curvePct < 56
              ? `KI prüft alle ${STYLE_BLOCKS.length} Bausteine …`
              : 'Mix & fehlende Ideen werden zusammengestellt …';
        setProgress({ percent: curvePct, label });
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    if (!open || variant !== 'drawer') return;
    const clampCurrent = () => {
      const el = drawerWrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setDrawerPos((prev) => {
        if (!prev) return prev;
        return clampPointToViewport(
          prev,
          rect.width,
          rect.height,
          window.innerWidth,
          window.innerHeight,
        );
      });
    };
    clampCurrent();
    window.addEventListener('resize', clampCurrent);
    return () => window.removeEventListener('resize', clampCurrent);
  }, [open, variant]);

  if (!open) return null;

  const hasUserKey = userApiKey.trim().length > 0;
  const isMissingKey = apiKeyChecked && !hasUserKey && !hasServerKey;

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
    maxProgressRef.current = 8;
    setElapsedMs(0);
    setProgress({
      percent: 8,
      label: `Katalog (${STYLE_BLOCKS.length} Bausteine) wird vorbereitet …`,
    });
    setLoading(true);

    try {
      const { catalog, categories } = buildCompactAiPayload(STYLE_BLOCKS, STYLE_CATEGORIES);
      const suggestion = await requestAiRecommendation(
        {
          prompt,
          catalog,
          categories,
          activeIds,
          currentTemplateId: templateId,
          currentAppearance: previewAppearance,
        },
        STYLE_BLOCKS_BY_ID,
        userApiKey,
        (update) => {
          if (update.percent >= maxProgressRef.current) {
            maxProgressRef.current = update.percent;
            setProgress(update);
          }
        },
      );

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
      const needsApiKey =
        err instanceof AiRequestError ? err.needsApiKey : isApiKeyErrorMessage(message);
      onAddMessage({
        id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: message,
        isError: true,
        needsApiKey,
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

  const isDrawer = variant === 'drawer';

  const handleDrawerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawer) return;
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select')) return;
    const el = drawerWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    drawerDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      width: rect.width,
      height: rect.height,
    };
    setIsDraggingDrawer(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // synthetischer oder bereits beendeter Pointer
    }
  };

  const handleDrawerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = drawerDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const next = clampPointToViewport(
      {
        x: drag.originX + (e.clientX - drag.startX),
        y: drag.originY + (e.clientY - drag.startY),
      },
      drag.width,
      drag.height,
      window.innerWidth,
      window.innerHeight,
    );
    setDrawerPos(next);
  };

  const handleDrawerPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = drawerDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const next = clampPointToViewport(
      {
        x: drag.originX + (e.clientX - drag.startX),
        y: drag.originY + (e.clientY - drag.startY),
      },
      drag.width,
      drag.height,
      window.innerWidth,
      window.innerHeight,
    );
    setDrawerPos(next);
    saveFloatingPos(FULLSCREEN_AI_DRAWER_POS_KEY, next);
    drawerDragRef.current = null;
    setIsDraggingDrawer(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // bereits freigegeben
    }
  };

  const panelContent = (
    <div
      role={isDrawer ? 'region' : undefined}
      aria-label={isDrawer ? 'KI-Assistent' : undefined}
      data-testid={isDrawer ? 'ai-assistant-drawer' : 'ai-assistant-modal'}
      className={
        isDrawer
          ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/90 dark:border-white/15 shadow-[0_20px_60px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.75)] w-[min(420px,calc(100vw-1rem))] h-[min(560px,calc(100vh-6rem))] flex flex-col overflow-hidden'
          : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden'
      }
    >
        {/* Kopfzeile (im Vollbild-Drawer zum Verschieben greifbar) */}
        <div
          data-testid={isDrawer ? 'ai-drawer-drag-handle' : undefined}
          onPointerDown={isDrawer ? handleDrawerPointerDown : undefined}
          onPointerMove={isDrawer ? handleDrawerPointerMove : undefined}
          onPointerUp={isDrawer ? handleDrawerPointerEnd : undefined}
          onPointerCancel={isDrawer ? handleDrawerPointerEnd : undefined}
          title={isDrawer ? 'Ziehen, um das KI-Fenster zu verschieben' : undefined}
          className={`flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200/80 dark:border-white/10 ${
            isDrawer
              ? `select-none touch-none ${isDraggingDrawer ? 'cursor-grabbing' : 'cursor-grab'}`
              : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isDrawer && (
              <GripVertical
                className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 -ml-1"
                aria-hidden="true"
              />
            )}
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

        {/* Fehlermeldung bei fehlendem API-Key */}
        {isMissingKey && (
          <div
            role="alert"
            data-testid="assistant-missing-key-banner"
            className="mx-5 mt-4 p-3.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 text-rose-900 dark:text-rose-100 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <KeyRound className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-bold">Kein API-Key vorhanden</p>
                <p className="text-rose-800 dark:text-rose-200 leading-relaxed">
                  Um den KI-Assistenten (z.&nbsp;B. auf GitHub Pages) zu nutzen, hinterlege bitte deinen eigenen Gemini API-Key in den Einstellungen.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenApiKeySettings}
              data-testid="assistant-goto-settings-btn"
              className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              Zu den Einstellungen
            </button>
          </div>
        )}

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
                  Ich wähle die passenden Bausteine aus dem gesamten Katalog direkt für dich aus. Fehlt etwas (z.&nbsp;B. ein neues Sticker-Set oder ein Effekt), merke ich es automatisch in der Dev-Liste vor.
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
                const showSettingsButton = msg.needsApiKey || isApiKeyErrorMessage(msg.text);
                return (
                  <div
                    key={msg.id}
                    role="alert"
                    data-testid="assistant-error-message"
                    className="p-3.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs flex flex-col gap-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" aria-hidden="true" />
                      <span className="leading-relaxed">{msg.text}</span>
                    </div>
                    {showSettingsButton && (
                      <div>
                        <button
                          type="button"
                          onClick={onOpenApiKeySettings}
                          data-testid="assistant-error-goto-settings-btn"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                          Zu den Einstellungen
                        </button>
                      </div>
                    )}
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
            <div
              data-testid="assistant-progress-card"
              className="w-full max-w-md p-3.5 rounded-2xl border border-cyan-500/30 dark:border-cyan-400/25 bg-slate-50/90 dark:bg-slate-950/70 space-y-2 shadow-xs"
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-[#0f172a] dark:text-[#f8fafc] min-w-0">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500 shrink-0" aria-hidden="true" />
                  <span className="truncate">{progress.label || `Prüfe alle ${STYLE_BLOCKS.length} Bausteine …`}</span>
                </span>
                <span className="font-mono-ui text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 whitespace-nowrap shrink-0">
                  {progress.percent}&nbsp;%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Fortschritt der KI-Analyse"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percent}
                data-testid="assistant-progress-bar"
                className="w-full h-2 rounded-full bg-slate-200/90 dark:bg-slate-800/90 overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-violet-500 to-pink-500 transition-[width] duration-200 ease-out"
                  style={{ width: `${Math.max(4, Math.min(100, progress.percent))}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-[#94a3b8]">
                <span>Kompakt-Modus aktiv (spart Token-Kontingent)</span>
                <span className="font-mono-ui whitespace-nowrap">
                  {(elapsedMs / 1000).toFixed(1).replace('.', ',')}&nbsp;s
                </span>
              </div>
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
  );

  if (isDrawer) {
    return (
      <div
        ref={drawerWrapRef}
        style={
          drawerPos
            ? { left: `${drawerPos.x}px`, top: `${drawerPos.y}px` }
            : { right: '16px', bottom: '80px' }
        }
        className="fixed z-[45] pointer-events-auto"
      >
        {panelContent}
      </div>
    );
  }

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
      {panelContent}
    </div>
  );
};
