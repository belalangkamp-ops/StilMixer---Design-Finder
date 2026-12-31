import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Download,
  KeyRound,
  Loader2,
  Moon,
  RotateCw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { AiFreeCanvas, AiWebImage, AppearanceMode } from '../types/style';
import {
  buildSandboxedCanvasSrcDoc,
  buildStandaloneCanvasHtml,
  hasCanvasAppearanceSupport,
  hasDualCanvasAppearances,
} from '../utils/aiCreations';

export interface CanvasVariantUiState {
  canvasId: string;
  targetAppearance: AppearanceMode;
  status: 'loading' | 'error';
  error?: string;
  needsApiKey?: boolean;
}

interface FreeAiCanvasRendererProps {
  canvas: AiFreeCanvas;
  webImages: AiWebImage[];
  appearance: AppearanceMode;
  fullscreen?: boolean;
  compact?: boolean;
  variantState?: CanvasVariantUiState | null;
  onUpdateCanvas?: (canvasId: string, patch: Partial<AiFreeCanvas>) => void;
  onGenerateAppearanceVariant?: (canvas: AiFreeCanvas, targetAppearance: AppearanceMode) => void;
  onDismissVariantError?: () => void;
  onOpenApiKeySettings?: () => void;
}

/**
 * Rendert eine komplett frei von der KI erzeugte Webseite (HTML, CSS, SVG,
 * Animationen & interaktives JavaScript) in einem strikt isolierten Sandbox-Iframe
 * (`sandbox="allow-scripts"`, ohne `allow-same-origin`).
 * So kann die KI wirklich alles bauen, ohne jemals auf StyleMixer, API-Keys
 * oder den Browser-Speicher zugreifen zu können.
 */
