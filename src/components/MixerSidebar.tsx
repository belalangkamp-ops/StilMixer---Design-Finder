import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Search, Sparkles, X } from 'lucide-react';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { MOOD_OPTIONS, STYLE_CATEGORIES } from '../data/categories';
import { MEDIUM_MODE_IDS, MEDIUM_MODE_ID_SET } from '../data/mediumMode';
import { SIMPLE_MODE_GROUPS, SIMPLE_MODE_IDS } from '../data/simpleMode';
import {
  AiCreationsState,
  AiFreeCanvas,
  AiFreedomSettings,
  AiWebImage,
  AppearanceMode,
  ColorFocusState,
  ExperienceMode,
  MoodTag,
  StyleBlock,
  StyleCategoryId,
} from '../types/style';
import { filterBlocks } from '../utils/styleEngine';
import { AiBlocksTabPanel } from './AiBlocksTabPanel';
import { ColorFocusPanel } from './ColorFocusPanel';

interface MixerSidebarProps {
  mode: ExperienceMode;
  activeIds: string[];
  onToggleBlock: (id: string) => void;
  colorFocus: ColorFocusState;
  onChangeColorFocus: (next: ColorFocusState) => void;
  aiCreations: AiCreationsState;
  aiFreedomSettings: AiFreedomSettings;
  previewAppearance: AppearanceMode;
  useFreeCanvas: boolean;
  onSelectFreeCanvas: (canvasId: string) => void;
  onUpdateFreeCanvas: (canvasId: string, patch: Partial<AiFreeCanvas>) => void;
  onDeleteFreeCanvas: (canvasId: string) => void;
  onOpenFreedomSettings: () => void;
  onToggleAiTheme: () => void;
  onRemoveAiTheme: () => void;
  onToggleAiBlock: (blockId: string) => void;
  onDeleteAiBlock: (blockId: string) => void;
  onUpdateAiImage: (imageId: string, patch: Partial<AiWebImage>) => void;
  onDeleteAiImage: (imageId: string) => void;
  onAddAiImage: (image: AiWebImage) => void;
  onClearAiCreations: () => void;
  onOpenAssistant: () => void;
}

/**
 * Komfortable Auswahl-Oberfläche mit drei Erfahrungsstufen:
 * - „Einfach": 25 leicht verständliche Grund-Bausteine + optionale Grundfarbe
 * - „Mittel": 100 kuratierte Favoriten quer durch alle 6 Kategorien inkl. Suche & Filter
 * - „Erweitert": Alle Bausteine, Suche, Stimmungsfilter, Tabs & Akkordeons
 */
