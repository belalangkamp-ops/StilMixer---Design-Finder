import { useEffect, useRef, useState } from 'react';
import {
  Dice5,
  FileText,
  Heart,
  Layers,
  Monitor,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Tablet,
  X,
} from 'lucide-react';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from './data/blocks';
import { DEFAULT_COLOR_FOCUS } from './data/colors';
import { getSimpleModeBlocks } from './data/simpleMode';
import { DEMO_TEMPLATE_LIST } from './data/templates';
import {
  AppearanceMode,
  ColorFocusState,
  DemoTemplateId,
  DeviceMode,
  ExperienceMode,
  ReferenceImage,
  SavedMix,
} from './types/style';
import {
  applyAppearanceSwitch,
  generateRandomMix,
  toggleBlockWithAppearance,
} from './utils/styleEngine';
import { DemoPreview } from './components/DemoPreview';
import { MixerSidebar } from './components/MixerSidebar';
import { FavoritesModal } from './components/FavoritesModal';
import { ExportModal } from './components/ExportModal';
import { ModeChooserModal } from './components/ModeChooserModal';

const STORAGE_KEY = 'stilmixer.favorites.v1';
const MODE_STORAGE_KEY = 'stilmixer.mode.v1';
const APPEARANCE_STORAGE_KEY = 'stilmixer.appearance.v1';
const REFERENCE_IMAGES_STORAGE_KEY = 'stilmixer.reference-images.v1';

/** Harmonischer 15-Baustein-Start-Mix gemäß aktueller Design-Vorgabe (Dark Mode + Pink #DB2777 @ 75 %) */
const INITIAL_ACTIVE_IDS = [
  'pat-checkered',
  'fx-laser-grid',
  'fx-neon-glow',
  'fx-rgb-flow',
  'era-editorial',
  'era-groovy',
  'era-y2k',
  'col-pastel-wash',
  'dpt-brutalist',
  'typ-serif',
  'typ-ultralight',
  'typ-editorial-italic',
  'lay-compact',
  'lay-airy',
  'lay-centered',
];

const INITIAL_COLOR_FOCUS: ColorFocusState = {
  enabled: true,
  hex: '#DB2777',
  name: 'Pink',
  strength: 75,
};

function loadFavorites(): SavedMix[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialMode(): { mode: ExperienceMode; showChooser: boolean } {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'simple') return { mode: 'simple', showChooser: false };
    if (params.get('mode') === 'advanced') return { mode: 'advanced', showChooser: false };
    if (params.get('autostart') === '1') return { mode: 'advanced', showChooser: false };

    const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'simple' || saved === 'advanced') {
      return { mode: saved, showChooser: false };
    }
  } catch {
    // Fallback bei blockiertem Speicher
  }
  return { mode: 'simple', showChooser: true };
}

function loadInitialAppearance(): AppearanceMode {
  try {
    const saved = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Fallback bei blockiertem Speicher
  }
  return 'dark';
}

