import React, { useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AiCreationsState,
  AiImageFrame,
  AiImagePlacement,
  AiWebImage,
} from '../types/style';
import { isSafeHttpsImageUrl, searchWebImages } from '../utils/aiCreations';

interface AiBlocksTabPanelProps {
  creations: AiCreationsState;
  onToggleThemeEnabled: () => void;
  onRemoveTheme: () => void;
  onToggleCustomBlock: (blockId: string) => void;
  onDeleteCustomBlock: (blockId: string) => void;
  onUpdateWebImage: (imageId: string, patch: Partial<AiWebImage>) => void;
  onDeleteWebImage: (imageId: string) => void;
  onAddWebImage: (image: AiWebImage) => void;
  onClearAll: () => void;
  onOpenAssistant: () => void;
}

const FRAME_LABELS: { id: AiImageFrame; label: string }[] = [
  { id: 'none', label: 'Ohne' },
  { id: 'thin', label: 'Fein' },
  { id: 'thick', label: 'Stark' },
  { id: 'pixel', label: 'Pixel / Minecraft' },
  { id: 'wooden', label: 'Holzrahmen' },
  { id: 'neon', label: 'Neon' },
  { id: 'glass', label: 'Glas' },
  { id: 'double', label: 'Doppelt' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'dashed', label: 'Gestrichelt' },
];

const PLACEMENT_LABELS: { id: AiImagePlacement; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'banner', label: 'Banner' },
  { id: 'background', label: 'Hintergrund' },
  { id: 'floating', label: 'Schwebend' },
  { id: 'card', label: 'Karte' },
];

/**
 * Tab „KI-Bausteine“ in der Seitenleiste:
 * - Zeigt den eigenen KI-Look (z. B. Minecraft Oberwelt) mit Ein/Aus-Schalter
 * - Zeigt alle von der KI erfundenen Ersatz-Bausteine (einzeln schalt- & löschbar)
 * - Bietet Live-Einstellungen für eingefügte Web-Bilder (Rahmen, Durchsichtigkeit,
 *   Weichzeichner, Radius, Pixel-Look, Position) sowie eine eigene Bildsuche
 */