export const FreeAiCanvasRenderer: React.FC<FreeAiCanvasRendererProps> = ({
  canvas,
  webImages,
  appearance,
  fullscreen = false,
  compact = false,
  variantState = null,
  onUpdateCanvas,
  onGenerateAppearanceVariant,
  onDismissVariantError,
  onOpenApiKeySettings,
}) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeTab, setCodeTab] = useState<'html' | 'css' | 'js'>('html');
  const [copied, setCopied] = useState(false);

  const srcDoc = useMemo(
    () => buildSandboxedCanvasSrcDoc(canvas, webImages, appearance),
    [canvas, webImages, appearance],
  );

  const matchingVariantState =
    variantState && variantState.canvasId === canvas.id ? variantState : null;
  const isGeneratingVariant = matchingVariantState?.status === 'loading';
  const variantError = matchingVariantState?.status === 'error' ? matchingVariantState : null;

  const hasDualAppearances = hasDualCanvasAppearances(canvas);
  const supportsCurrentAppearance = hasCanvasAppearanceSupport(canvas, appearance);
  const targetLabel = appearance === 'dark' ? 'Dunkelmodus' : 'Hellmodus';
  const generatingLabel =
    matchingVariantState?.targetAppearance === 'dark' ? 'Dunkelmodus' : 'Hellmodus';

  const activeVariant = canvas.appearanceVariants?.[appearance];
  const editorHtml = activeVariant?.html?.trim() ? activeVariant.html : canvas.html;
  const editorCss = activeVariant?.css?.trim() ? activeVariant.css : canvas.css;
  const editorJs = activeVariant?.js !== undefined ? activeVariant.js : (canvas.js ?? '');

  const handleCopyFullHtml = async () => {
    try {
      const fullHtml = buildStandaloneCanvasHtml(canvas, webImages, appearance);
      await navigator.clipboard.writeText(fullHtml);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Zwischenablage blockiert
    }
  };

  const handleDownloadHtml = () => {
    const fullHtml = buildStandaloneCanvasHtml(canvas, webImages, appearance);
    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${canvas.id || 'ki-seite'}.html`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      data-testid="free-ai-canvas-container"
      data-canvas-id={canvas.id}
      data-dual-appearances={hasDualAppearances ? 'true' : 'false'}
      className={`relative w-full flex flex-col ${
        fullscreen ? 'min-h-screen h-screen' : compact ? 'h-[360px]' : 'min-h-[680px]'
      }`}
    >
      {/* Dezente Info- & Werkzeugleiste (im Vollbild/Compact minimalistisch) */}
      {!compact && !fullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900/90 text-slate-100 border-b border-white/10 text-[11px] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
            <span className="font-semibold truncate">{canvas.title}</span>
            <div className="hidden sm:flex items-center gap-1">
              {canvas.features.slice(0, 4).map((feat) => (
                <span
                  key={feat}
                  className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-medium text-cyan-200 whitespace-nowrap"
                >
                  {feat}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isGeneratingVariant ? (
              <span
                data-testid="free-canvas-variant-loading"
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 font-medium whitespace-nowrap"
              >
                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                <span>{generatingLabel} wird erstellt …</span>
              </span>
            ) : hasDualAppearances ? (
              <span
                data-testid="free-canvas-dual-badge"
                title="Sowohl Hell- als auch Dunkelmodus gespeichert"
                className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/15 text-emerald-200 border border-emerald-400/25 text-[10.5px] font-medium whitespace-nowrap"
              >
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>Hell &amp; Dunkel</span>
              </span>
            ) : (
              !supportsCurrentAppearance &&
              onGenerateAppearanceVariant && (
                <button
                  type="button"
                  data-testid="free-canvas-generate-variant-btn"
                  onClick={() => onGenerateAppearanceVariant(canvas, appearance)}
                  title={`${targetLabel} für dieses Design jetzt per KI ergänzen`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/35 text-amber-100 border border-amber-400/35 font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  {appearance === 'dark' ? (
                    <Moon className="w-3 h-3 text-amber-300" aria-hidden="true" />
                  ) : (
                    <Sun className="w-3 h-3 text-amber-300" aria-hidden="true" />
                  )}
                  <span>{targetLabel} ergänzen</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              title="Animation & Skripte neu starten"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-slate-100 transition-colors cursor-pointer"
            >
              <RotateCw className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">Neu starten</span>
            </button>
            <button
              type="button"
              onClick={() => setCodeOpen((v) => !v)}
              data-testid="free-canvas-code-btn"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                codeOpen
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'bg-white/10 hover:bg-white/20 text-slate-100'
              }`}
            >
              <Code2 className="w-3 h-3" aria-hidden="true" />
              <span>Code</span>
            </button>
            <button
              type="button"
              onClick={handleCopyFullHtml}
              title="Komplette HTML-Datei kopieren"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-slate-100 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Kopiert</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Kopieren</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              title="Als eigenständige HTML-Datei herunterladen"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 border border-cyan-400/30 transition-colors cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">HTML</span>
            </button>
          </div>
        </div>
      )}

      {/* Hinweis-Leiste während der automatischen KI-Nachgenerierung im Vollbild oder bei Fehlern */}
      {!compact && variantError && (
        <div
          role="alert"
          data-testid="free-canvas-variant-error"
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-rose-950/90 text-rose-100 border-b border-rose-500/35 text-[11px] shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
            <span className="leading-snug">{variantError.error}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {variantError.needsApiKey && onOpenApiKeySettings && (
              <button
                type="button"
                onClick={onOpenApiKeySettings}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer transition-colors"
              >
                <KeyRound className="w-3 h-3" aria-hidden="true" />
                API-Key eintragen
              </button>
            )}
            {onGenerateAppearanceVariant && (
              <button
                type="button"
                onClick={() => onGenerateAppearanceVariant(canvas, variantError.targetAppearance)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white font-medium cursor-pointer transition-colors"
              >
                <RotateCw className="w-3 h-3" aria-hidden="true" />
                Erneut versuchen
              </button>
            )}
            {onDismissVariantError && (
              <button
                type="button"
                onClick={onDismissVariantError}
                aria-label="Hinweis schließen"
                className="p-1 rounded-md hover:bg-white/15 text-rose-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Sicher isolierte Voll-Freiheit-Vorschau */}
      <div className="relative flex-1 flex flex-col min-h-0">
        {!compact && isGeneratingVariant && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-3 right-3 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/85 text-cyan-100 border border-cyan-400/40 backdrop-blur-md shadow-lg text-[11px] font-medium"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-300" aria-hidden="true" />
            <span>KI erstellt {generatingLabel} &amp; speichert beide Modi …</span>
          </div>
        )}

        <iframe
          key={`${canvas.id}-${reloadKey}`}
          data-testid="free-ai-canvas-iframe"
          title={canvas.title}
          srcDoc={srcDoc}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          className={`w-full border-0 bg-white block flex-1 ${
            fullscreen ? 'min-h-screen h-screen' : compact ? 'h-full' : 'min-h-[640px]'
          }`}
        />
      </div>

      {/* Aufklappbarer Live-Code-Editor (HTML / CSS / JS) */}
      {codeOpen && !compact && !fullscreen && (
        <div
          data-testid="free-canvas-code-drawer"
          className="absolute inset-x-0 bottom-0 h-[56%] min-h-[260px] bg-slate-950/95 backdrop-blur-md border-t border-cyan-400/35 text-slate-100 flex flex-col z-30 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10">
            <div className="flex items-center gap-1">
              {(['html', 'css', 'js'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCodeTab(tab)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wide cursor-pointer transition-colors ${
                    codeTab === tab
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {tab}
                </button>
              ))}
              {activeVariant && (
                <span className="text-[10px] text-cyan-300 ml-2">
                  Aktive Ansicht: {appearance === 'dark' ? 'Dunkel' : 'Hell'}
                </span>
              )}
              {!onUpdateCanvas && (
                <span className="text-[10px] text-slate-400 ml-2">Nur Ansicht</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyFullHtml}
                className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium cursor-pointer"
              >
                {copied ? 'HTML kopiert!' : 'Gesamt-HTML kopieren'}
              </button>
              <button
                type="button"
                onClick={() => setCodeOpen(false)}
                aria-label="Code-Ansicht schließen"
                className="p-1 rounded-md hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <textarea
            value={codeTab === 'html' ? editorHtml : codeTab === 'css' ? editorCss : editorJs}
            readOnly={!onUpdateCanvas}
            onChange={(e) => {
              if (!onUpdateCanvas) return;
              const val = e.target.value;
              if (activeVariant) {
                onUpdateCanvas(canvas.id, {
                  appearanceVariants: {
                    ...canvas.appearanceVariants,
                    [appearance]: {
                      ...activeVariant,
                      ...(codeTab === 'html' ? { html: val } : {}),
                      ...(codeTab === 'css' ? { css: val } : {}),
                      ...(codeTab === 'js' ? { js: val } : {}),
                    },
                  },
                });
                return;
              }
              if (codeTab === 'html') onUpdateCanvas(canvas.id, { html: val });
              if (codeTab === 'css') onUpdateCanvas(canvas.id, { css: val });
              if (codeTab === 'js') onUpdateCanvas(canvas.id, { js: val });
            }}
            spellCheck={false}
            aria-label={`${codeTab.toUpperCase()}-Code der freien KI-Leinwand`}
            className="flex-1 w-full p-3 font-mono text-[11.5px] leading-relaxed bg-slate-950 text-cyan-100 outline-none resize-none sm-scroll"
          />
        </div>
      )}
    </div>
  );
};