function loadReferenceImages(): ReferenceImage[] {
  try {
    const raw = window.localStorage.getItem(REFERENCE_IMAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [initialModeState] = useState(() => loadInitialMode());
  const [mode, setMode] = useState<ExperienceMode>(initialModeState.mode);
  const [showModeChooser, setShowModeChooser] = useState<boolean>(initialModeState.showChooser);
  const [appearance, setAppearance] = useState<AppearanceMode>(() => loadInitialAppearance());

  const [activeIds, setActiveIds] = useState<string[]>(INITIAL_ACTIVE_IDS);
  const [colorFocus, setColorFocus] = useState<ColorFocusState>(INITIAL_COLOR_FOCUS);
  const [templateId, setTemplateId] = useState<DemoTemplateId>('profile');
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('desktop');
  const [favorites, setFavorites] = useState<SavedMix[]>(() => loadFavorites());
  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>(() => loadReferenceImages());
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'preview' | 'controls'>('preview');
  const previewContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Speicher voll oder blockiert
    }
  }, [favorites]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REFERENCE_IMAGES_STORAGE_KEY, JSON.stringify(referenceImages));
    } catch {
      // Speicher voll oder blockiert
    }
  }, [referenceImages]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', appearance === 'dark');
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, appearance);
    } catch {
      // Ignorieren falls blockiert
    }
  }, [appearance]);

  const handleSelectMode = (nextMode: ExperienceMode) => {
    setMode(nextMode);
    setShowModeChooser(false);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignorieren falls blockiert
    }
  };

  const handleSetAppearance = (nextAppearance: AppearanceMode) => {
    setAppearance(nextAppearance);
    setActiveIds((prev) => applyAppearanceSwitch(prev, nextAppearance));
  };

  const toggleBlock = (id: string) => {
    const result = toggleBlockWithAppearance(activeIds, appearance, id);
    setActiveIds(result.activeIds);
    if (result.appearance !== appearance) {
      setAppearance(result.appearance);
    }
  };

  const handleSurprise = () => {
    if (mode === 'simple') {
      const pool = getSimpleModeBlocks();
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const count = 3 + Math.floor(Math.random() * 3);
      setActiveIds(shuffled.slice(0, count).map((b) => b.id));
      return;
    }
    const randomStrategy = Math.random() < 0.5 ? 'balanced' : 'wild';
    setActiveIds(generateRandomMix(STYLE_BLOCKS, randomStrategy));
  };

  const handleOnePerCategory = () => {
    setActiveIds(generateRandomMix(STYLE_BLOCKS, 'onePerCategory'));
  };

  const handleReset = () => {
    setActiveIds([]);
    setColorFocus(DEFAULT_COLOR_FOCUS);
  };

  const handleSaveFavorite = (name: string) => {
    const nextMix: SavedMix = {
      id: `mix-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      activeIds: [...activeIds],
      colorFocus: { ...colorFocus },
      templateId,
      appearance,
      createdAt: Date.now(),
    };
    setFavorites((prev) => [nextMix, ...prev]);
  };

  const handleLoadFavorite = (mix: SavedMix) => {
    setActiveIds([...mix.activeIds]);
    setColorFocus({ ...mix.colorFocus });
    setTemplateId(mix.templateId);
    if (mix.appearance === 'light' || mix.appearance === 'dark') {
      setAppearance(mix.appearance);
    }
  };

  const handleDeleteFavorite = (id: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  };

  const handleAddReferenceImages = (nextImages: ReferenceImage[]) => {
    setReferenceImages((prev) => [...prev, ...nextImages]);
  };

  const handleRemoveReferenceImage = (id: string) => {
    setReferenceImages((prev) => prev.filter((img) => img.id !== id));
  };

  const isSimple = mode === 'simple';
  const isDark = appearance === 'dark';

  return (
    <div
      className="min-h-screen lg:h-screen flex flex-col bg-[#FAF5F7] dark:bg-[#0D0712] text-[#111827] dark:text-[#FDF2F8] lg:overflow-hidden transition-colors"
      data-mode={mode}
      data-appearance={appearance}
    >
      {/* Kopfzeile mit dauerhaftem Modus- & Hell-/Dunkel-Umschalter + Pink-RGB-Flow-Kante */}
      <header className="sm-header-rgb-bar h-14 shrink-0 bg-white/95 dark:bg-[#140B1D]/95 backdrop-blur-md border-b border-[#F3D1E2] dark:border-[#DB2777]/35 px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-2 sm:gap-3 transition-colors z-20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
          <span className="font-editorial-brand text-xl sm:text-[22px] text-[#111827] dark:text-[#FDF2F8] dark:drop-shadow-[0_0_12px_rgba(232,69,191,0.45)] whitespace-nowrap">
            StilMixer
          </span>

          {/* Immer sichtbarer Modus-Umschalter: Einfach | Erweitert */}
          <div
            className="flex items-center bg-[#F9ECF2] dark:bg-[#231331] p-0.5 rounded-lg border border-[#F3D1E2] dark:border-[#DB2777]/30"
            role="group"
            aria-label="Modus wechseln"
          >
            <button
              type="button"
              onClick={() => handleSelectMode('simple')}
              aria-pressed={isSimple}
              className={`px-2 sm:px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                isSimple
                  ? 'bg-[#DB2777] text-white shadow-xs'
                  : 'text-[#6B4A5A] dark:text-[#DFC4D4] hover:text-[#111827] dark:hover:text-[#FDF2F8]'
              }`}
            >
              Einfach
            </button>
            <button
              type="button"
              onClick={() => handleSelectMode('advanced')}
              aria-pressed={!isSimple}
              className={`px-2 sm:px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !isSimple
                  ? 'bg-[#DB2777] text-white shadow-xs'
                  : 'text-[#6B4A5A] dark:text-[#DFC4D4] hover:text-[#111827] dark:hover:text-[#FDF2F8]'
              }`}
            >
              Erweitert
            </button>
          </div>
        </div>

        {/* Mittlere Aktionsleiste – angepasst an den gewählten Modus */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Schnellaktionen">
          <button
            type="button"
            onClick={handleSurprise}
            className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-[#E2E8F0] rounded-lg hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Dice5 className="w-3.5 h-3.5" aria-hidden="true" />
            {isSimple ? 'Zufall' : 'Überrasch mich'}
          </button>

          {!isSimple && (
            <button
              type="button"
              onClick={handleOnePerCategory}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-[#E2E8F0] rounded-lg hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              Pro Kategorie 1
            </button>
          )}

          <button
            type="button"
            onClick={() => setFavoritesOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-[#E2E8F0] rounded-lg hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Heart className="w-3.5 h-3.5" aria-hidden="true" />
            {isSimple ? `Favorit merken (${favorites.length})` : `Favoriten (${favorites.length})`}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] rounded-lg hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] hover:text-[#111827] dark:hover:text-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Zurücksetzen
          </button>
        </nav>

        {/* Rechte Aktionen: Eigenständiger Hell-/Dunkel-Schalter + Export */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="flex items-center bg-[#F3F4F6] dark:bg-[#1F2937] p-0.5 rounded-lg border border-[#E5E7EB] dark:border-[#374151]"
            role="group"
            aria-label="Hell oder Dunkel umschalten"
            data-testid="appearance-switch"
          >
            <button
              type="button"
              onClick={() => handleSetAppearance('light')}
              aria-pressed={!isDark}
              aria-label="Hell (Light Mode)"
              title="Hell (Light Mode)"
              data-testid="appearance-light-btn"
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !isDark
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#9CA3AF] hover:text-[#F1F5F9]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Hell</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetAppearance('dark')}
              aria-pressed={isDark}
              aria-label="Dunkel (Dark Mode)"
              title="Dunkel (Dark Mode)"
              data-testid="appearance-dark-btn"
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                isDark
                  ? 'bg-[#0F172A] text-[#F1F5F9] shadow-xs ring-1 ring-[#334155]'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Dunkel</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFavoritesOpen(true)}
            aria-label="Favoriten öffnen"
            className="md:hidden inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#111827] dark:text-[#F1F5F9] rounded-lg border border-[#E5E7EB] dark:border-[#374151] bg-white dark:bg-[#1F2937] cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5" aria-hidden="true" />
            {favorites.length}
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            data-testid="header-prompt-export-btn"
            className="sm-btn-editorial-pink hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#DB2777] text-white hover:bg-[#BE185D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{isSimple ? 'KI-Prompt' : 'KI-Prompt & Export'}</span>
            <span className="lg:hidden">KI-Prompt</span>
          </button>
        </div>
      </header>

      {/* Mobiler Bereichsumschalter (Vorschau / Bausteine) */}
      <div className="lg:hidden flex items-center gap-1 p-2 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-[#1F2937]">
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          aria-pressed={mobilePane === 'preview'}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
            mobilePane === 'preview'
              ? 'bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A]'
              : 'bg-[#F3F4F6] dark:bg-[#1F2937] text-[#374151] dark:text-[#CBD5E1]'
          }`}
        >
          Live-Vorschau
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('controls')}
          aria-pressed={mobilePane === 'controls'}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
            mobilePane === 'controls'
              ? 'bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A]'
              : 'bg-[#F3F4F6] dark:bg-[#1F2937] text-[#374151] dark:text-[#CBD5E1]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          Bausteine ({activeIds.length})
        </button>
      </div>

      {/* Hauptbereich: Live-Vorschau links + Baustein-Mixer rechts */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Linke Bühne: Demo-Webseite */}
        <section
          className={`${
            mobilePane === 'controls' ? 'hidden lg:flex' : 'flex'
          } flex-1 flex-col min-w-0 min-h-0`}
        >
          {/* Werkzeugleiste über der Vorschau */}
          <div className="px-4 py-2.5 bg-[#FDF7FA] dark:bg-[#120919] border-b border-[#F3D1E2] dark:border-[#DB2777]/25 flex flex-wrap items-center justify-between gap-2.5 transition-colors">
            {/* Demo-Inhalt Umschalter */}
            <div className="flex items-center gap-1 bg-[#F5E5EE] dark:bg-[#21112E] p-0.5 rounded-lg overflow-x-auto sm-scroll">
              {DEMO_TEMPLATE_LIST.map((tpl) => {
                const active = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#DB2777] text-[#111827] dark:text-white font-semibold shadow-xs'
                        : 'text-[#6B4A5A] dark:text-[#DFC4D4] hover:text-[#111827] dark:hover:text-[#FDF2F8]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>

            {/* Geräte-Vorschau (nur im Modus „Erweitert" und ab Tablet-Breite) */}
            {!isSimple && (
              <div
                className="hidden md:flex items-center gap-1 bg-[#EAECEF] dark:bg-[#1E293B] p-0.5 rounded-lg"
                role="group"
                aria-label="Geräte-Vorschau"
              >
                {[
                  { id: 'desktop' as DeviceMode, label: 'Desktop', Icon: Monitor },
                  { id: 'tablet' as DeviceMode, label: 'Tablet', Icon: Tablet },
                  { id: 'mobile' as DeviceMode, label: 'Handy', Icon: Smartphone },
                ].map(({ id, label, Icon }) => {
                  const active = deviceMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDeviceMode(id)}
                      aria-pressed={active}
                      aria-label={`${label}-Vorschau`}
                      title={`${label}-Vorschau`}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-white dark:bg-[#0F172A] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                          : 'text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mobile Schnellaktionen */}
          <div className="md:hidden px-4 py-2 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-[#1F2937] flex items-center gap-1.5 overflow-x-auto sm-scroll">
            <button
              type="button"
              onClick={handleSurprise}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-[#E5E7EB] dark:border-[#374151] bg-white dark:bg-[#1F2937] text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Dice5 className="w-3 h-3" aria-hidden="true" />
              {isSimple ? 'Zufall' : 'Überrasch mich'}
            </button>
            {!isSimple && (
              <button
                type="button"
                onClick={handleOnePerCategory}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-[#E5E7EB] dark:border-[#374151] bg-white dark:bg-[#1F2937] text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3 h-3" aria-hidden="true" />
                Pro Kategorie 1
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-[#E5E7EB] dark:border-[#374151] bg-white dark:bg-[#1F2937] text-[#4B5563] dark:text-[#CBD5E1] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Zurücksetzen
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-[#DB2777] text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3 h-3" aria-hidden="true" />
              KI-Prompt
            </button>
          </div>

          {/* Aktive Bausteine Leiste (direkt entfernbar) */}
          {activeIds.length > 0 && (
            <div className="px-4 py-2 bg-white/95 dark:bg-[#140B1D] border-b border-[#F3D1E2] dark:border-[#DB2777]/25 flex items-center gap-1.5 overflow-x-auto sm-scroll">
              <span className="text-[11px] font-medium text-[#6B4A5A] dark:text-[#DFC4D4] whitespace-nowrap mr-1">
                Aktiv:
              </span>
              {activeIds.map((id) => {
                const block = STYLE_BLOCKS_BY_ID[id];
                if (!block) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleBlock(id)}
                    aria-label={`${block.name} entfernen`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-[#FCE7F3] dark:bg-[#2A1335] text-[#831843] dark:text-[#FBCFE8] border border-[#F9A8D4]/70 dark:border-[#DB2777]/40 hover:bg-[#FBCFE8] dark:hover:bg-[#3A1949] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <span>{block.name}</span>
                    <X className="w-3 h-3 text-[#BE185D] dark:text-[#F472B6]" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Scrollbare Vorschau-Bühne mit dezentem Pink-Karopapier & Laser-Grid */}
          <div
            ref={previewContainerRef}
            className="sm-studio-stage flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 sm-scroll"
          >
            <DemoPreview
              activeIds={activeIds}
              colorFocus={colorFocus}
              templateId={templateId}
              deviceMode={isSimple ? 'desktop' : deviceMode}
              appearance={appearance}
            />
          </div>
        </section>

        {/* Rechte Seite: Baustein-Steuerung */}
        <div
          className={`${
            mobilePane === 'preview' ? 'hidden lg:block' : 'block'
          } w-full lg:w-[410px] xl:w-[440px] shrink-0 h-[calc(100vh-105px)] lg:h-full min-h-0`}
        >
          <MixerSidebar
            mode={mode}
            onSwitchMode={handleSelectMode}
            activeIds={activeIds}
            onToggleBlock={toggleBlock}
            colorFocus={colorFocus}
            onChangeColorFocus={setColorFocus}
          />
        </div>
      </main>

      {/* Start-Modus-Auswahl */}
      <ModeChooserModal open={showModeChooser} onSelect={handleSelectMode} />

      {/* Favoriten (Vergleichs-Option nur im Modus „Erweitert" aktiv) */}
      <FavoritesModal
        open={favoritesOpen}
        onClose={() => setFavoritesOpen(false)}
        favorites={favorites}
        currentActiveIds={activeIds}
        currentColorFocus={colorFocus}
        currentTemplateId={templateId}
        currentAppearance={appearance}
        onSaveFavorite={handleSaveFavorite}
        onLoadFavorite={handleLoadFavorite}
        onDeleteFavorite={handleDeleteFavorite}
        allowCompare={!isSimple}
      />

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        activeIds={activeIds}
        colorFocus={colorFocus}
        appearance={appearance}
        mode={mode}
        templateId={templateId}
        previewRef={previewContainerRef}
        referenceImages={referenceImages}
        onAddReferenceImages={handleAddReferenceImages}
        onRemoveReferenceImage={handleRemoveReferenceImage}
      />
    </div>
  );
}
