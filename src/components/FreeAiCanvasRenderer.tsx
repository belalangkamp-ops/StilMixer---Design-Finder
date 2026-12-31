import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, Download, RotateCw, Sparkles, X } from 'lucide-react';
import { AiFreeCanvas, AiWebImage, AppearanceMode } from '../types/style';
import {
  buildSandboxedCanvasSrcDoc,
  buildStandaloneCanvasHtml,
} from '../utils/aiCreations';

interface FreeAiCanvasRendererProps {
  canvas: AiFreeCanvas;
  webImages: AiWebImage[];
  appearance: AppearanceMode;
  fullscreen?: boolean;
  compact?: boolean;
  onUpdateCanvas?: (canvasId: string, patch: Partial<AiFreeCanvas>) => void;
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
  onUpdateCanvas,
}) => {
  const [reloadKey, setReloadKey] = useState(0);
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeTab, setCodeTab] = useState<'html' | 'css' | 'js'>('html');
  const [copied, setCopied] = useState(false);

  const srcDoc = useMemo(
    () => buildSandboxedCanvasSrcDoc(canvas, webImages, appearance),
    [canvas, webImages, appearance],
  );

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

      {/* Sicher isolierte Voll-Freiheit-Vorschau */}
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
            value={codeTab === 'html' ? canvas.html : codeTab === 'css' ? canvas.css : canvas.js ?? ''}
            readOnly={!onUpdateCanvas}
            onChange={(e) => {
              if (!onUpdateCanvas) return;
              const val = e.target.value;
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