export const AiBlocksTabPanel: React.FC<AiBlocksTabPanelProps> = ({
  creations,
  onToggleThemeEnabled,
  onRemoveTheme,
  onToggleCustomBlock,
  onDeleteCustomBlock,
  onUpdateWebImage,
  onDeleteWebImage,
  onAddWebImage,
  onClearAll,
  onOpenAssistant,
}) => {
  const [imgQuery, setImgQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const hasAny =
    Boolean(creations.customTheme) ||
    creations.customBlocks.length > 0 ||
    creations.webImages.length > 0 ||
    creations.customLayouts.length > 0;

  const handleQuickImageAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = imgQuery.trim();
    if (!q || searching) return;
    setSearching(true);
    setSearchError('');
    try {
      const hits = await searchWebImages(q, 1);
      const hit = hits[0];
      if (!hit || !isSafeHttpsImageUrl(hit.url)) {
        setSearchError('Kein passendes Bild gefunden.');
        return;
      }
      onAddWebImage({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        url: hit.url,
        alt: hit.title || q,
        query: q,
        credit: hit.credit,
        placement: 'banner',
        frame: creations.customTheme?.windowChrome === 'minecraft' ? 'pixel' : 'glass',
        borderColor: creations.customTheme?.accent ?? '#06b6d4',
        borderRadius: creations.customTheme?.windowChrome === 'minecraft' ? 0 : 12,
        opacity: 1,
        blur: 0,
        grayscale: 0,
        saturate: 100,
        contrast: 100,
        brightness: 100,
        objectFit: 'cover',
        pixelated: creations.customTheme?.pixelated ?? false,
        shadow: creations.customTheme?.windowChrome === 'minecraft' ? 'hard-pixel' : 'soft',
        rotation: 0,
        widthPercent: 100,
      });
      setImgQuery('');
    } catch {
      setSearchError('Bildsuche fehlgeschlagen.');
    } finally {
      setSearching(false);
    }
  };

  const handleReplaceImage = async (img: AiWebImage) => {
    setSearching(true);
    try {
      const hits = await searchWebImages(img.query, 5);
      const altHit = hits.find((h) => h.url !== img.url) ?? hits[0];
      if (altHit && isSafeHttpsImageUrl(altHit.url)) {
        onUpdateWebImage(img.id, { url: altHit.url, alt: altHit.title || img.alt });
      }
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-4" data-testid="ai-blocks-tab-panel">
      {!hasAny && (
        <div className="p-4 rounded-xl border border-dashed border-cyan-500/40 bg-cyan-500/5 text-center space-y-2.5">
          <Sparkles className="w-6 h-6 text-cyan-500 mx-auto" aria-hidden="true" />
          <p className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc]">
            Noch keine eigenen KI-Bausteine
          </p>
          <p className="text-[11px] text-slate-600 dark:text-[#94a3b8] leading-relaxed">
            Wünsch dir im KI-Assistenten z.&nbsp;B. eine <strong>Minecraft-Seite</strong>, ein <strong>Retro-OS</strong> oder Bilder aus dem Netz – sie landen automatisch hier.
          </p>
          <button
            type="button"
            onClick={onOpenAssistant}
            className="sm-rgb-btn-primary px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            KI-Assistent öffnen
          </button>
        </div>
      )}

      {/* Aktiver eigener KI-Look */}
      {creations.customTheme && (
        <div className="p-3 rounded-xl border border-violet-500/35 bg-violet-500/10 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                Eigener KI-Look
              </div>
              <div className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc] truncate">
                {creations.customTheme.name}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-[#94a3b8] leading-snug mt-0.5">
                {creations.customTheme.summary}
              </div>
            </div>
            <button
              type="button"
              onClick={onRemoveTheme}
              aria-label="Eigenen KI-Look entfernen"
              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1" aria-hidden="true">
              {[creations.customTheme.bg, creations.customTheme.surface, creations.customTheme.accent, creations.customTheme.accent2].map(
                (col, i) => (
                  <span
                    key={`${col}-${i}`}
                    className="w-4 h-4 rounded-sm border border-white/25"
                    style={{ backgroundColor: col }}
                  />
                ),
              )}
            </div>
            <button
              type="button"
              onClick={onToggleThemeEnabled}
              aria-pressed={creations.themeEnabled}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                creations.themeEnabled
                  ? 'sm-rgb-btn-primary'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {creations.themeEnabled ? 'Aktiv' : 'Ausgeschaltet'}
            </button>
          </div>
        </div>
      )}

      {/* KI-Ersatz-Bausteine */}
      {creations.customBlocks.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc]">
              KI-Bausteine ({creations.customBlocks.length})
            </h3>
          </div>
          {creations.customBlocks.map((block) => (
            <div
              key={block.id}
              className={`p-2 rounded-xl border flex items-start gap-2 transition-all ${
                block.enabled
                  ? 'sm-cockpit-card-active'
                  : 'border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-slate-900/50 opacity-75'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleCustomBlock(block.id)}
                aria-pressed={block.enabled}
                className="flex-1 min-w-0 text-left flex items-start gap-2 cursor-pointer"
              >
                <span
                  className="w-6 h-6 rounded-md shrink-0 flex items-center justify-center border border-white/25 mt-0.5"
                  style={{ backgroundColor: block.enabled ? block.accentColor : 'transparent' }}
                  aria-hidden="true"
                >
                  {block.enabled && <Check className="w-3.5 h-3.5 text-white" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] leading-tight">
                    {block.name}
                  </span>
                  <span className="block text-[10.5px] text-slate-600 dark:text-[#94a3b8] leading-snug mt-0.5">
                    {block.description}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteCustomBlock(block.id)}
                aria-label={`${block.name} löschen`}
                className="p-1 rounded-md text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Bilder aus dem Netz hinzufügen & feineinstellen */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc] flex items-center gap-1.5 px-0.5">
          <ImageIcon className="w-3.5 h-3.5 text-cyan-500" aria-hidden="true" />
          Web-Bilder ({creations.webImages.length})
        </h3>

        <form onSubmit={handleQuickImageAdd} className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={imgQuery}
              onChange={(e) => setImgQuery(e.target.value)}
              placeholder="Bild suchen (z. B. forest, neon city)…"
              className="w-full h-8 pl-7 pr-2 text-[11px] rounded-lg border border-slate-200/90 dark:border-white/15 bg-white/85 dark:bg-slate-950/70 text-[#0f172a] dark:text-[#f8fafc] outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !imgQuery.trim()}
            className="h-8 px-2.5 text-[11px] font-semibold rounded-lg sm-rgb-btn-primary shrink-0 cursor-pointer disabled:opacity-45"
          >
            {searching ? '…' : '+ Bild'}
          </button>
        </form>
        {searchError && <p className="text-[10.5px] text-rose-500">{searchError}</p>}

        {creations.webImages.map((img) => (
          <div
            key={img.id}
            className="p-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 space-y-2"
          >
            <div className="flex items-center gap-2">
              <img
                src={img.url}
                alt={img.alt}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-md object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold text-[#0f172a] dark:text-[#f8fafc] truncate">
                  {img.alt}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-[#94a3b8] truncate">
                  {img.query}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleReplaceImage(img)}
                disabled={searching}
                title="Anderes Bild zu diesem Begriff laden"
                aria-label="Bild austauschen"
                className="p-1.5 rounded-lg text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/15 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteWebImage(img.id)}
                aria-label="Bild löschen"
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              <label className="space-y-0.5">
                <span className="text-slate-500 dark:text-[#94a3b8]">Position</span>
                <select
                  value={img.placement}
                  onChange={(e) => onUpdateWebImage(img.id, { placement: e.target.value as AiImagePlacement })}
                  className="w-full h-7 px-1.5 rounded-md border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-950 text-[#0f172a] dark:text-[#f8fafc]"
                >
                  {PLACEMENT_LABELS.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-slate-500 dark:text-[#94a3b8]">Rahmen</span>
                <select
                  value={img.frame}
                  onChange={(e) => onUpdateWebImage(img.id, { frame: e.target.value as AiImageFrame })}
                  className="w-full h-7 px-1.5 rounded-md border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-950 text-[#0f172a] dark:text-[#f8fafc]"
                >
                  {FRAME_LABELS.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <label className="space-y-0.5">
                <span className="flex justify-between text-slate-600 dark:text-[#94a3b8]">
                  <span>Deckkraft</span>
                  <span>{Math.round(img.opacity * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={img.opacity}
                  onChange={(e) => onUpdateWebImage(img.id, { opacity: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </label>
              <label className="space-y-0.5">
                <span className="flex justify-between text-slate-600 dark:text-[#94a3b8]">
                  <span>Weichzeichner</span>
                  <span>{img.blur}px</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={img.blur}
                  onChange={(e) => onUpdateWebImage(img.id, { blur: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </label>
              <label className="space-y-0.5">
                <span className="flex justify-between text-slate-600 dark:text-[#94a3b8]">
                  <span>Ecken-Radius</span>
                  <span>{img.borderRadius}px</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={36}
                  step={2}
                  value={img.borderRadius}
                  onChange={(e) => onUpdateWebImage(img.id, { borderRadius: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </label>
              <label className="space-y-0.5">
                <span className="flex justify-between text-slate-600 dark:text-[#94a3b8]">
                  <span>Drehung</span>
                  <span>{img.rotation}°</span>
                </span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={img.rotation}
                  onChange={(e) => onUpdateWebImage(img.id, { rotation: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </label>
            </div>

            <label className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={img.pixelated}
                onChange={(e) => onUpdateWebImage(img.id, { pixelated: e.target.checked })}
                className="accent-cyan-500"
              />
              Pixel-Look (scharfe Pixelkanten)
            </label>
          </div>
        ))}
      </div>

      {hasAny && (
        <button
          type="button"
          onClick={onClearAll}
          className="w-full py-2 text-[11px] font-semibold rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          Alle KI-Kreationen zurücksetzen
        </button>
      )}
    </div>
  );
};
