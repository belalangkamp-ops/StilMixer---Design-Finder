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
  Trash2,
  X,
} from 'lucide-react';
import {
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
}) => {
  const [activeTab, setActiveTab] = useState<'prompt' | 'classic'>('prompt');
  const [copiedMode, setCopiedMode] = useState<'none' | 'prompt' | 'text' | 'css' | 'all'>('none');

  const [includePreviewImage, setIncludePreviewImage] = useState(true);
  const [includeBriefImage, setIncludeBriefImage] = useState(false);
  const [includeRefImages, setIncludeRefImages] = useState(true);

  const [previewPngUrl, setPreviewPngUrl] = useState<string | null>(null);
  const [briefPngUrl, setBriefPngUrl] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState(false);
  const [exportError, setExportError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Zurücksetzen von Statusmeldungen beim Öffnen; bestehende Referenzbilder bleiben IMMER erhalten.
  useEffect(() => {
    if (open) {
      setExportError('');
      setStatusNotice('');
    }
  }, [open]);

  if (!open) return null;

  const aiPrompt = buildAiDesignPrompt({
    activeIds,
    colorFocus,
    appearance,
    mode,
    templateId,
    includePreviewImage,
    includeBriefImage,
    referenceImages: includeRefImages ? referenceImages : [],
  });

  const recipeText = buildRecipeText(activeIds, colorFocus, undefined, appearance);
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
        mode,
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
        mode,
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
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="KI-Design-Prompt und Beispielbild-Export"
    >
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Kopfzeile */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E5E7EB] dark:border-[#1F2937]">
          <div className="min-w-0">
            <h2 className="font-display-ui font-bold text-lg text-[#111827] dark:text-[#F1F5F9]">
              KI-Design-Prompt & Beispielbild
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-0.5">
              Erzeugt einen selbsterklärenden Prompt inkl. aller Baustein-Beschreibungen für jede andere KI – plus PNG-Beispielbild lokal im Browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Export schließen"
            className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab-Umschalter */}
        <div
          className="px-5 pt-3 pb-0 flex items-center gap-2 border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#FAFAFB] dark:bg-[#0F172A]"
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
                ? 'border-[#111827] dark:border-[#F1F5F9] text-[#111827] dark:text-[#F1F5F9]'
                : 'border-transparent text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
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
                ? 'border-[#111827] dark:border-[#F1F5F9] text-[#111827] dark:text-[#F1F5F9]'
                : 'border-transparent text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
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
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-900 dark:text-emerald-200">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong>Geschützt:</strong> Das Erzeugen des Prompts oder Beispielbilds verändert oder löscht niemals deine bisher ausgewählten Bilder, Referenz-Assets oder Design-Einstellungen.
                </p>
              </div>

              {exportError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {exportError}
                </div>
              )}

              {statusNotice && (
                <div
                  className="p-2.5 rounded-xl bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 border border-[#BFDBFE] dark:border-[#3B82F6]/40 text-xs font-medium text-[#1E40AF] dark:text-[#BFDBFE]"
                  role="status"
                >
                  {statusNotice}
                </div>
              )}

              {/* Bereich: Beispiel-Fotos lokal als PNG erzeugen */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#111827] dark:text-[#F1F5F9]">
                      Beispiel-Fotos für die KI erzeugen (lokal als PNG)
                    </h3>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:bg-[#1F2937] dark:hover:bg-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F3F4F6] dark:hover:bg-[#334155] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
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
                        className="rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FAFAFB] dark:bg-[#0F172A] overflow-hidden flex flex-col"
                        data-testid="generated-preview-card"
                      >
                        <img
                          src={previewPngUrl}
                          alt="Erzeugtes Beispiel-Foto der aktuellen Design-Vorschau"
                          className="w-full h-36 object-cover bg-[#F1F5F9] dark:bg-[#0B1120] border-b border-[#E5E7EB] dark:border-[#1F2937]"
                        />
                        <div className="p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#111827] dark:text-[#F1F5F9] truncate font-mono-ui">
                              {PREVIEW_FILENAME}
                            </div>
                            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#4B5563] dark:text-[#94A3B8] mt-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={includePreviewImage}
                                onChange={(e) => setIncludePreviewImage(e.target.checked)}
                                className="rounded accent-[#111827] dark:accent-[#38BDF8]"
                              />
                              Im Prompt erwähnen
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={() => downloadDataUrl(previewPngUrl, PREVIEW_FILENAME)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:bg-[#1F2937] dark:hover:bg-white cursor-pointer shrink-0"
                          >
                            <Download className="w-3 h-3" aria-hidden="true" />
                            PNG
                          </button>
                        </div>
                      </div>
                    )}

                    {briefPngUrl && (
                      <div
                        className="rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FAFAFB] dark:bg-[#0F172A] overflow-hidden flex flex-col"
                        data-testid="generated-brief-card"
                      >
                        <img
                          src={briefPngUrl}
                          alt="Erzeugter kompakter Design-Steckbrief als Bild"
                          className="w-full h-36 object-cover bg-[#F1F5F9] dark:bg-[#0B1120] border-b border-[#E5E7EB] dark:border-[#1F2937]"
                        />
                        <div className="p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#111827] dark:text-[#F1F5F9] truncate font-mono-ui">
                              {BRIEF_FILENAME}
                            </div>
                            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#4B5563] dark:text-[#94A3B8] mt-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={includeBriefImage}
                                onChange={(e) => setIncludeBriefImage(e.target.checked)}
                                className="rounded accent-[#111827] dark:accent-[#38BDF8]"
                              />
                              Im Prompt erwähnen
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={() => downloadDataUrl(briefPngUrl, BRIEF_FILENAME)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:bg-[#1F2937] dark:hover:bg-white cursor-pointer shrink-0"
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
                  <label className="inline-flex items-center gap-2 text-[11px] text-[#4B5563] dark:text-[#94A3B8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePreviewImage}
                      onChange={(e) => setIncludePreviewImage(e.target.checked)}
                      className="rounded accent-[#111827] dark:accent-[#38BDF8]"
                    />
                    Hinweis auf beigefügtes Beispiel-Foto ({PREVIEW_FILENAME}) im Prompt aufnehmen
                  </label>
                )}
              </section>

              {/* Bereich: Bestehende Referenzbilder (geschützt) */}
              <section className="space-y-2.5 pt-2 border-t border-[#E5E7EB] dark:border-[#1F2937]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#111827] dark:text-[#F1F5F9]">
                      Eigene Referenzbilder ({referenceImages.length})
                    </h3>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg border border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#111827] dark:text-[#F1F5F9] hover:bg-[#F3F4F6] dark:hover:bg-[#334155] cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      Referenzbild hinzufügen
                    </button>
                  </div>
                </div>

                {referenceImages.length > 0 && (
                  <>
                    <label className="inline-flex items-center gap-2 text-[11px] text-[#4B5563] dark:text-[#94A3B8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeRefImages}
                        onChange={(e) => setIncludeRefImages(e.target.checked)}
                        className="rounded accent-[#111827] dark:accent-[#38BDF8]"
                      />
                      Vorhandene Referenzbilder im Prompt auflisten
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {referenceImages.map((img) => (
                        <div
                          key={img.id}
                          className="rounded-xl border border-[#E5E7EB] dark:border-[#1F2937] bg-[#FAFAFB] dark:bg-[#0F172A] overflow-hidden flex flex-col"
                        >
                          <img
                            src={img.dataUrl}
                            alt={img.name}
                            className="w-full h-24 object-cover border-b border-[#E5E7EB] dark:border-[#1F2937]"
                          />
                          <div className="px-2 py-1.5 flex items-center justify-between gap-1">
                            <span className="text-[11px] font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                              {img.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => onRemoveReferenceImage(img.id)}
                              aria-label={`Referenzbild ${img.name} entfernen`}
                              className="p-1 rounded-md text-[#6B7280] dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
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
              <section className="space-y-2 pt-2 border-t border-[#E5E7EB] dark:border-[#1F2937]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#111827] dark:text-[#F1F5F9] block">
                      Fertiger, selbsterklärender KI-Design-Prompt (Deutsch)
                    </span>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
                      Ohne Vorwissen verständlich – enthält zu jedem aktiven Baustein Beschreibung, Wirkung, Sticker-Motive und Farbregeln.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(aiPrompt, 'prompt')}
                    data-testid="copy-ai-prompt-inline-btn"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer shrink-0"
                  >
                    {copiedMode === 'prompt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMode === 'prompt' ? 'Prompt kopiert!' : 'Prompt kopieren'}
                  </button>
                </div>
                <pre
                  data-testid="ai-prompt-output"
                  className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1F2937] text-xs text-[#1E293B] dark:text-[#E2E8F0] whitespace-pre-wrap leading-relaxed font-mono-ui max-h-80 overflow-y-auto sm-scroll"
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
                  <span className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                    Übersicht & aktive Bausteine
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(recipeText, 'text')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    {copiedMode === 'text' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMode === 'text' ? 'Kopiert!' : 'Text kopieren'}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1F2937] text-xs text-[#1E293B] dark:text-[#E2E8F0] whitespace-pre-wrap leading-relaxed font-mono-ui overflow-x-auto">
                  {recipeText}
                </pre>
              </div>

              {/* CSS-Werte */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9]">
                    Wichtigste CSS-Werte
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(recipeCss, 'css')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    {copiedMode === 'css' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedMode === 'css' ? 'Kopiert!' : 'CSS kopieren'}
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-[#0F172A] dark:bg-[#020617] border border-transparent dark:border-[#1E293B] text-[#E2E8F0] text-xs whitespace-pre-wrap leading-relaxed font-mono-ui overflow-x-auto">
                  {recipeCss}
                </pre>
              </div>
            </>
          )}
        </div>

        {/* Fußzeile */}
        <div className="px-5 py-3.5 border-t border-[#E5E7EB] dark:border-[#1F2937] bg-[#FAFAFB] dark:bg-[#0F172A] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-[#374151] dark:text-[#CBD5E1] hover:bg-[#E5E7EB] dark:hover:bg-[#1E293B] rounded-lg cursor-pointer"
          >
            Schließen
          </button>
          {activeTab === 'prompt' ? (
            <button
              type="button"
              onClick={() => copyToClipboard(aiPrompt, 'prompt')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:bg-[#1F2937] dark:hover:bg-white cursor-pointer"
            >
              {copiedMode === 'prompt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMode === 'prompt' ? 'KI-Prompt kopiert!' : 'KI-Prompt kopieren'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => copyToClipboard(combined, 'all')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:bg-[#1F2937] dark:hover:bg-white cursor-pointer"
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
