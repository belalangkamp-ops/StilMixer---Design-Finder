import { useEffect, useRef, useState } from 'react';
import {
  Dice5,
  FileText,
  GripVertical,
  Heart,
  KeyRound,
  Layers,
  Lightbulb,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  X,
} from 'lucide-react';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from './data/blocks';
import { DEFAULT_COLOR_FOCUS } from './data/colors';
import { getMediumModeBlocks } from './data/mediumMode';
import { getSimpleModeBlocks } from './data/simpleMode';
import { DEMO_TEMPLATE_LIST } from './data/templates';
import {
  AiCreationsState,
  AiFreeCanvas,
  AiFreedomSettings,
  AiMixSuggestion,
  AiWebImage,
  AppearanceMode,
  AssistantMessage,
  BacklogBlockItem,
  ColorFocusState,
  DemoTemplateId,
  DeviceMode,
  ExperienceMode,
  MissingBlockProposal,
  ReferenceImage,
  SavedMix,
} from './types/style';
import {
  clearStoredAiCreations,
  EMPTY_AI_CREATIONS,
  loadAiCreations,
  loadAiFreedomSettings,
  saveAiCreations,
  saveAiFreedomSettings,
} from './utils/aiCreations';
import {
  applyAppearanceSwitch,
  generateRandomMix,
  generateSurpriseState,
  toggleBlockWithAppearance,
} from './utils/styleEngine';
import {
  loadMissingBlocks,
  mergeMissingBlocks,
  saveMissingBlocks,
} from './utils/missingBlocks';
import {
  checkServerAiKeyStatus,
  clearUserApiKey,
  loadUserApiKey,
  saveUserApiKey,
} from './utils/aiRecommend';
import {
  clampPointToViewport,
  FloatingPoint,
  FULLSCREEN_AI_BTN_POS_KEY,
  loadFloatingPos,
  saveFloatingPos,
} from './utils/floatingDrag';
import { DemoPreview } from './components/DemoPreview';
import { MixerSidebar } from './components/MixerSidebar';
import { FavoritesModal } from './components/FavoritesModal';
import { ExportModal } from './components/ExportModal';
import { ModeChooserModal } from './components/ModeChooserModal';
import { SettingsModal } from './components/SettingsModal';
import { AiAssistantModal } from './components/AiAssistantModal';
import { MissingBlocksModal } from './components/MissingBlocksModal';
import { AiPromoVideoModal } from './components/AiPromoVideoModal';
import { hasSeenPromo, markPromoSeen } from './utils/promoVideo';

const STORAGE_KEY = 'stilmixer.favorites.v1';
const MODE_STORAGE_KEY = 'stilmixer.mode.v1';
const APPEARANCE_STORAGE_KEY = 'stilmixer.appearance.v1';
const PREVIEW_APPEARANCE_STORAGE_KEY = 'stilmixer.preview-appearance.v1';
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
    if (params.get('mode') === 'medium') return { mode: 'medium', showChooser: false };
    if (params.get('mode') === 'advanced') return { mode: 'advanced', showChooser: false };
    if (params.get('autostart') === '1') return { mode: 'advanced', showChooser: false };

    const saved = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'simple' || saved === 'medium' || saved === 'advanced') {
      return { mode: saved, showChooser: false };
    }
  } catch {
    // Fallback bei blockiertem Speicher
  }
  return { mode: 'simple', showChooser: true };
}

