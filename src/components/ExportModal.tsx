import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  AiCreationsState,
  AppearanceMode,
  ColorFocusState,
  DemoTemplateId,
  ExperienceMode,
  ReferenceImage,
} from '../types/style';
import {
  buildAiDesignPrompt,
  buildRecipeCss,
  buildRecipeText,
  resolveEffectivePromptMode,
} from '../utils/styleEngine';
import {
  downloadDataUrl,
  readReferenceImageFile,
  renderDesignBriefPng,
  renderPreviewPng,
} from '../utils/exportImages';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  activeIds: string[];
  colorFocus: ColorFocusState;
  appearance: AppearanceMode;
  mode: ExperienceMode;
  templateId: DemoTemplateId;
  previewRef: React.RefObject<HTMLDivElement | null>;
  referenceImages: ReferenceImage[];
  onAddReferenceImages: (images: ReferenceImage[]) => void;
  onRemoveReferenceImage: (id: string) => void;
  aiCreations?: AiCreationsState;
  useCustomLayout?: boolean;
  useFreeCanvas?: boolean;
  onUpdateTopic?: (nextTopic: string) => void;
}

const PREVIEW_FILENAME = 'design-beispiel-vorschau.png';
const BRIEF_FILENAME = 'design-steckbrief.png';

/**
 * KI-Design-Prompt & Beispielbild-Export-Dialog:
 * - Erzeugt automatisch einen fertigen deutschen Prompt für Coding-/Design-KIs
 * - Rendert lokal im Browser Beispiel-Fotos als PNG (Vorschau + Design-Steckbrief)
 * - Schützt alle bestehenden Referenzbilder & Stil-Entscheidungen strikt vor Verlust
 */