export const MixerSidebar: React.FC<MixerSidebarProps> = ({
  mode,
  activeIds,
  onToggleBlock,
  colorFocus,
  onChangeColorFocus,
  aiCreations,
  aiFreedomSettings,
  previewAppearance,
  useFreeCanvas,
  onSelectFreeCanvas,
  onUpdateFreeCanvas,
  onDeleteFreeCanvas,
  onOpenFreedomSettings,
  onToggleAiTheme,
  onRemoveAiTheme,
  onToggleAiBlock,
  onDeleteAiBlock,
  onUpdateAiImage,
  onDeleteAiImage,
  onAddAiImage,
  onClearAiCreations,
  onOpenAssistant,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<StyleCategoryId | 'ai'>('backgrounds');
  const [simpleTab, setSimpleTab] = useState<'standard' | 'active' | 'ai'>('standard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodTag | null>(null);
  const [onlyActive, setOnlyActive] = useState(false);

  const hasAnyAiFeature =
    aiFreedomSettings.allowFullCanvas ||
    aiFreedomSettings.allowCustomLook ||
    aiFreedomSettings.allowWebImages ||
    aiFreedomSettings.allowCustomBlocks;

  const aiFreeCanvasCount = aiFreedomSettings.allowFullCanvas ? aiCreations.freeCanvases?.length ?? 0 : 0;
  const aiActiveCount =
    aiFreeCanvasCount +
    (aiFreedomSettings.allowCustomLook && aiCreations.themeEnabled && aiCreations.customTheme ? 1 : 0) +
    (aiFreedomSettings.allowCustomBlocks ? aiCreations.customBlocks.filter((b) => b.enabled).length : 0) +
    (aiFreedomSettings.allowWebImages ? aiCreations.webImages.length : 0);
  const aiTotalCount =
    aiFreeCanvasCount +
    (aiFreedomSettings.allowCustomLook && aiCreations.customTheme ? 1 : 0) +
    (aiFreedomSettings.allowCustomBlocks ? aiCreations.customBlocks.length : 0) +
    (aiFreedomSettings.allowWebImages ? aiCreations.webImages.length : 0);

  const effectiveSelectedCategory: StyleCategoryId | 'ai' =
    selectedCategory === 'ai' && !hasAnyAiFeature ? 'backgrounds' : selectedCategory;
  const effectiveSimpleTab: 'standard' | 'active' | 'ai' =
    simpleTab === 'ai' && !hasAnyAiFeature ? 'standard' : simpleTab;
  const [openSubgroups, setOpenSubgroups] = useState<Record<string, boolean>>({
    'sport-stickers': true,
    'hobby-stickers': true,
    patterns: false,
    'light-fx': true,
    'interactive-fx': true,
    'glass-surfaces': true,
    'modern-clean': true,
    'retro-pop': true,
    'warm-nature': false,
    polarity: true,
    'color-worlds': true,
    corners: true,
    borders: true,
    depth: true,
    fonts: true,
    'layout-density': true,
    motion: true,
  });

  const activeSet = new Set(activeIds);
  const isMedium = mode === 'medium';
  const availableBlocks = isMedium
    ? STYLE_BLOCKS.filter((b) => MEDIUM_MODE_ID_SET.has(b.id) || activeSet.has(b.id))
    : STYLE_BLOCKS;
  const isCrossCategoryMode = Boolean(searchQuery.trim() || selectedMood || onlyActive);

  const filtered = filterBlocks(availableBlocks, {
    categoryId: effectiveSelectedCategory === 'ai' ? 'backgrounds' : effectiveSelectedCategory,
    search: searchQuery,
    mood: selectedMood,
    onlyActive,
    activeIds,
  });

  // Bei „Nur aktive" in Mittel auch aktive Bausteine aus Erweitert anzeigen, damit nichts verschwindet
  const filteredWithHiddenActive =
    isMedium && onlyActive
      ? filterBlocks(STYLE_BLOCKS, {
          categoryId: effectiveSelectedCategory === 'ai' ? 'backgrounds' : effectiveSelectedCategory,
          search: searchQuery,
          mood: selectedMood,
          onlyActive: true,
          activeIds,
        })
      : filtered;

  const extraFromAdvancedCount = isMedium
    ? activeIds.filter((id) => !MEDIUM_MODE_ID_SET.has(id)).length
    : 0;

  const toggleSubgroup = (subId: string) => {
    setOpenSubgroups((prev) => ({ ...prev, [subId]: !prev[subId] }));
  };

  const renderBlockCard = (block: StyleBlock) => {
    const isActive = activeSet.has(block.id);
    const swatch = block.swatchStyle;

    return (
      <button
        key={block.id}
        type="button"
        onClick={() => onToggleBlock(block.id)}
        aria-pressed={isActive}
        className={`w-full text-left flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer ${
          isActive
            ? 'sm-cockpit-card-active'
            : 'border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-slate-900/60 hover:border-cyan-500/50 dark:hover:border-cyan-400/50 hover:bg-white dark:hover:bg-slate-800/80 hover:shadow-[0_0_12px_rgba(6,182,212,0.12)]'
        }`}
      >
        {/* Mini-Vorschau-Kachel */}
        <div
          className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-[11px] font-bold shadow-xs overflow-hidden"
          style={{
            background: swatch?.background ?? '#e5e7eb',
            border: swatch?.border ?? '1px solid rgba(15,23,42,0.1)',
            color: swatch?.color ?? '#111827',
            fontFamily: swatch?.fontFamily,
          }}
          aria-hidden="true"
        >
          {swatch?.label ?? ''}
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] leading-tight truncate">
            {block.name}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-[#94a3b8] leading-tight mt-0.5 line-clamp-1">
            {block.description}
          </div>
        </div>

        <div
          className={`w-5 h-5 rounded-md shrink-0 flex items-center justify-center border transition-colors ${
            isActive
              ? 'sm-rgb-btn-primary border-transparent text-white'
              : 'border-slate-300 dark:border-white/20 bg-white/80 dark:bg-slate-950/60 text-transparent'
          }`}
          aria-hidden="true"
        >
          <Check className="w-3.5 h-3.5" />
        </div>
      </button>
    );
  };

  const activeCategoryObj = STYLE_CATEGORIES.find((c) => c.id === effectiveSelectedCategory);

  if (mode === 'simple') {
    const simpleIdSet = new Set(SIMPLE_MODE_IDS);
    const extraAdvancedCount = activeIds.filter((id) => !simpleIdSet.has(id)).length;
    const activeBlocks = activeIds
      .map((id) => STYLE_BLOCKS_BY_ID[id])
      .filter((b): b is StyleBlock => Boolean(b));

    return (
      <aside className="flex flex-col h-full bg-transparent min-h-0 transition-colors" data-testid="sidebar-simple">
        {/* Optionale Grundfarbe */}
        <ColorFocusPanel colorFocus={colorFocus} onChange={onChangeColorFocus} />

        {/* Einzige Umschaltleiste im Einfach-Modus: Standard | Aktiv (X) [| KI] */}
        <div className="px-3.5 pt-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSimpleTab('standard')}
            aria-pressed={effectiveSimpleTab === 'standard'}
            className={`flex-1 py-1.5 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              effectiveSimpleTab === 'standard'
                ? 'sm-rgb-btn-primary'
                : 'bg-white/75 dark:bg-slate-800/70 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-[#94a3b8]'
            }`}
          >
            Standard
          </button>
          <button
            type="button"
            onClick={() => setSimpleTab('active')}
            aria-pressed={effectiveSimpleTab === 'active'}
            data-testid="sidebar-simple-active-tab"
            className={`flex-1 py-1.5 text-[11px] font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              effectiveSimpleTab === 'active'
                ? 'sm-rgb-btn-primary'
                : 'bg-white/75 dark:bg-slate-800/70 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-[#94a3b8]'
            }`}
          >
            Aktiv ({activeBlocks.length})
          </button>
          {hasAnyAiFeature && (
            <button
              type="button"
              onClick={() => setSimpleTab('ai')}
              aria-pressed={effectiveSimpleTab === 'ai'}
              data-testid="sidebar-ai-tab-btn"
              className={`flex-1 py-1.5 text-[11px] font-semibold rounded-lg inline-flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                effectiveSimpleTab === 'ai'
                  ? 'sm-rgb-btn-primary'
                  : 'bg-white/75 dark:bg-slate-800/70 border border-violet-500/30 text-violet-700 dark:text-violet-300'
              }`}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              KI{aiTotalCount > 0 ? ` (${aiTotalCount})` : ''}
            </button>
          )}
        </div>

        {/* Hinweis, falls Bausteine aus „Erweitert" aktiv geblieben sind */}
        {effectiveSimpleTab === 'standard' && extraAdvancedCount > 0 && (
          <div className="mx-3 mt-2.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-[11px] text-cyan-800 dark:text-cyan-200 flex items-center justify-between gap-2">
            <span>
              + {extraAdvancedCount}{' '}
              {extraAdvancedCount === 1
                ? 'Profi-Baustein aktiv'
                : 'Profi-Bausteine aktiv'}
            </span>
            <button
              type="button"
              onClick={() => setSimpleTab('active')}
              className="font-semibold underline whitespace-nowrap cursor-pointer"
            >
              Ansehen
            </button>
          </div>
        )}

        {/* Übersichtliche Grund-Bausteine, Aktive oder KI-Bausteine */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-5 sm-scroll min-h-0">
          {effectiveSimpleTab === 'ai' ? (
            <AiBlocksTabPanel
              creations={aiCreations}
              freedomSettings={aiFreedomSettings}
              previewAppearance={previewAppearance}
              activeCanvasId={aiCreations.activeCanvasId}
              useFreeCanvas={useFreeCanvas}
              onSelectFreeCanvas={onSelectFreeCanvas}
              onUpdateFreeCanvas={onUpdateFreeCanvas}
              onDeleteFreeCanvas={onDeleteFreeCanvas}
              onOpenFreedomSettings={onOpenFreedomSettings}
              onToggleThemeEnabled={onToggleAiTheme}
              onRemoveTheme={onRemoveAiTheme}
              onToggleCustomBlock={onToggleAiBlock}
              onDeleteCustomBlock={onDeleteAiBlock}
              onUpdateWebImage={onUpdateAiImage}
              onDeleteWebImage={onDeleteAiImage}
              onAddWebImage={onAddAiImage}
              onClearAll={onClearAiCreations}
              onOpenAssistant={onOpenAssistant}
            />
          ) : effectiveSimpleTab === 'active' ? (
            activeBlocks.length === 0 ? (
              <div className="text-center py-10 px-4">
                <p className="text-sm font-medium text-[#0f172a] dark:text-[#f8fafc]">
                  Noch keine Bausteine aktiv.
                </p>
                <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-1">
                  Wähle unter „Standard“ Bausteine aus oder klicke oben auf „Zufall“.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">{activeBlocks.map(renderBlockCard)}</div>
            )
          ) : SIMPLE_MODE_GROUPS.map((group) => (
            <div key={group.id}>
              <h3 className="text-xs font-bold text-[#0f172a] dark:text-[#f8fafc] mb-2 px-0.5">{group.title}</h3>
              <div className="grid grid-cols-2 gap-2">
                {group.items.map((item) => {
                  const block = STYLE_BLOCKS_BY_ID[item.blockId];
                  if (!block) return null;
                  const isActive = activeSet.has(block.id);
                  const swatch = block.swatchStyle;

                  return (
                    <button
                      key={item.blockId}
                      type="button"
                      onClick={() => onToggleBlock(block.id)}
                      aria-pressed={isActive}
                      className={`text-left flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? 'sm-cockpit-card-active'
                          : 'border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-slate-900/60 hover:border-cyan-500/50 dark:hover:border-cyan-400/50 hover:bg-white dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-bold overflow-hidden"
                        style={{
                          background: swatch?.background ?? '#e5e7eb',
                          border: swatch?.border ?? '1px solid rgba(15,23,42,0.1)',
                          color: swatch?.color ?? '#111827',
                          fontFamily: swatch?.fontFamily,
                        }}
                        aria-hidden="true"
                      >
                        {isActive ? (
                          <span className="w-5 h-5 rounded-full bg-white/95 text-[#0f172a] flex items-center justify-center shadow-xs">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          swatch?.label ?? ''
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] leading-tight truncate">
                          {item.label}
                        </div>
                        <div className="text-[10px] text-slate-600 dark:text-[#94a3b8] leading-tight mt-0.5 truncate">
                          {item.hint}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Ruhige Info-Fußzeile (Modus-Wechsel nur oben im Header) */}
        <div className="px-3.5 py-2 border-t border-slate-200/80 dark:border-white/10 bg-white/55 dark:bg-slate-950/35 text-[11px] text-slate-600 dark:text-[#94a3b8]">
          {SIMPLE_MODE_IDS.length} Grund-Optionen · Modus oben im Header wechselbar
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="flex flex-col h-full bg-transparent min-h-0 transition-colors"
      data-testid={isMedium ? 'sidebar-medium' : 'sidebar-advanced'}
    >
      {/* Optionale Grundfarbe */}
      <ColorFocusPanel colorFocus={colorFocus} onChange={onChangeColorFocus} />

      {/* Hinweis in „Mittel", falls zusätzliche Bausteine aus „Erweitert" aktiv geblieben sind */}
      {isMedium && extraFromAdvancedCount > 0 && (
        <div className="mx-3 mt-2.5 px-3 py-1.5 rounded-xl bg-violet-500/10 border border-violet-500/30 text-[11px] text-violet-800 dark:text-violet-200 flex items-center justify-between gap-2">
          <span>
            + {extraFromAdvancedCount}{' '}
            {extraFromAdvancedCount === 1
              ? 'Profi-Baustein aktiv'
              : 'Profi-Bausteine aktiv'}
          </span>
          <button
            type="button"
            onClick={() => setOnlyActive(true)}
            className="font-semibold underline whitespace-nowrap cursor-pointer"
          >
            Anzeigen
          </button>
        </div>
      )}

      {/* Suche & Filter */}
      <div className="px-4 py-3 border-b border-slate-200/80 dark:border-white/10 space-y-2.5 bg-white/40 dark:bg-slate-900/40">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 dark:text-[#94a3b8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Design-Bausteine durchsuchen"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Suchen: z. B. Glas, Trampolin, Pixel, Neon …"
            className="w-full h-9 pl-8 pr-8 text-xs rounded-xl border border-slate-200/90 dark:border-white/15 bg-white/85 dark:bg-slate-950/70 text-[#0f172a] dark:text-[#f8fafc] placeholder:text-slate-400 dark:placeholder:text-[#94a3b8] focus:bg-white dark:focus:bg-slate-950 focus:border-cyan-500 dark:focus:border-cyan-400 outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Suche leeren"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Stimmungs-Quick-Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyActive((prev) => !prev)}
            aria-pressed={onlyActive}
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border whitespace-nowrap shrink-0 cursor-pointer transition-all ${
              onlyActive
                ? 'sm-rgb-btn-primary border-transparent'
                : 'bg-white/75 dark:bg-slate-800/70 text-[#0f172a] dark:text-[#f8fafc] border-slate-200/80 dark:border-white/10 hover:border-cyan-500/50 dark:hover:border-cyan-400/50'
            }`}
          >
            Nur aktive ({activeIds.length})
          </button>
          {MOOD_OPTIONS.map((mood) => {
            const active = selectedMood === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => setSelectedMood(active ? null : mood.id)}
                aria-pressed={active}
                className={`px-2 py-1 text-[11px] font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  active
                    ? 'sm-rgb-btn-primary border-transparent'
                    : 'bg-white/75 dark:bg-slate-900/60 text-slate-600 dark:text-[#94a3b8] border-slate-200/80 dark:border-white/10 hover:border-violet-400/60 dark:hover:border-cyan-400/50 hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                }`}
              >
                {mood.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hauptkategorie-Tabs (inkl. KI-Bausteine Tab) */}
      {!isCrossCategoryMode && (
        <div
          className="grid grid-cols-3 gap-1 p-2 border-b border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-slate-950/35"
          role="tablist"
          aria-label="Design-Kategorien"
        >
          {STYLE_CATEGORIES.map((cat) => {
            const isSelected = effectiveSelectedCategory === cat.id;
            const catActiveCount = availableBlocks.filter(
              (b) => b.categoryId === cat.id && activeSet.has(b.id),
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap truncate transition-all cursor-pointer ${
                  isSelected
                    ? 'sm-rgb-btn-primary font-semibold'
                    : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-white/75 dark:hover:bg-white/10 border border-transparent'
                }`}
              >
                {cat.shortLabel}
                {catActiveCount > 0 ? ` (${catActiveCount})` : ''}
              </button>
            );
          })}
          {hasAnyAiFeature && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveSelectedCategory === 'ai'}
              data-testid="sidebar-ai-tab-btn"
              onClick={() => setSelectedCategory('ai')}
              className={`col-span-3 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                effectiveSelectedCategory === 'ai'
                  ? 'sm-rgb-btn-primary'
                  : 'text-violet-700 dark:text-violet-300 bg-violet-500/10 border border-violet-500/25 hover:bg-violet-500/20'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                KI-Bausteine{aiActiveCount > 0 ? ` (${aiActiveCount} aktiv)` : aiTotalCount > 0 ? ` (${aiTotalCount})` : ''}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Liste der Bausteine */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 sm-scroll min-h-0">
        {isCrossCategoryMode ? (
          <>
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-medium text-slate-600 dark:text-[#94a3b8]">
                {filteredWithHiddenActive.length} {filteredWithHiddenActive.length === 1 ? 'Treffer' : 'Treffer'}
                {onlyActive ? ' · nur aktive Bausteine' : ''}
              </span>
              {(searchQuery || selectedMood || onlyActive) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedMood(null);
                    setOnlyActive(false);
                  }}
                  className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  Filter zurücksetzen
                </button>
              )}
            </div>
            {filteredWithHiddenActive.length === 0 ? (
              <div className="text-center py-10 px-4">
                <p className="text-sm font-medium text-[#0f172a] dark:text-[#f8fafc]">
                  {onlyActive && activeIds.length === 0
                    ? 'Noch keine Bausteine aktiv.'
                    : 'Keine passenden Bausteine gefunden.'}
                </p>
                <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-1">
                  {onlyActive && activeIds.length === 0
                    ? 'Wähle rechts beliebig viele Bausteine aus oder klicke oben auf „Überrasch mich“.'
                    : 'Probiere einen anderen Suchbegriff oder entferne den Stimmungsfilter.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">{filteredWithHiddenActive.map(renderBlockCard)}</div>
            )}
          </>
        ) : effectiveSelectedCategory === 'ai' ? (
          <AiBlocksTabPanel
            creations={aiCreations}
            freedomSettings={aiFreedomSettings}
            previewAppearance={previewAppearance}
            activeCanvasId={aiCreations.activeCanvasId}
            useFreeCanvas={useFreeCanvas}
            onSelectFreeCanvas={onSelectFreeCanvas}
            onUpdateFreeCanvas={onUpdateFreeCanvas}
            onDeleteFreeCanvas={onDeleteFreeCanvas}
            onOpenFreedomSettings={onOpenFreedomSettings}
            onToggleThemeEnabled={onToggleAiTheme}
            onRemoveTheme={onRemoveAiTheme}
            onToggleCustomBlock={onToggleAiBlock}
            onDeleteCustomBlock={onDeleteAiBlock}
            onUpdateWebImage={onUpdateAiImage}
            onDeleteWebImage={onDeleteAiImage}
            onAddWebImage={onAddAiImage}
            onClearAll={onClearAiCreations}
            onOpenAssistant={onOpenAssistant}
          />
        ) : (
          activeCategoryObj && (
            <>
              <p className="text-[11px] text-slate-600 dark:text-[#94a3b8] px-1 leading-relaxed">
                {activeCategoryObj.description}
              </p>
              {activeCategoryObj.subgroups.map((sub) => {
                const items = filtered.filter((b) => b.subgroupId === sub.id);
                if (items.length === 0) return null;
                const isOpen = Boolean(openSubgroups[sub.id]);
                const subActiveCount = items.filter((b) => activeSet.has(b.id)).length;
                return (
                  <div
                    key={sub.id}
                    className="border border-slate-200/80 dark:border-white/10 rounded-xl overflow-hidden bg-white/55 dark:bg-slate-950/35"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubgroup(sub.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-white/80 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] flex items-center gap-1.5">
                          <span>{sub.label}</span>
                          <span className="text-[11px] font-normal text-slate-500 dark:text-[#94a3b8] font-mono-ui">
                            {subActiveCount > 0 ? `${subActiveCount}/${items.length}` : items.length}
                          </span>
                        </div>
                        {sub.description && (
                          <div className="text-[11px] text-slate-500 dark:text-[#94a3b8] truncate">{sub.description}</div>
                        )}
                      </div>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-slate-500 dark:text-[#94a3b8] shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-500 dark:text-[#94a3b8] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="p-2 pt-0 space-y-1.5">
                        {items.map(renderBlockCard)}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )
        )}
      </div>

      {/* Ruhige Info-Fußzeile (Modus-Wechsel nur im Header, Aktive-Zahl nur bei „Nur aktive“) */}
      <div className="px-4 py-2 border-t border-slate-200/80 dark:border-white/10 bg-white/55 dark:bg-slate-950/35 text-[11px] text-slate-600 dark:text-[#94a3b8]">
        {isMedium
          ? `${MEDIUM_MODE_IDS.length} von ${STYLE_BLOCKS.length} Bausteinen`
          : `${STYLE_BLOCKS.length} Bausteine verfügbar`}
      </div>
    </aside>
  );
};