function loadInitialAppearance(storageKey = APPEARANCE_STORAGE_KEY): AppearanceMode {
  try {
    const saved = window.localStorage.getItem(storageKey);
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
  const [promoOpen, setPromoOpen] = useState<boolean>(() => !hasSeenPromo());
  const [promoEnforceLock, setPromoEnforceLock] = useState<boolean>(true);
  const [shellAppearance, setShellAppearance] = useState<AppearanceMode>(() =>
    loadInitialAppearance(APPEARANCE_STORAGE_KEY),
  );
  const [previewAppearance, setPreviewAppearance] = useState<AppearanceMode>(() =>
    loadInitialAppearance(PREVIEW_APPEARANCE_STORAGE_KEY),
  );

  const [activeIds, setActiveIds] = useState<string[]>(INITIAL_ACTIVE_IDS);
  const [colorFocus, setColorFocus] = useState<ColorFocusState>(INITIAL_COLOR_FOCUS);
  const [templateId, setTemplateId] = useState<DemoTemplateId>('profile');
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('desktop');
  const [favorites, setFavorites] = useState<SavedMix[]>(() => loadFavorites());
  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>(() => loadReferenceImages());
  const [missingBlocks, setMissingBlocks] = useState<BacklogBlockItem[]>(() => loadMissingBlocks());
  const [aiFreedomSettings, setAiFreedomSettings] = useState<AiFreedomSettings>(() =>
    loadAiFreedomSettings(),
  );
  const [aiCreations, setAiCreations] = useState<AiCreationsState>(() =>
    loadAiFreedomSettings().persistLocally ? loadAiCreations() : { ...EMPTY_AI_CREATIONS },
  );
  const [useCustomLayout, setUseCustomLayout] = useState<boolean>(() => {
    const settings = loadAiFreedomSettings();
    if (!settings.persistLocally) return false;
    const saved = loadAiCreations();
    return saved.customLayouts.length > 0 && Boolean(saved.activeLayoutId);
  });
  const [useFreeCanvas, setUseFreeCanvas] = useState<boolean>(() => {
    const settings = loadAiFreedomSettings();
    if (!settings.persistLocally) return false;
    const saved = loadAiCreations();
    return saved.freeCanvases.length > 0 && Boolean(saved.activeCanvasId);
  });
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsFocusSection, setSettingsFocusSection] = useState<'api-key' | 'ai-freedom' | null>(null);
  const [userApiKey, setUserApiKey] = useState<string>(() => loadUserApiKey());
  const [hasServerKey, setHasServerKey] = useState<boolean>(false);
  const [apiKeyChecked, setApiKeyChecked] = useState<boolean>(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [backlogOpen, setBacklogOpen] = useState(false);
  const [previewFullscreen, setPreviewFullscreen] = useState(false);
  const [aiBtnPos, setAiBtnPos] = useState<FloatingPoint | null>(() =>
    loadFloatingPos(FULLSCREEN_AI_BTN_POS_KEY),
  );
  const [isDraggingAiBtn, setIsDraggingAiBtn] = useState(false);
  const aiBtnRef = useRef<HTMLButtonElement | null>(null);
  const aiBtnDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
    height: number;
    moved: boolean;
  } | null>(null);
  const aiBtnDidDragRef = useRef(false);
  const [mobilePane, setMobilePane] = useState<'preview' | 'controls'>('preview');
  const previewContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!previewFullscreen) return;
    const clampBtn = () => {
      const el = aiBtnRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setAiBtnPos((prev) => {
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
    clampBtn();
    window.addEventListener('resize', clampBtn);
    return () => window.removeEventListener('resize', clampBtn);
  }, [previewFullscreen]);

  const getFullscreenElement = () => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
  };

  const handleEnterFullscreen = () => {
    setAssistantOpen(false);
    setPreviewFullscreen(true);
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    if (!getFullscreenElement()) {
      try {
        const result = root.requestFullscreen?.() ?? root.webkitRequestFullscreen?.();
        if (result && typeof (result as Promise<void>).catch === 'function') {
          (result as Promise<void>).catch(() => {
            // Browser oder eingebetteter Frame erlaubt kein echtes Vollbild – randlose App-Ansicht bleibt aktiv
          });
        }
      } catch {
        // Fallback: randlose App-Vollbildansicht bleibt aktiv
      }
    }
  };

  const handleExitFullscreen = () => {
    setAssistantOpen(false);
    setPreviewFullscreen(false);
    const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
    if (getFullscreenElement()) {
      try {
        const result = doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.();
        if (result && typeof (result as Promise<void>).catch === 'function') {
          (result as Promise<void>).catch(() => {
            // bereits verlassen
          });
        }
      } catch {
        // bereits verlassen
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!getFullscreenElement()) {
        setAssistantOpen(false);
        setPreviewFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (!previewFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !assistantOpen && !settingsOpen && !favoritesOpen && !exportOpen && !backlogOpen) {
        handleExitFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewFullscreen, assistantOpen, settingsOpen, favoritesOpen, exportOpen, backlogOpen]);

  useEffect(() => {
    let cancelled = false;
    checkServerAiKeyStatus().then((available) => {
      if (cancelled) return;
      setHasServerKey(available);
      setApiKeyChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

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
    saveMissingBlocks(missingBlocks);
  }, [missingBlocks]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', shellAppearance === 'dark');
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, shellAppearance);
    } catch {
      // Ignorieren falls blockiert
    }
  }, [shellAppearance]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREVIEW_APPEARANCE_STORAGE_KEY, previewAppearance);
    } catch {
      // Ignorieren falls blockiert
    }
  }, [previewAppearance]);

  const handleSelectMode = (nextMode: ExperienceMode) => {
    setMode(nextMode);
    setShowModeChooser(false);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignorieren falls blockiert
    }
  };

  const handleSetShellAppearance = (nextAppearance: AppearanceMode) => {
    setShellAppearance(nextAppearance);
  };

  const handleSetPreviewAppearance = (nextAppearance: AppearanceMode) => {
    setPreviewAppearance(nextAppearance);
    setActiveIds((prev) => applyAppearanceSwitch(prev, nextAppearance));
  };

  const toggleBlock = (id: string) => {
    const result = toggleBlockWithAppearance(activeIds, previewAppearance, id);
    setActiveIds(result.activeIds);
    if (result.appearance !== previewAppearance) {
      setPreviewAppearance(result.appearance);
    }
  };

  const handleSurprise = () => {
    const pool =
      mode === 'simple'
        ? getSimpleModeBlocks()
        : mode === 'medium'
          ? getMediumModeBlocks()
          : STYLE_BLOCKS;
    const next = generateSurpriseState({
      blocks: pool,
      currentTemplateId: templateId,
      currentAppearance: previewAppearance,
      currentColorFocus: colorFocus,
      mode,
    });
    setActiveIds(next.activeIds);
    setTemplateId(next.templateId);
    // Zufall dreht nur den Hell/Dunkel-Modus der Demo-Webseite, nie das Drumherum
    setPreviewAppearance(next.appearance);
    setColorFocus(next.colorFocus);
  };

  const handleOnePerCategory = () => {
    const pool = mode === 'medium' ? getMediumModeBlocks() : STYLE_BLOCKS;
    setActiveIds(generateRandomMix(pool, 'onePerCategory'));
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
      appearance: previewAppearance,
      createdAt: Date.now(),
    };
    setFavorites((prev) => [nextMix, ...prev]);
  };

  const handleLoadFavorite = (mix: SavedMix) => {
    setActiveIds([...mix.activeIds]);
    setColorFocus({ ...mix.colorFocus });
    setTemplateId(mix.templateId);
    if (mix.appearance === 'light' || mix.appearance === 'dark') {
      setPreviewAppearance(mix.appearance);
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

  const handleRecordMissingBlocks = (incoming: MissingBlockProposal[], prompt: string) => {
    let addedCount = 0;
    let incrementedCount = 0;
    setMissingBlocks((prev) => {
      const merged = mergeMissingBlocks(prev, incoming, prompt);
      addedCount = merged.added.length;
      incrementedCount = merged.incremented.length;
      return merged.items;
    });
    return { addedCount, incrementedCount };
  };

  const handleToggleBacklogStatus = (id: string) => {
    setMissingBlocks((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: item.status === 'done' ? 'open' : 'done' } : item,
      ),
    );
  };

  const handleDeleteBacklogItem = (id: string) => {
    setMissingBlocks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearDoneBacklog = () => {
    setMissingBlocks((prev) => prev.filter((item) => item.status !== 'done'));
  };

  useEffect(() => {
    saveAiFreedomSettings(aiFreedomSettings);
    if (!aiFreedomSettings.persistLocally) {
      clearStoredAiCreations();
    } else {
      saveAiCreations(aiCreations);
    }
  }, [aiFreedomSettings, aiCreations]);

  const handleClearAiCreations = () => {
    setAiCreations({ ...EMPTY_AI_CREATIONS });
    setUseCustomLayout(false);
    setUseFreeCanvas(false);
    clearStoredAiCreations();
  };

  const handleUpdateFreeCanvas = (canvasId: string, patch: Partial<AiFreeCanvas>) => {
    setAiCreations((prev) => ({
      ...prev,
      freeCanvases: prev.freeCanvases.map((c) => (c.id === canvasId ? { ...c, ...patch } : c)),
      updatedAt: Date.now(),
    }));
  };

  const handleDeleteFreeCanvas = (canvasId: string) => {
    setAiCreations((prev) => {
      const remaining = prev.freeCanvases.filter((c) => c.id !== canvasId);
      const nextActive =
        prev.activeCanvasId === canvasId ? remaining[0]?.id ?? null : prev.activeCanvasId;
      if (remaining.length === 0) setUseFreeCanvas(false);
      return {
        ...prev,
        freeCanvases: remaining,
        activeCanvasId: nextActive,
        updatedAt: Date.now(),
      };
    });
  };

  const handleOpenFreedomSettings = () => {
    setSettingsFocusSection('ai-freedom');
    setSettingsOpen(true);
  };

  const handleApplyAiSuggestion = (suggestion: AiMixSuggestion) => {
    if (suggestion.selectedIds.length > 0) {
      const nextAppearance = suggestion.appearance ?? previewAppearance;
      const cleanedIds = applyAppearanceSwitch(suggestion.selectedIds, nextAppearance);
      setActiveIds(cleanedIds.length > 0 ? cleanedIds : suggestion.selectedIds);
    }
    if (suggestion.templateId) {
      setTemplateId(suggestion.templateId);
    }
    if (suggestion.appearance === 'light' || suggestion.appearance === 'dark') {
      // Nur Demo-Webseite umschalten – App-Oberfläche bleibt unberührt
      setPreviewAppearance(suggestion.appearance);
    }
    if (suggestion.colorFocus) {
      setColorFocus(suggestion.colorFocus);
    }
    if (
      suggestion.freeCanvas ||
      suggestion.customTheme ||
      suggestion.customLayout ||
      (suggestion.customBlocks && suggestion.customBlocks.length > 0) ||
      (suggestion.webImages && suggestion.webImages.length > 0)
    ) {
      setAiCreations((prev) => {
        const nextLayouts = suggestion.customLayout
          ? [
              suggestion.customLayout,
              ...prev.customLayouts.filter((l) => l.id !== suggestion.customLayout!.id),
            ].slice(0, 6)
          : prev.customLayouts;

        const nextCanvases = suggestion.freeCanvas
          ? [
              suggestion.freeCanvas,
              ...prev.freeCanvases.filter((c) => c.id !== suggestion.freeCanvas!.id),
            ].slice(0, 6)
          : prev.freeCanvases;

        const nextBlocks =
          suggestion.customBlocks && suggestion.customBlocks.length > 0
            ? [
                ...suggestion.customBlocks,
                ...prev.customBlocks.filter(
                  (existing) => !suggestion.customBlocks!.some((n) => n.id === existing.id),
                ),
              ].slice(0, 12)
            : prev.customBlocks;

        const nextImages =
          suggestion.webImages && suggestion.webImages.length > 0
            ? [
                ...suggestion.webImages,
                ...prev.webImages.filter(
                  (existing) => !suggestion.webImages!.some((n) => n.id === existing.id),
                ),
              ].slice(0, 10)
            : prev.webImages;

        return {
          themeEnabled: suggestion.customTheme ? true : prev.themeEnabled,
          customTheme: suggestion.customTheme ?? prev.customTheme,
          customLayouts: nextLayouts,
          activeLayoutId: suggestion.customLayout ? suggestion.customLayout.id : prev.activeLayoutId,
          freeCanvases: nextCanvases,
          activeCanvasId: suggestion.freeCanvas ? suggestion.freeCanvas.id : prev.activeCanvasId,
          customBlocks: nextBlocks,
          webImages: nextImages,
          updatedAt: Date.now(),
        };
      });
      if (suggestion.freeCanvas) {
        setUseFreeCanvas(true);
        setUseCustomLayout(false);
      } else if (suggestion.customLayout) {
        setUseCustomLayout(true);
        setUseFreeCanvas(false);
      }
    }
  };

  const activeFreeCanvasObj =
    useFreeCanvas && aiCreations.freeCanvases.length > 0
      ? aiCreations.freeCanvases.find((c) => c.id === aiCreations.activeCanvasId) ??
        aiCreations.freeCanvases[0]
      : null;

  const aiCreationsSummaryText = [
    aiCreations.freeCanvases[0] ? `FreieLeinwand="${aiCreations.freeCanvases[0].tabLabel}"` : '',
    aiCreations.customTheme ? `Look="${aiCreations.customTheme.name}"` : '',
    aiCreations.customLayouts[0] ? `Aufbau="${aiCreations.customLayouts[0].tabLabel}"` : '',
    aiCreations.customBlocks.length > 0
      ? `KI-Bausteine=[${aiCreations.customBlocks.map((b) => b.name).join(', ')}]`
      : '',
    aiCreations.webImages.length > 0 ? `Bilder=${aiCreations.webImages.length}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const handleSaveUserApiKey = (nextKey: string) => {
    const saved = saveUserApiKey(nextKey);
    setUserApiKey(saved);
  };

  const handleClearUserApiKey = () => {
    clearUserApiKey();
    setUserApiKey('');
  };

  const handleOpenApiKeySettings = () => {
    setAssistantOpen(false);
    setSettingsFocusSection('api-key');
    setSettingsOpen(true);
  };

  const handleAiBtnPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = aiBtnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    aiBtnDidDragRef.current = false;
    aiBtnDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
    };
    setIsDraggingAiBtn(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // synthetischer oder bereits beendeter Pointer
    }
  };

  const handleAiBtnPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = aiBtnDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) >= 6) {
      drag.moved = true;
      aiBtnDidDragRef.current = true;
    }
    if (drag.moved) {
      setAiBtnPos(
        clampPointToViewport(
          { x: drag.originX + dx, y: drag.originY + dy },
          drag.width,
          drag.height,
          window.innerWidth,
          window.innerHeight,
        ),
      );
    }
  };

  const handleAiBtnPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = aiBtnDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (drag.moved) {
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
      setAiBtnPos(next);
      saveFloatingPos(FULLSCREEN_AI_BTN_POS_KEY, next);
    }
    aiBtnDragRef.current = null;
    setIsDraggingAiBtn(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // bereits freigegeben
    }
  };

  const openBacklogCount = missingBlocks.filter((i) => i.status === 'open').length;
  const isMissingApiKey = apiKeyChecked && !userApiKey.trim() && !hasServerKey;

  const isSimple = mode === 'simple';
  const isShellDark = shellAppearance === 'dark';
  const isPreviewDark = previewAppearance === 'dark';

  return (
    <div
      className="min-h-screen lg:h-screen flex flex-col sm-cockpit-shell text-[#0f172a] dark:text-[#f8fafc] lg:overflow-hidden transition-colors"
      data-mode={mode}
      data-appearance={shellAppearance}
      data-preview-appearance={previewAppearance}
    >
      {/* Sticky RGB-Cockpit-Headerbar mit Logo, Gradient-Titel, Modus- & Theme-Schalter */}
      <header className="sticky top-0 sm-header-rgb-bar h-14 shrink-0 bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 px-2 sm:px-4 lg:px-5 flex items-center justify-between gap-1 sm:gap-3 transition-colors z-30">
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <span
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/90 dark:bg-slate-950/80 border border-slate-200/90 dark:border-white/15 shadow-[0_2px_10px_rgba(139,92,246,0.18)] dark:shadow-[0_0_16px_rgba(6,182,212,0.25)] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none">
                <defs>
                  <linearGradient id="sm-logo-rgb" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#ec4899" />
                    <stop offset="38%" stopColor="#8b5cf6" />
                    <stop offset="72%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
                <path
                  d="M12 2.5L14.6 9.4L21.5 12L14.6 14.6L12 21.5L9.4 14.6L2.5 12L9.4 9.4L12 2.5Z"
                  fill="url(#sm-logo-rgb)"
                />
              </svg>
            </span>
            <h1 className="hidden sm:block font-display-ui font-extrabold text-base sm:text-xl tracking-tight sm-rgb-text whitespace-nowrap shrink-0">
              StilMixer
            </h1>
          </div>

          {/* Immer sichtbarer Modus-Umschalter: Einfach | Mittel | Erweitert */}
          <div
            className="flex items-center bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/80 dark:border-white/10"
            role="group"
            aria-label="Modus wechseln"
          >
            {(
              [
                { id: 'simple', label: 'Einfach' },
                { id: 'medium', label: 'Mittel' },
                { id: 'advanced', label: 'Erweitert' },
              ] as { id: ExperienceMode; label: string }[]
            ).map(({ id, label }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectMode(id)}
                  aria-pressed={active}
                  className={`px-1.5 sm:px-2.5 py-1 text-[10.5px] sm:text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'sm-rgb-btn-primary'
                      : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mittlere Aktionsleiste – angepasst an den gewählten Modus */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Schnellaktionen">
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            data-testid="header-ai-assistant-btn"
            className="sm-ai-hero-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 sm-ai-sparkle" aria-hidden="true" />
            KI-Assistent
          </button>

          <button
            type="button"
            onClick={() => setBacklogOpen(true)}
            data-testid="header-backlog-btn"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            title="Fehlende Bausteine / Dev-Liste"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span className="hidden lg:inline">Dev-Liste</span>
            {openBacklogCount > 0 && (
              <span className="font-mono-ui text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 leading-none">
                {openBacklogCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleSurprise}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Dice5 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <span className="hidden lg:inline">{isSimple ? 'Zufall' : 'Überrasch mich'}</span>
          </button>

          {!isSimple && (
            <button
              type="button"
              onClick={handleOnePerCategory}
              className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" aria-hidden="true" />
              Pro Kategorie 1
            </button>
          )}

          <button
            type="button"
            onClick={() => setFavoritesOpen(true)}
            className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Heart className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" aria-hidden="true" />
            <span className="hidden xl:inline">{isSimple ? `Favorit merken (${favorites.length})` : `Favoriten (${favorites.length})`}</span>
            <span className="xl:hidden">{favorites.length}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Zurücksetzen"
            aria-label="Zurücksetzen"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-slate-600 dark:text-[#94a3b8] rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 hover:text-[#0f172a] dark:hover:text-[#f8fafc] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden 2xl:inline">Zurücksetzen</span>
          </button>
        </nav>

        {/* Rechte Aktionen: Live-Status-Chip + Theme-Switcher (Sonne/Mond) + RGB Export-Button */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <div
            className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/75 dark:bg-slate-800/70 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-[11px] font-medium text-[#0f172a] dark:text-[#f8fafc] whitespace-nowrap"
            aria-label={`${activeIds.length} aktive Design-Bausteine`}
          >
            <span
              className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]"
              aria-hidden="true"
            />
            <span className="font-mono-ui">{activeIds.length} Aktiv</span>
          </div>

          <div
            className="flex items-center bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/80 dark:border-white/10"
            role="group"
            aria-label="Seitenleiste & App-Oberfläche hell oder dunkel umschalten"
            data-testid="appearance-switch"
          >
            <button
              type="button"
              onClick={() => handleSetShellAppearance('light')}
              aria-pressed={!isShellDark}
              aria-label="App-Oberfläche Hell (Light Mode)"
              title="Seitenleiste & Oberfläche: Hell"
              data-testid="appearance-light-btn"
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                !isShellDark
                  ? 'bg-white text-[#0f172a] shadow-xs ring-1 ring-slate-200/80'
                  : 'text-[#94a3b8] hover:text-[#f8fafc]'
              }`}
            >
              <Sun className={`w-3.5 h-3.5 ${!isShellDark ? 'text-amber-500' : ''}`} aria-hidden="true" />
              <span className="hidden xl:inline">Hell</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetShellAppearance('dark')}
              aria-pressed={isShellDark}
              aria-label="App-Oberfläche Dunkel (Dark Mode)"
              title="Seitenleiste & Oberfläche: Dunkel"
              data-testid="appearance-dark-btn"
              className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                isShellDark
                  ? 'bg-slate-950/90 text-[#f8fafc] shadow-[0_0_12px_rgba(6,182,212,0.28)] ring-1 ring-white/15'
                  : 'text-slate-600 hover:text-[#0f172a]'
              }`}
            >
              <Moon className={`w-3.5 h-3.5 ${isShellDark ? 'text-cyan-400' : ''}`} aria-hidden="true" />
              <span className="hidden xl:inline">Dunkel</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFavoritesOpen(true)}
            aria-label="Favoriten öffnen"
            className="md:hidden inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 cursor-pointer shrink-0"
          >
            <Heart className="w-3.5 h-3.5 text-pink-500" aria-hidden="true" />
            {favorites.length}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Einstellungen öffnen"
            title="Einstellungen"
            data-testid="header-settings-btn"
            className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:border-cyan-500/50 dark:hover:border-cyan-400/50 transition-colors cursor-pointer shrink-0"
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            data-testid="header-prompt-export-btn"
            className="sm-rgb-btn-primary hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{isSimple ? 'KI-Prompt' : 'KI-Prompt & Export'}</span>
            <span className="lg:hidden">KI-Prompt</span>
          </button>
        </div>
      </header>

      {/* Fehlermeldung auf der Webseite, falls weder Server- noch eigener API-Key vorhanden ist */}
      {isMissingApiKey && (
        <div
          role="alert"
          data-testid="missing-api-key-banner"
          className="px-3 sm:px-5 py-2 bg-rose-500/12 dark:bg-rose-950/55 border-b border-rose-500/30 text-rose-900 dark:text-rose-100 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <KeyRound className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
            <span className="leading-snug">
              <strong className="font-semibold">Kein API-Key vorhanden:</strong> Um den KI-Assistenten (z.&nbsp;B. auf GitHub Pages) zu nutzen, trage bitte deinen eigenen Gemini API-Key in den Einstellungen ein.
            </span>
          </div>
          <button
            type="button"
            onClick={handleOpenApiKeySettings}
            data-testid="banner-goto-settings-btn"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Settings className="w-3 h-3" aria-hidden="true" />
            Zu den Einstellungen
          </button>
        </div>
      )}

      {/* Mobiler Bereichsumschalter (Vorschau / Bausteine) */}
      <div className="lg:hidden flex items-center gap-1.5 p-2 bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10">
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          aria-pressed={mobilePane === 'preview'}
          className={`flex-1 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-all ${
            mobilePane === 'preview'
              ? 'sm-rgb-btn-primary'
              : 'bg-slate-100/90 dark:bg-slate-800/70 text-slate-700 dark:text-[#94a3b8]'
          }`}
        >
          Live-Vorschau
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('controls')}
          aria-pressed={mobilePane === 'controls'}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-all ${
            mobilePane === 'controls'
              ? 'sm-rgb-btn-primary'
              : 'bg-slate-100/90 dark:bg-slate-800/70 text-slate-700 dark:text-[#94a3b8]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          Bausteine ({activeIds.length})
        </button>
      </div>

      {/* Hauptbereich: Cockpit-Dashboard mit abgerundeten Glassmorphism-Karten (rounded-2xl) */}
      <main className="flex-1 flex flex-col lg:flex-row gap-3 lg:gap-4 p-2.5 sm:p-3.5 lg:p-4 min-h-0 overflow-hidden">
        {/* Linkes Cockpit-Panel: Live-Vorschau & Werkzeugleiste */}
        <section
          className={`${
            mobilePane === 'controls' ? 'hidden lg:flex' : 'flex'
          } flex-1 flex-col min-w-0 min-h-0 rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-[0_8px_32px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.45)] overflow-hidden transition-colors`}
        >
          {/* Werkzeugleiste über der Vorschau */}
          <div className="px-4 py-2.5 bg-white/60 dark:bg-slate-950/45 border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5 transition-colors">
            {/* Demo-Inhalt Umschalter inkl. KI-Aufbau Tab */}
            <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/70 dark:border-white/10 overflow-x-auto sm-scroll">
              {DEMO_TEMPLATE_LIST.map((tpl) => {
                const active = !useFreeCanvas && !useCustomLayout && templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setUseFreeCanvas(false);
                      setUseCustomLayout(false);
                      setTemplateId(tpl.id);
                    }}
                    aria-pressed={active}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'sm-rgb-btn-primary font-semibold'
                        : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}

              {aiCreations.freeCanvases.map((canvas) => {
                const active = useFreeCanvas && aiCreations.activeCanvasId === canvas.id;
                return (
                  <button
                    key={canvas.id}
                    type="button"
                    data-testid="template-ai-canvas-tab"
                    onClick={() => {
                      setAiCreations((prev) => ({ ...prev, activeCanvasId: canvas.id }));
                      setUseFreeCanvas(true);
                      setUseCustomLayout(false);
                    }}
                    aria-pressed={active}
                    title={`Freie KI-Leinwand: ${canvas.title}`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'sm-rgb-btn-primary'
                        : 'text-fuchsia-700 dark:text-fuchsia-300 hover:bg-fuchsia-500/15'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Frei: {canvas.tabLabel}</span>
                  </button>
                );
              })}

              {aiCreations.customLayouts.map((layout) => {
                const active = !useFreeCanvas && useCustomLayout && aiCreations.activeLayoutId === layout.id;
                return (
                  <button
                    key={layout.id}
                    type="button"
                    data-testid="template-ai-layout-tab"
                    onClick={() => {
                      setAiCreations((prev) => ({ ...prev, activeLayoutId: layout.id }));
                      setUseFreeCanvas(false);
                      setUseCustomLayout(true);
                    }}
                    aria-pressed={active}
                    title={`KI-Aufbau: ${layout.tabLabel}`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'sm-rgb-btn-primary'
                        : 'text-violet-700 dark:text-violet-300 hover:bg-violet-500/15'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>KI: {layout.tabLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Geräte-Vorschau (nur im Modus „Erweitert" und ab Tablet-Breite) */}
            {!isSimple && (
              <div
                className="hidden md:flex items-center gap-1 bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/70 dark:border-white/10"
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
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap cursor-pointer transition-all ${
                        active
                          ? 'bg-white dark:bg-slate-950/90 text-[#0f172a] dark:text-[#f8fafc] shadow-xs ring-1 ring-slate-200/80 dark:ring-cyan-400/40'
                          : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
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
          <div className="md:hidden px-4 py-2 bg-white/70 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto sm-scroll">
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="sm-ai-hero-btn inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-extrabold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 sm-ai-sparkle" aria-hidden="true" />
              KI-Assistent
            </button>
            <button
              type="button"
              onClick={() => setBacklogOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lightbulb className="w-3 h-3" aria-hidden="true" />
              Dev-Liste{openBacklogCount > 0 ? ` (${openBacklogCount})` : ''}
            </button>
            <button
              type="button"
              onClick={handleSurprise}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Dice5 className="w-3 h-3 text-cyan-500" aria-hidden="true" />
              {isSimple ? 'Zufall' : 'Überrasch mich'}
            </button>
            {!isSimple && (
              <button
                type="button"
                onClick={handleOnePerCategory}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3 h-3 text-violet-500" aria-hidden="true" />
                Pro Kategorie 1
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-slate-600 dark:text-[#94a3b8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Zurücksetzen
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="sm-rgb-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3 h-3" aria-hidden="true" />
              KI-Prompt
            </button>
          </div>

          {/* Aktive Bausteine Leiste (transparente Cockpit-Chips mit Glow-Punkt, direkt entfernbar) */}
          {activeIds.length > 0 && (
            <div className="px-4 py-2 bg-white/55 dark:bg-slate-950/35 border-b border-slate-200/80 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto sm-scroll">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-[#94a3b8] whitespace-nowrap mr-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" aria-hidden="true" />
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
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-white/80 dark:bg-slate-800/70 text-[#0f172a] dark:text-[#f8fafc] border border-slate-200/90 dark:border-white/15 hover:border-cyan-500/70 dark:hover:border-cyan-400/70 hover:shadow-[0_0_10px_rgba(6,182,212,0.2)] whitespace-nowrap shrink-0 cursor-pointer transition-all"
                  >
                    <span>{block.name}</span>
                    <X className="w-3 h-3 text-pink-600 dark:text-cyan-400" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Scrollbare Vorschau-Bühne mit eigenem Hell-/Dunkel-Schalter direkt an der Demo-Webseite */}
          <div
            ref={previewContainerRef}
            className="sm-studio-stage flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 sm-scroll"
          >
            <div
              className={`${
                !isSimple && deviceMode === 'mobile'
                  ? 'max-w-[390px] mx-auto'
                  : !isSimple && deviceMode === 'tablet'
                    ? 'max-w-[768px] mx-auto'
                    : 'w-full'
              } mb-2.5 flex items-center justify-between gap-2 transition-all duration-300`}
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-[#94a3b8] truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500/80 shrink-0" aria-hidden="true" />
                <span className="truncate">Demo-Webseite</span>
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  className="inline-flex items-center bg-white/85 dark:bg-slate-900/85 backdrop-blur-md p-0.5 rounded-xl border border-slate-200/80 dark:border-white/15 shadow-xs shrink-0"
                  role="group"
                  aria-label="Demo-Webseite hell oder dunkel umschalten"
                  data-testid="preview-appearance-switch"
                >
                  <button
                    type="button"
                    onClick={() => handleSetPreviewAppearance('light')}
                    aria-pressed={!isPreviewDark}
                    aria-label="Demo-Webseite Hell"
                    title="Demo-Webseite: Hell"
                    data-testid="preview-appearance-light-btn"
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      !isPreviewDark
                        ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-[#0f172a]'
                        : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                    }`}
                  >
                    <Sun className={`w-3 h-3 ${!isPreviewDark ? 'text-amber-400 dark:text-amber-500' : ''}`} aria-hidden="true" />
                    Hell
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetPreviewAppearance('dark')}
                    aria-pressed={isPreviewDark}
                    aria-label="Demo-Webseite Dunkel"
                    title="Demo-Webseite: Dunkel"
                    data-testid="preview-appearance-dark-btn"
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      isPreviewDark
                        ? 'bg-slate-950 text-[#f8fafc] shadow-[0_0_12px_rgba(6,182,212,0.28)] ring-1 ring-white/15'
                        : 'text-slate-600 hover:text-[#0f172a]'
                    }`}
                  >
                    <Moon className={`w-3 h-3 ${isPreviewDark ? 'text-cyan-400' : ''}`} aria-hidden="true" />
                    Dunkel
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleEnterFullscreen}
                  aria-label="Demo-Webseite im Vollbild öffnen"
                  title="Vollbild (inkl. Browser-Leiste)"
                  data-testid="preview-fullscreen-btn"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-white/15 text-[#0f172a] dark:text-[#f8fafc] hover:border-cyan-500/60 dark:hover:border-cyan-400/60 shadow-xs whitespace-nowrap cursor-pointer transition-all"
                >
                  <Maximize2 className="w-3 h-3 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Vollbild</span>
                </button>
              </div>
            </div>

            <DemoPreview
              activeIds={activeIds}
              colorFocus={colorFocus}
              templateId={templateId}
              deviceMode={isSimple ? 'desktop' : deviceMode}
              appearance={previewAppearance}
              aiCreations={aiCreations}
              useCustomLayout={useCustomLayout}
              useFreeCanvas={useFreeCanvas}
              onUpdateFreeCanvas={handleUpdateFreeCanvas}
            />
          </div>
        </section>

        {/* Rechtes Cockpit-Panel: Baustein-Steuerung */}
        <div
          className={`${
            mobilePane === 'preview' ? 'hidden lg:block' : 'block'
          } w-full lg:w-[410px] xl:w-[440px] shrink-0 h-[calc(100vh-124px)] lg:h-full min-h-0 rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-[0_8px_32px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.45)] overflow-hidden`}
        >
          <MixerSidebar
            mode={mode}
            onSwitchMode={handleSelectMode}
            activeIds={activeIds}
            onToggleBlock={toggleBlock}
            colorFocus={colorFocus}
            onChangeColorFocus={setColorFocus}
            aiCreations={aiCreations}
            aiFreedomSettings={aiFreedomSettings}
            previewAppearance={previewAppearance}
            useFreeCanvas={useFreeCanvas}
            onSelectFreeCanvas={(canvasId) => {
              setAiCreations((prev) => ({ ...prev, activeCanvasId: canvasId }));
              setUseFreeCanvas(true);
              setUseCustomLayout(false);
            }}
            onUpdateFreeCanvas={handleUpdateFreeCanvas}
            onDeleteFreeCanvas={handleDeleteFreeCanvas}
            onOpenFreedomSettings={handleOpenFreedomSettings}
            onToggleAiTheme={() =>
              setAiCreations((prev) => ({ ...prev, themeEnabled: !prev.themeEnabled }))
            }
            onRemoveAiTheme={() =>
              setAiCreations((prev) => ({ ...prev, customTheme: null, themeEnabled: false }))
            }
            onToggleAiBlock={(blockId) =>
              setAiCreations((prev) => ({
                ...prev,
                customBlocks: prev.customBlocks.map((b) =>
                  b.id === blockId ? { ...b, enabled: !b.enabled } : b,
                ),
              }))
            }
            onDeleteAiBlock={(blockId) =>
              setAiCreations((prev) => ({
                ...prev,
                customBlocks: prev.customBlocks.filter((b) => b.id !== blockId),
              }))
            }
            onUpdateAiImage={(imageId: string, patch: Partial<AiWebImage>) =>
              setAiCreations((prev) => ({
                ...prev,
                webImages: prev.webImages.map((img) =>
                  img.id === imageId ? { ...img, ...patch } : img,
                ),
              }))
            }
            onDeleteAiImage={(imageId) =>
              setAiCreations((prev) => ({
                ...prev,
                webImages: prev.webImages.filter((img) => img.id !== imageId),
              }))
            }
            onAddAiImage={(image: AiWebImage) =>
              setAiCreations((prev) => ({
                ...prev,
                webImages: [image, ...prev.webImages].slice(0, 10),
              }))
            }
            onClearAiCreations={handleClearAiCreations}
            onOpenAssistant={() => setAssistantOpen(true)}
          />
        </div>
      </main>

      {/* Start-Modus-Auswahl */}
      <ModeChooserModal open={showModeChooser && !promoOpen} onSelect={handleSelectMode} />

      {/* Favoriten (Vergleichs-Option nur im Modus „Erweitert" aktiv) */}
      <FavoritesModal
        open={favoritesOpen}
        onClose={() => setFavoritesOpen(false)}
        favorites={favorites}
        currentActiveIds={activeIds}
        currentColorFocus={colorFocus}
        currentTemplateId={templateId}
        currentAppearance={previewAppearance}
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
        appearance={previewAppearance}
        mode={mode}
        templateId={templateId}
        previewRef={previewContainerRef}
        referenceImages={referenceImages}
        onAddReferenceImages={handleAddReferenceImages}
        onRemoveReferenceImage={handleRemoveReferenceImage}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          setSettingsFocusSection(null);
        }}
        appearance={shellAppearance}
        onChangeAppearance={handleSetShellAppearance}
        previewAppearance={previewAppearance}
        onChangePreviewAppearance={handleSetPreviewAppearance}
        mode={mode}
        onSelectMode={handleSelectMode}
        userApiKey={userApiKey}
        onSaveUserApiKey={handleSaveUserApiKey}
        onClearUserApiKey={handleClearUserApiKey}
        hasServerKey={hasServerKey}
        focusSection={settingsFocusSection}
        aiFreedomSettings={aiFreedomSettings}
        onChangeAiFreedomSettings={setAiFreedomSettings}
        aiCreationsSummary={{
          canvases: aiCreations.freeCanvases.length,
          layouts: aiCreations.customLayouts.length,
          blocks: aiCreations.customBlocks.length,
          images: aiCreations.webImages.length,
          hasTheme: Boolean(aiCreations.customTheme),
        }}
        onClearAiCreations={handleClearAiCreations}
        onReplayPromo={() => {
          setSettingsOpen(false);
          setSettingsFocusSection(null);
          setPromoEnforceLock(false);
          setPromoOpen(true);
        }}
      />

      {/* Vollbild-Ansicht der Demo-Webseite mit dezentem Beenden- & KI-Assistent-Knopf */}
      {previewFullscreen && (
        <div
          data-testid="preview-fullscreen-overlay"
          className="fixed inset-0 z-40 overflow-y-auto bg-slate-950 sm-scroll"
          role="dialog"
          aria-modal="true"
          aria-label="Vollbild-Vorschau der Demo-Webseite"
        >
          <DemoPreview
            activeIds={activeIds}
            colorFocus={colorFocus}
            templateId={templateId}
            deviceMode="desktop"
            appearance={previewAppearance}
            aiCreations={aiCreations}
            useCustomLayout={useCustomLayout}
            useFreeCanvas={useFreeCanvas}
            onUpdateFreeCanvas={handleUpdateFreeCanvas}
            fullscreen
          />

          {/* Dezenter Knopf zum Beenden des Vollbilds (oben rechts) */}
          <button
            type="button"
            onClick={handleExitFullscreen}
            data-testid="exit-fullscreen-btn"
            aria-label="Vollbild beenden"
            title="Vollbild beenden (Esc)"
            className="fixed top-4 right-4 z-[46] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full bg-slate-900/75 hover:bg-slate-900/90 text-white border border-white/20 backdrop-blur-md shadow-lg cursor-pointer transition-all"
          >
            <Minimize2 className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
            <span>Vollbild beenden</span>
          </button>

          {/* Kleiner schwebender & verschiebbarer Knopf zum Auf- und Zuklappen des KI-Assistenten */}
          <button
            ref={aiBtnRef}
            type="button"
            onPointerDown={handleAiBtnPointerDown}
            onPointerMove={handleAiBtnPointerMove}
            onPointerUp={handleAiBtnPointerEnd}
            onPointerCancel={handleAiBtnPointerEnd}
            onClick={() => {
              if (aiBtnDidDragRef.current) {
                aiBtnDidDragRef.current = false;
                return;
              }
              setAssistantOpen((prev) => !prev);
            }}
            style={
              aiBtnPos
                ? { left: `${aiBtnPos.x}px`, top: `${aiBtnPos.y}px` }
                : { right: '16px', bottom: '16px' }
            }
            data-testid="fullscreen-ai-toggle-btn"
            aria-expanded={assistantOpen}
            aria-label={assistantOpen ? 'KI-Assistent einklappen' : 'KI-Assistent aufklappen'}
            title="Klicken zum Öffnen/Schließen · Ziehen zum Verschieben"
            className={`fixed z-[46] h-12 pl-2.5 pr-4 rounded-full sm-ai-hero-btn inline-flex items-center gap-1.5 text-xs font-extrabold select-none touch-none ${
              isDraggingAiBtn
                ? 'cursor-grabbing scale-[1.04]'
                : 'cursor-grab hover:scale-[1.04] active:scale-[0.98] transition-transform'
            }`}
          >
            <GripVertical className="w-3.5 h-3.5 opacity-85 shrink-0" aria-hidden="true" />
            {assistantOpen ? (
              <>
                <X className="w-4 h-4" aria-hidden="true" />
                <span>KI schließen</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 sm-ai-sparkle" aria-hidden="true" />
                <span>KI-Assistent</span>
              </>
            )}
          </button>
        </div>
      )}

      <AiAssistantModal
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        activeIds={activeIds}
        colorFocus={colorFocus}
        mode={mode}
        templateId={templateId}
        previewAppearance={previewAppearance}
        messages={assistantMessages}
        onAddMessage={(msg) => setAssistantMessages((prev) => [...prev, msg])}
        onApplySuggestion={handleApplyAiSuggestion}
        onRecordMissingBlocks={handleRecordMissingBlocks}
        openBacklogCount={openBacklogCount}
        onOpenBacklog={() => setBacklogOpen(true)}
        userApiKey={userApiKey}
        hasServerKey={hasServerKey}
        apiKeyChecked={apiKeyChecked}
        onOpenApiKeySettings={handleOpenApiKeySettings}
        freedomSettings={aiFreedomSettings}
        onToggleFullFreedom={() =>
          setAiFreedomSettings((prev) => ({
            ...prev,
            allowFullCanvas: !prev.allowFullCanvas,
          }))
        }
        activeFreeCanvas={activeFreeCanvasObj}
        aiCreationsSummary={aiCreationsSummaryText}
        variant={previewFullscreen ? 'drawer' : 'modal'}
      />

      <MissingBlocksModal
        open={backlogOpen}
        onClose={() => setBacklogOpen(false)}
        items={missingBlocks}
        onToggleStatus={handleToggleBacklogStatus}
        onDeleteItem={handleDeleteBacklogItem}
        onClearDone={handleClearDoneBacklog}
        onOpenAssistant={() => setAssistantOpen(true)}
      />

      <AiPromoVideoModal
        open={promoOpen}
        enforceSkipLock={promoEnforceLock}
        onClose={() => {
          markPromoSeen();
          setPromoOpen(false);
        }}
        onStartAssistant={() => {
          markPromoSeen();
          setPromoOpen(false);
          if (showModeChooser) {
            handleSelectMode(mode);
          }
          setAssistantOpen(true);
        }}
      />
    </div>
  );
}