export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  activeIds,
  colorFocus,
  appearance,
  mode,
  templateId,
  previewRef,
  referenceImages,
  onAddReferenceImages,
  onRemoveReferenceImage,
  aiCreations,
  useCustomLayout = false,
  useFreeCanvas = false,
  onUpdateTopic,
}) => {
  const [activeTab, setActiveTab] = useState<'prompt' | 'classic'>('prompt');
  const [copiedMode, setCopiedMode] = useState<'none' | 'prompt' | 'text' | 'css' | 'all'>('none');

  const [includePreviewImage, setIncludePreviewImage] = useState(true);
  const [includeBriefImage, setIncludeBriefImage] = useState(false);
  const [includeRefImages, setIncludeRefImages] = useState(true);
  const [includeFreeCanvasCode, setIncludeFreeCanvasCode] = useState(false);

  const [previewPngUrl, setPreviewPngUrl] = useState<string | null>(null);
  const [briefPngUrl, setBriefPngUrl] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState(false);
  const [exportError, setExportError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Zurücksetzen von Statusmeldungen beim Öffnen; bestehende Referenzbilder bleiben IMMER erhalten.
  useEffect(() => {
    if (!open) return;
    setExportError('');
    setStatusNotice('');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeTheme = aiCreations?.themeEnabled && aiCreations.customTheme ? aiCreations.customTheme : null;
  const activeCanvas =
    useFreeCanvas && aiCreations && aiCreations.freeCanvases.length > 0
      ? aiCreations.freeCanvases.find((c) => c.id === aiCreations.activeCanvasId) ??
        aiCreations.freeCanvases[0]
      : null;
  const activeLayout =
    !activeCanvas && useCustomLayout && aiCreations && aiCreations.customLayouts.length > 0
      ? aiCreations.customLayouts.find((l) => l.id === aiCreations.activeLayoutId) ??
        aiCreations.customLayouts[0]
      : null;
  const enabledCustomBlocks = aiCreations ? aiCreations.customBlocks.filter((b) => b.enabled) : [];
  const webImagesCount = aiCreations?.webImages.length ?? 0;

  const detectedTopic =
    aiCreations?.topic?.trim() ||
    activeCanvas?.title ||
    activeLayout?.tabLabel ||
    activeTheme?.name ||
    '';

  const hasAnyAiExtension = Boolean(
    activeTheme || activeLayout || activeCanvas || enabledCustomBlocks.length > 0 || webImagesCount > 0,
  );
  const effectiveExportMode = resolveEffectivePromptMode(mode, activeIds, hasAnyAiExtension);

  const aiPrompt = buildAiDesignPrompt({
    activeIds,
    colorFocus,
    appearance,
    mode,
    templateId,
    includePreviewImage,
    includeBriefImage,
    referenceImages: includeRefImages ? referenceImages : [],
    aiCreations,
    useCustomLayout,
    useFreeCanvas,
    includeFreeCanvasCode,
  });

  const recipeText = buildRecipeText(activeIds, colorFocus, undefined, appearance, aiCreations);
  const recipeCss = buildRecipeCss(activeIds, colorFocus, undefined, appearance);
  const combined = `${recipeText}\n\n${recipeCss}`;

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? '' : curr));
    }, 3000);
  };

  const copyToClipboard = async (
    value: string,
    target: 'prompt' | 'text' | 'css' | 'all',
  ) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedMode(target);
    window.setTimeout(() => setCopiedMode('none'), 2200);
  };

  const getCanvasElement = (): HTMLElement | null => {
    const wrapper = previewRef.current;
    if (!wrapper) return null;
    return wrapper.querySelector('[data-testid="demo-preview-canvas"]');
  };

  const handleGeneratePreviewPng = async () => {
    setExportError('');
    setIsGeneratingPreview(true);
    try {
      const dataUrl = await renderPreviewPng({
        activeIds,
        colorFocus,
        appearance,
        mode: effectiveExportMode,
        templateId,
        previewElement: getCanvasElement(),
      });
      setPreviewPngUrl(dataUrl);
      setIncludePreviewImage(true);
      flashNotice(`„${PREVIEW_FILENAME}“ erstellt – bestehende Bilder blieben unverändert.`);
    } catch {
      setExportError('Das Beispiel-Foto konnte nicht erstellt werden. Bitte versuche es erneut.');
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  const handleGenerateBriefPng = async () => {
    setExportError('');
    setIsGeneratingBrief(true);
    try {
      const dataUrl = await renderDesignBriefPng({
        activeIds,
        colorFocus,
        appearance,
        mode: effectiveExportMode,
        templateId,
        referenceImages,
      });
      setBriefPngUrl(dataUrl);
      setIncludeBriefImage(true);
      flashNotice(`„${BRIEF_FILENAME}“ erstellt – bestehende Bilder blieben unverändert.`);
    } catch {
      setExportError('Der Design-Steckbrief konnte nicht erstellt werden. Bitte versuche es erneut.');
    } finally {
      setIsGeneratingBrief(false);
    }
  };

  const handleAddFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setExportError('');
    try {
      const loaded = await Promise.all(files.map((file) => readReferenceImageFile(file)));
      onAddReferenceImages(loaded);
      setIncludeRefImages(true);
      flashNotice(
        loaded.length === 1
          ? `Referenzbild „${loaded[0].name}“ sicher hinzugefügt.`
          : `${loaded.length} Referenzbilder sicher hinzugefügt.`,
      );
    } catch {
      setExportError('Mindestens eine Datei konnte nicht als Bild gelesen werden.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="KI-Design-Prompt und Beispielbild-Export"
    >
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Kopfzeile */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200/80 dark:border-white/10">
          <div className="min-w-0">
            <h2 className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc]">
              KI-Design-Prompt & Beispielbild
            </h2>
            <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5">
              Erzeugt einen selbsterklärenden Prompt inkl. aller Baustein-Beschreibungen für jede andere KI – plus PNG-Beispielbild lokal im Browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Export schließen"
            className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab-Umschalter */}
        <div
          className="px-5 pt-3 pb-0 flex items-center gap-2 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-950/40"
          role="tablist"
          aria-label="Export-Ansicht"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'prompt'}
            onClick={() => setActiveTab('prompt')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'prompt'
                ? 'border-cyan-500 dark:border-cyan-400 text-[#0f172a] dark:text-[#f8fafc]'
                : 'border-transparent text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            KI-Prompt & Bilder
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'classic'}
            onClick={() => setActiveTab('classic')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'classic'
                ? 'border-cyan-500 dark:border-cyan-400 text-[#0f172a] dark:text-[#f8fafc]'
                : 'border-transparent text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
            }`}
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            Übersicht & CSS
          </button>
        </div>

        {/* Inhalt */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 sm-scroll">
          {activeTab === 'prompt' ? (
            <>
              {/* Schutz-Hinweis */}
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-200">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong>Geschützt:</strong> Das Erzeugen des Prompts oder Beispielbilds verändert oder löscht niemals deine bisher ausgewählten Bilder, Referenz-Assets oder Design-Einstellungen.
                </p>
              </div>

              {exportError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {exportError}
                </div>
              )}

              {statusNotice && (
                <div
                  className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs font-medium text-cyan-800 dark:text-cyan-200"
                  role="status"
                >
                  {statusNotice}
                </div>
              )}

              {/* Bereich: Zusammenarbeit mit dem KI-Assistenten (Thema & Erweiterungen) */}
              <section
                data-testid="export-ai-sync-section"
                className="p-3.5 rounded-xl border border-violet-500/30 bg-violet-500/6 dark:bg-violet-500/10 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300 shrink-0" aria-hidden="true" />
                    <label
                      htmlFor="export-topic-input"
                      className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc]"
                    >
                      Thema / Projekt-Ausrichtung
                    </label>
                  </div>
                  {detectedTopic && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-700 dark:text-violet-200 border border-violet-500/25">
                      Mit KI-Assistent synchronisiert
                    </span>
                  )}
                </div>

                <input
                  id="export-topic-input"
                  type="text"
                  value={aiCreations?.topic ?? ''}
                  onChange={(e) => onUpdateTopic?.(e.target.value)}
                  placeholder={
                    detectedTopic || 'z. B. Minecraft-Server, Bäckerei-Shop, Cyberpunk-Portfolio …'
                  }
                  data-testid="export-topic-input"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200/90 dark:border-white/15 bg-white/90 dark:bg-slate-900/80 text-[#0f172a] dark:text-[#f8fafc] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />

                {hasAnyAiExtension ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                      <span className="text-slate-600 dark:text-[#94a3b8] font-medium">
                        Automatisch im Prompt enthalten:
                      </span>
                      {activeTheme && (
                        <span className="px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-800/80 border border-violet-500/25 text-violet-700 dark:text-violet-200 font-semibold">
                          Look: {activeTheme.name}
                        </span>
                      )}
                      {activeLayout && (
                        <span className="px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-800/80 border border-violet-500/25 text-violet-700 dark:text-violet-200 font-semibold">
                          Aufbau: {activeLayout.tabLabel}
                        </span>
                      )}
                      {activeCanvas && (
                        <span className="px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-800/80 border border-fuchsia-500/30 text-fuchsia-700 dark:text-fuchsia-200 font-semibold">
                          Freie Leinwand: {activeCanvas.tabLabel}
                        </span>
                      )}
                      {enabledCustomBlocks.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-800/80 border border-cyan-500/30 text-cyan-700 dark:text-cyan-200 font-semibold">
                          {enabledCustomBlocks.length} KI-Baustein{enabledCustomBlocks.length === 1 ? '' : 'e'}
                        </span>
                      )}
                      {webImagesCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-white/85 dark:bg-slate-800/80 border border-emerald-500/30 text-emerald-700 dark:text-emerald-200 font-semibold">
                          {webImagesCount} Web-Bild{webImagesCount === 1 ? '' : 'er'}
                        </span>
                      )}
                    </div>

                    {activeCanvas && (
                      <label className="inline-flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeFreeCanvasCode}
                          onChange={(e) => setIncludeFreeCanvasCode(e.target.checked)}
                          className="rounded accent-violet-500"
                        />
                        Quellcode der freien KI-Leinwand (HTML/CSS/JS) in den Prompt anhängen
                      </label>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-600 dark:text-[#94a3b8]">
                    Wenn der KI-Assistent ein Thema, einen eigenen Aufbau oder neue Bausteine erstellt, werden sie samt Erklärung automatisch hier in deinen KI-Prompt übernommen.
                  </p>
                )}
              </section>

              {/* Bereich: Beispiel-Fotos lokal als PNG erzeugen */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc]">
                      Beispiel-Fotos für die KI erzeugen (lokal als PNG)
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-[#94a3b8]">
                      Werden als zusätzliche Dateien exportiert – ohne vorhandene Bilder zu überschreiben.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGeneratePreviewPng}
                    disabled={isGeneratingPreview}
                    data-testid="generate-preview-png-btn"
                    className="sm-rgb-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {isGeneratingPreview ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    Beispiel-Foto der Vorschau erzeugen (PNG)
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateBriefPng}
                    disabled={isGeneratingBrief}
                    data-testid="generate-brief-png-btn"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200/90 dark:border-white/15 bg-white/80 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] hover:border-cyan-500/60 dark:hover:border-cyan-400/60 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isGeneratingBrief ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    Design-Steckbrief als Bild (PNG)
                  </button>
                </div>

                {/* Erzeugte Anhänge */}
                {(previewPngUrl || briefPngUrl) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {previewPngUrl && (
                      <div
                        className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/50 overflow-hidden flex flex-col"
                        data-testid="generated-preview-card"
                      >
                        <img
                          src={previewPngUrl}
                          alt="Erzeugtes Beispiel-Foto der aktuellen Design-Vorschau"
                          className="w-full h-36 object-cover bg-slate-100 dark:bg-slate-950 border-b border-slate-200/80 dark:border-white/10"
                        />
                        <div className="p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#0f172a] dark:text-[#f8fafc] truncate font-mono-ui">
                              {PREVIEW_FILENAME}
                            </div>
                            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-[#94a3b8] mt-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={includePreviewImage}
                                onChange={(e) => setIncludePreviewImage(e.target.checked)}
                                className="rounded accent-cyan-500"
                              />
                              Im Prompt erwähnen
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={() => downloadDataUrl(previewPngUrl, PREVIEW_FILENAME)}
                            className="sm-rgb-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer shrink-0"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            PNG
                          </button>
                        </div>
                      </div>
                    )}

                    {briefPngUrl && (
                      <div
                        className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/50 overflow-hidden flex flex-col"
                        data-testid="generated-brief-card"
                      >
                        <img
                          src={briefPngUrl}
                          alt="Erzeugter kompakter Design-Steckbrief als Bild"
                          className="w-full h-36 object-cover bg-slate-100 dark:bg-slate-950 border-b border-slate-200/80 dark:border-white/10"
                        />
                        <div className="p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#0f172a] dark:text-[#f8fafc] truncate font-mono-ui">
                              {BRIEF_FILENAME}
                            </div>
                            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-[#94a3b8] mt-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={includeBriefImage}
                                onChange={(e) => setIncludeBriefImage(e.target.checked)}
                                className="rounded accent-cyan-500"
                              />
                              Im Prompt erwähnen
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={() => downloadDataUrl(briefPngUrl, BRIEF_FILENAME)}
                            className="sm-rgb-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer shrink-0"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            PNG
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!previewPngUrl && (
                  <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 dark:text-[#94a3b8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePreviewImage}
                      onChange={(e) => setIncludePreviewImage(e.target.checked)}
                      className="rounded accent-cyan-500"
                    />
                    Hinweis auf beigefügtes Beispiel-Foto ({PREVIEW_FILENAME}) im Prompt aufnehmen
                  </label>
                )}
              </section>

              {/* Bereich: Bestehende Referenzbilder (geschützt) */}
              <section className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc]">
                      Eigene Referenzbilder ({referenceImages.length})
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-[#94a3b8]">
                      Lokal gespeichert &amp; geschützt – werden im Prompt zusätzlich als Referenz genannt.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleAddFiles}
                      className="hidden"
                      aria-label="Referenzbilder auswählen"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-xl border border-slate-200/90 dark:border-white/15 bg-white/80 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] hover:border-cyan-500/60 dark:hover:border-cyan-400/60 cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      Referenzbild hinzufügen
                    </button>
                  </div>
                </div>

                {referenceImages.length > 0 && (
                  <>
                    <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 dark:text-[#94a3b8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeRefImages}
                        onChange={(e) => setIncludeRefImages(e.target.checked)}
                        className="rounded accent-cyan-500"
                      />
                      Vorhandene Referenzbilder im Prompt auflisten
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {referenceImages.map((img) => (
                        <div
                          key={img.id}
                          className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/50 overflow-hidden flex flex-col"
                        >
                          <img
                            src={img.dataUrl}
                            alt={img.name}
                            className="w-full h-24 object-cover border-b border-slate-200/80 dark:border-white/10"
                          />
                          <div className="px-2 py-1.5 flex items-center justify-between gap-1">
                            <span className="text-[11px] font-medium text-[#0f172a] dark:text-[#f8fafc] truncate">
                              {img.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => onRemoveReferenceImage(img.id)}
                              aria-label={`Referenzbild ${img.name} entfernen`}
                              className="p-1 rounded-md text-slate-500 dark:text-[#94a3b8] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>

              {/* Fertiger KI-Design-Prompt */}
              <section className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc] block">
                      Fertiger, selbsterklärender KI-Design-Prompt (Deutsch)
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-[#94a3b8]">
                      Ohne Vorwissen verständlich – enthält zu jedem aktiven Baustein Beschreibung, Wirkung, Sticker-Motive und Farbregeln.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(aiPrompt, 'prompt')}
                    data-testid="copy-ai-prompt-inline-btn"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer shrink-0"
                  >
                    {copiedMode === 'prompt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMode === 'prompt' ? 'Prompt kopiert!' : 'Prompt kopieren'}
                  </button>
                </div>
                <pre
                  data-testid="ai-prompt-output"
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed font-mono-ui max-h-80 overflow-y-auto sm-scroll"
                >
                  {aiPrompt}
                </pre>
              </section>
            </>
          ) : (
            <>
              {/* Beschreibung */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                    Übersicht & aktive Bausteine
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(recipeText, 'text')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    {copiedMode === 'text' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMode === 'text' ? 'Kopiert!' : 'Text kopieren'}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed font-mono-ui overflow-x-auto">
                  {recipeText}
                </pre>
              </div>

              {/* CSS-Werte */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                    Wichtigste CSS-Werte
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(recipeCss, 'css')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    {copiedMode === 'css' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMode === 'css' ? 'Kopiert!' : 'CSS kopieren'}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-slate-900 dark:bg-slate-950 border border-transparent dark:border-white/10 text-slate-100 text-xs whitespace-pre-wrap leading-relaxed font-mono-ui overflow-x-auto">
                  {recipeCss}
                </pre>
              </div>
            </>
          )}
        </div>

        {/* Fußzeile */}
        <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/45 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-[#94a3b8] hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-xl cursor-pointer"
          >
            Schließen
          </button>
          {activeTab === 'prompt' ? (
            <button
              type="button"
              onClick={() => copyToClipboard(aiPrompt, 'prompt')}
              className="sm-rgb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
            >
              {copiedMode === 'prompt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMode === 'prompt' ? 'KI-Prompt kopiert!' : 'KI-Prompt kopieren'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => copyToClipboard(combined, 'all')}
              className="sm-rgb-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
            >
              {copiedMode === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMode === 'all' ? 'Alles kopiert!' : 'Komplettes Rezept kopieren'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
