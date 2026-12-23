import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { MOOD_OPTIONS, STYLE_CATEGORIES } from '../data/categories';
import { SIMPLE_MODE_GROUPS, SIMPLE_MODE_IDS } from '../data/simpleMode';
import { ColorFocusState, ExperienceMode, MoodTag, StyleBlock, StyleCategoryId } from '../types/style';
import { filterBlocks } from '../utils/styleEngine';
import { ColorFocusPanel } from './ColorFocusPanel';

interface MixerSidebarProps {
  mode: ExperienceMode;
  onSwitchMode: (mode: ExperienceMode) => void;
  activeIds: string[];
  onToggleBlock: (id: string) => void;
  colorFocus: ColorFocusState;
  onChangeColorFocus: (next: ColorFocusState) => void;
}

/**
 * Komfortable Auswahl-Oberfläche mit zwei Erfahrungsstufen:
 * - „Einfach": 26 leicht verständliche Grund-Bausteine + optionale Grundfarbe
 * - „Erweitert": Alle 161+ Bausteine, Suche, Stimmungsfilter, Tabs & Akkordeons
 */
export const MixerSidebar: React.FC<MixerSidebarProps> = ({
  mode,
  onSwitchMode,
  activeIds,
  onToggleBlock,
  colorFocus,
  onChangeColorFocus,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<StyleCategoryId>('backgrounds');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodTag | null>(null);
  const [onlyActive, setOnlyActive] = useState(false);
  const [openSubgroups, setOpenSubgroups] = useState<Record<string, boolean>>({
    'sport-stickers': true,
    'hobby-stickers': true,
    patterns: false,
    'light-fx': true,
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
  const isCrossCategoryMode = Boolean(searchQuery.trim() || selectedMood || onlyActive);

  const filtered = filterBlocks(STYLE_BLOCKS, {
    categoryId: selectedCategory,
    search: searchQuery,
    mood: selectedMood,
    onlyActive,
    activeIds,
  });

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
        className={`w-full text-left flex items-center gap-2.5 p-2 rounded-lg border transition-all cursor-pointer ${
          isActive
            ? 'border-[#DB2777] dark:border-[#E845BF] bg-[#DB2777]/[0.07] dark:bg-[#DB2777]/18 shadow-[2px_2px_0_rgba(219,39,119,0.35)] dark:shadow-[2px_2px_0_rgba(232,69,191,0.45)]'
            : 'border-[#F0DCE6] dark:border-[#2E193E] bg-white dark:bg-[#170D21] hover:border-[#DB2777]/55 dark:hover:border-[#E845BF]/55 hover:bg-[#FDF5F9] dark:hover:bg-[#231231]'
        }`}
      >
        {/* Mini-Vorschau-Kachel */}
        <div
          className="w-9 h-9 rounded-md shrink-0 flex items-center justify-center text-[11px] font-bold shadow-xs overflow-hidden"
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
          <div className="text-xs font-semibold text-[#111827] dark:text-[#FDF2F8] leading-tight truncate">
            {block.name}
          </div>
          <div className="text-[11px] text-[#6B4A5A] dark:text-[#D8BDD0] leading-tight mt-0.5 line-clamp-1">
            {block.description}
          </div>
        </div>

        <div
          className={`w-5 h-5 rounded-md shrink-0 flex items-center justify-center border transition-colors ${
            isActive
              ? 'bg-[#DB2777] border-[#DB2777] text-white'
              : 'border-[#D1B8C7] dark:border-[#4A2B5E] bg-white dark:bg-[#100817] text-transparent'
          }`}
          aria-hidden="true"
        >
          <Check className="w-3.5 h-3.5" />
        </div>
      </button>
    );
  };

  const activeCategoryObj = STYLE_CATEGORIES.find((c) => c.id === selectedCategory);

  if (mode === 'simple') {
    const simpleIdSet = new Set(SIMPLE_MODE_IDS);
    const extraAdvancedCount = activeIds.filter((id) => !simpleIdSet.has(id)).length;

    return (
      <aside className="flex flex-col h-full bg-white dark:bg-[#140B1D] border-l border-[#F3D1E2] dark:border-[#DB2777]/30 min-h-0 transition-colors" data-testid="sidebar-simple">
        {/* Optionale Grundfarbe */}
        <ColorFocusPanel colorFocus={colorFocus} onChange={onChangeColorFocus} />

        {/* Hinweis, falls Bausteine aus „Erweitert" aktiv geblieben sind */}
        {extraAdvancedCount > 0 && (
          <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 border border-[#BFDBFE] dark:border-[#3B82F6]/40 text-[11px] text-[#1E3A8A] dark:text-[#BFDBFE] flex items-center justify-between gap-2">
            <span>
              + {extraAdvancedCount}{' '}
              {extraAdvancedCount === 1
                ? 'Profi-Baustein bleibt aktiv'
                : 'Profi-Bausteine bleiben aktiv'}
            </span>
            <button
              type="button"
              onClick={() => onSwitchMode('advanced')}
              className="font-semibold underline whitespace-nowrap cursor-pointer"
            >
              Anzeigen
            </button>
          </div>
        )}

        {/* Übersichtliche Grund-Bausteine ohne Untermenüs oder Fachbegriffe */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-5 sm-scroll min-h-0">
          {SIMPLE_MODE_GROUPS.map((group) => (
            <div key={group.id}>
              <h3 className="text-xs font-bold text-[#111827] dark:text-[#F1F5F9] mb-2 px-0.5">{group.title}</h3>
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
                          ? 'border-[#111827] dark:border-[#F1F5F9] bg-[#111827]/[0.06] dark:bg-white/10 shadow-[inset_0_0_0_1px_#111827] dark:shadow-[inset_0_0_0_1px_#F1F5F9]'
                          : 'border-[#E5E7EB] dark:border-[#1F2937] bg-white dark:bg-[#0F172A] hover:border-[#9CA3AF] dark:hover:border-[#475569] hover:bg-[#FAFAFB] dark:hover:bg-[#1E293B]'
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
                          <span className="w-5 h-5 rounded-full bg-white/95 text-[#111827] flex items-center justify-center shadow-xs">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          swatch?.label ?? ''
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9] leading-tight truncate">
                          {item.label}
                        </div>
                        <div className="text-[10px] text-[#6B7280] dark:text-[#94A3B8] leading-tight mt-0.5 truncate">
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

        {/* Kompakter Wechsel zu „Erweitert" */}
        <div className="px-4 py-2.5 border-t border-[#E5E7EB] dark:border-[#1F2937] bg-[#FAFAFB] dark:bg-[#0F172A] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#6B7280] dark:text-[#94A3B8]">
            Einfach · {SIMPLE_MODE_IDS.length} Grund-Optionen
          </span>
          <button
            type="button"
            onClick={() => onSwitchMode('advanced')}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
            Alle {STYLE_BLOCKS.length} zeigen
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex flex-col h-full bg-white dark:bg-[#140B1D] border-l border-[#F3D1E2] dark:border-[#DB2777]/30 min-h-0 transition-colors" data-testid="sidebar-advanced">
      {/* Optionale Grundfarbe */}
      <ColorFocusPanel colorFocus={colorFocus} onChange={onChangeColorFocus} />

      {/* Suche & Filter */}
      <div className="px-4 py-3 border-b border-[#F3D1E2] dark:border-[#DB2777]/25 space-y-2.5 bg-white dark:bg-[#140B1D]">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#9CA3AF] dark:text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Design-Bausteine durchsuchen"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Suchen: z. B. Glas, Trampolin, Pixel, Neon …"
            className="w-full h-9 pl-8 pr-8 text-xs rounded-lg border border-[#EBCAD9] dark:border-[#3A224B] bg-[#FDF7FA] dark:bg-[#100817] text-[#111827] dark:text-[#FDF2F8] placeholder:text-[#9C788B] dark:placeholder:text-[#A1819B] focus:bg-white dark:focus:bg-[#0D0712] focus:border-[#DB2777] dark:focus:border-[#E845BF] outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Suche leeren"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]"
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
            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              onlyActive
                ? 'bg-[#DB2777] text-white border-[#DB2777]'
                : 'bg-[#F9ECF2] dark:bg-[#231331] text-[#111827] dark:text-[#FDF2F8] border-[#F3D1E2] dark:border-[#4A2B5E] hover:bg-[#F3D1E2] dark:hover:bg-[#311A44]'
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
                className={`px-2 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#DB2777] text-white border-[#DB2777]'
                    : 'bg-white dark:bg-[#170D21] text-[#6B4A5A] dark:text-[#DFC4D4] border-[#F0DCE6] dark:border-[#3A224B] hover:border-[#DB2777]/60 dark:hover:border-[#E845BF]/60'
                }`}
              >
                {mood.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hauptkategorie-Tabs (nur wenn kein globaler Filter aktiv ist) */}
      {!isCrossCategoryMode && (
        <div
          className="grid grid-cols-3 gap-1 p-2 border-b border-[#F3D1E2] dark:border-[#DB2777]/25 bg-[#FDF7FA] dark:bg-[#120919]"
          role="tablist"
          aria-label="Design-Kategorien"
        >
          {STYLE_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const catActiveCount = STYLE_BLOCKS.filter(
              (b) => b.categoryId === cat.id && activeSet.has(b.id),
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-[#241233] text-[#DB2777] dark:text-[#F9A8D4] font-semibold shadow-xs border border-[#F3D1E2] dark:border-[#DB2777]/50'
                    : 'text-[#6B4A5A] dark:text-[#D8BDD0] hover:text-[#111827] dark:hover:text-[#FDF2F8] hover:bg-white/60 dark:hover:bg-[#1F102B]/60 border border-transparent'
                }`}
              >
                {cat.shortLabel}
                {catActiveCount > 0 ? ` (${catActiveCount})` : ''}
              </button>
            );
          })}
        </div>
      )}

      {/* Liste der Bausteine */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 sm-scroll min-h-0">
        {isCrossCategoryMode ? (
          <>
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#94A3B8]">
                {filtered.length} {filtered.length === 1 ? 'Treffer' : 'Treffer'}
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
                  className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline"
                >
                  Filter zurücksetzen
                </button>
              )}
            </div>
            {filtered.length === 0 ? (
              <div className="text-center py-10 px-4">
                <p className="text-sm font-medium text-[#374151] dark:text-[#E2E8F0]">
                  {onlyActive && activeIds.length === 0
                    ? 'Noch keine Bausteine aktiv.'
                    : 'Keine passenden Bausteine gefunden.'}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1">
                  {onlyActive && activeIds.length === 0
                    ? 'Wähle rechts beliebig viele Bausteine aus oder klicke oben auf „Überrasch mich“.'
                    : 'Probiere einen anderen Suchbegriff oder entferne den Stimmungsfilter.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">{filtered.map(renderBlockCard)}</div>
            )}
          </>
        ) : (
          activeCategoryObj && (
            <>
              <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] px-1 leading-relaxed">
                {activeCategoryObj.description}
              </p>
              {activeCategoryObj.subgroups.map((sub) => {
                const items = filtered.filter((b) => b.subgroupId === sub.id);
                const isOpen = Boolean(openSubgroups[sub.id]);
                const subActiveCount = items.filter((b) => activeSet.has(b.id)).length;
                return (
                  <div
                    key={sub.id}
                    className="border border-[#F0DCE6] dark:border-[#2E193E] rounded-xl overflow-hidden bg-[#FDF7FA] dark:bg-[#120919]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubgroup(sub.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-[#F7E9F1] dark:hover:bg-[#1D1029] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#111827] dark:text-[#FDF2F8] flex items-center gap-1.5">
                          <span>{sub.label}</span>
                          <span className="text-[11px] font-normal text-[#6B4A5A] dark:text-[#C5A4BA] font-mono-ui">
                            {subActiveCount > 0 ? `${subActiveCount}/${items.length}` : items.length}
                          </span>
                        </div>
                        {sub.description && (
                          <div className="text-[11px] text-[#6B4A5A] dark:text-[#C5A4BA] truncate">{sub.description}</div>
                        )}
                      </div>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#6B4A5A] dark:text-[#C5A4BA] shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#6B4A5A] dark:text-[#C5A4BA] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="p-2 pt-0 space-y-1.5 bg-[#FDF7FA] dark:bg-[#120919]">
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

      {/* Kleiner Hinweis zum Umfang */}
      <div className="px-4 py-2 border-t border-[#F3D1E2] dark:border-[#DB2777]/25 bg-[#FDF7FA] dark:bg-[#120919] text-[11px] text-[#6B4A5A] dark:text-[#C5A4BA] flex items-center justify-between">
        <span>{STYLE_BLOCKS.length} Bausteine verfügbar</span>
        <span className="font-mono-ui font-medium text-[#DB2777] dark:text-[#F9A8D4]">{activeIds.length} aktiv</span>
      </div>
    </aside>
  );
};
