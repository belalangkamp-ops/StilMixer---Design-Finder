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
  AiChatSession,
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
import {
  deleteChatSession,
  deriveChatTitle,
  loadChatHistory,
  markChatSessionFavorite,
  saveChatHistory,
  toggleChatSessionFavorite,
  upsertChatSession,
} from './utils/chatHistory';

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
  const [chatSessions, setChatSessions] = useState<AiChatSession[]>(() => loadChatHistory());
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const skipChatSyncRef = useRef<string | null>(null);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsFocusSection, setSettingsFocusSection] = useState<'api-key' | 'ai-freedom' | null>(null);
  const [continueToAssistantAfterSettings, setContinueToAssistantAfterSettings] = useState(false);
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
    saveChatHistory(chatSessions);
  }, [chatSessions]);

  useEffect(() => {
    if (assistantMessages.length === 0) return;
    const lastMsg = assistantMessages[assistantMessages.length - 1];
    const sig = `${activeChatId ?? 'new'}:${assistantMessages.length}:${lastMsg?.id ?? ''}:${aiCreations.topic ?? ''}`;
    if (skipChatSyncRef.current === sig) {
      skipChatSyncRef.current = null;
      return;
    }

    const sessionId =
      activeChatId ?? `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (!activeChatId) {
      const nextSig = `${sessionId}:${assistantMessages.length}:${lastMsg?.id ?? ''}:${aiCreations.topic ?? ''}`;
      skipChatSyncRef.current = nextSig;
      setActiveChatId(sessionId);
    }

    const now = Date.now();
    setChatSessions((prev) => {
      const existing = prev.find((s) => s.id === sessionId);
      return upsertChatSession(prev, {
        id: sessionId,
        title: deriveChatTitle(assistantMessages, aiCreations.topic),
        topic: aiCreations.topic,
        messages: assistantMessages,
        isFavorite: existing?.isFavorite ?? false,
        favoriteMixId: existing?.favoriteMixId,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      });
    });
  }, [assistantMessages, activeChatId, aiCreations.topic]);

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
    const mixId = `mix-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const hasChat = assistantMessages.length > 0;
    const chatSessionId = hasChat
      ? activeChatId ?? `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      : undefined;

    const hasAiContent = Boolean(
      effectiveAiCreations.topic ||
        effectiveAiCreations.freeCanvases.length > 0 ||
        effectiveAiCreations.customLayouts.length > 0 ||
        effectiveAiCreations.customBlocks.length > 0 ||
        effectiveAiCreations.webImages.length > 0 ||
        effectiveAiCreations.customTheme,
    );

    const nextMix: SavedMix = {
      id: mixId,
      name,
      activeIds: [...activeIds],
      colorFocus: { ...colorFocus },
      templateId,
      appearance: previewAppearance,
      createdAt: Date.now(),
      chatMessages: hasChat ? [...assistantMessages] : undefined,
      chatSessionId,
      topic: aiCreations.topic,
      aiCreations: hasAiContent
        ? {
            ...effectiveAiCreations,
            customLayouts: [...effectiveAiCreations.customLayouts],
            freeCanvases: [...effectiveAiCreations.freeCanvases],
            customBlocks: [...effectiveAiCreations.customBlocks],
            webImages: [...effectiveAiCreations.webImages],
          }
        : undefined,
      useCustomLayout: hasAiContent ? effectiveUseCustomLayout : undefined,
      useFreeCanvas: hasAiContent ? effectiveUseFreeCanvas : undefined,
    };

    setFavorites((prev) => [nextMix, ...prev]);

    if (hasChat && chatSessionId) {
      const lastMsg = assistantMessages[assistantMessages.length - 1];
      skipChatSyncRef.current = `${chatSessionId}:${assistantMessages.length}:${lastMsg?.id ?? ''}:${aiCreations.topic ?? ''}`;
      if (!activeChatId) {
        setActiveChatId(chatSessionId);
      }
      const now = Date.now();
      setChatSessions((prev) => {
        const existing = prev.find((s) => s.id === chatSessionId);
        const upserted = upsertChatSession(prev, {
          id: chatSessionId,
          title: name.trim() || deriveChatTitle(assistantMessages, aiCreations.topic),
          topic: aiCreations.topic,
          messages: [...assistantMessages],
          isFavorite: true,
          favoriteMixId: mixId,
          createdAt: existing?.createdAt ?? now,
          updatedAt: existing?.updatedAt ?? now,
        });
        return markChatSessionFavorite(upserted, chatSessionId, mixId);
      });
    }
  };

  const handleLoadFavorite = (mix: SavedMix) => {
    setActiveIds([...mix.activeIds]);
    setColorFocus({ ...mix.colorFocus });
    setTemplateId(mix.templateId);
    if (mix.appearance === 'light' || mix.appearance === 'dark') {
      setPreviewAppearance(mix.appearance);
    }

    const nextTopic = mix.aiCreations?.topic ?? mix.topic;
    if (mix.aiCreations) {
      setAiCreations({
        ...mix.aiCreations,
        topic: nextTopic,
        customLayouts: [...(mix.aiCreations.customLayouts ?? [])],
        freeCanvases: [...(mix.aiCreations.freeCanvases ?? [])],
        customBlocks: [...(mix.aiCreations.customBlocks ?? [])],
        webImages: [...(mix.aiCreations.webImages ?? [])],
      });
      setUseFreeCanvas(Boolean(mix.useFreeCanvas && mix.aiCreations.freeCanvases?.length));
      setUseCustomLayout(Boolean(mix.useCustomLayout && mix.aiCreations.customLayouts?.length));
    } else if (nextTopic) {
      setAiCreations((prev) => ({
        ...prev,
        topic: nextTopic,
        updatedAt: Date.now(),
      }));
    }

    if (mix.chatMessages && mix.chatMessages.length > 0) {
      const targetSessionId =
        mix.chatSessionId ?? `chat-fav-${mix.id}`;
      const lastMsg = mix.chatMessages[mix.chatMessages.length - 1];
      skipChatSyncRef.current = `${targetSessionId}:${mix.chatMessages.length}:${lastMsg?.id ?? ''}:${nextTopic ?? ''}`;
      setActiveChatId(targetSessionId);
      setAssistantMessages([...mix.chatMessages]);
      setChatSessions((prev) => {
        if (prev.some((s) => s.id === targetSessionId)) {
          return markChatSessionFavorite(prev, targetSessionId, mix.id);
        }
        return upsertChatSession(prev, {
          id: targetSessionId,
          title: mix.name || deriveChatTitle(mix.chatMessages!, nextTopic),
          topic: nextTopic,
          messages: [...mix.chatMessages!],
          isFavorite: true,
          favoriteMixId: mix.id,
          createdAt: mix.createdAt,
          updatedAt: mix.createdAt,
        });
      });
    }
  };

  const handleContinueFavoriteChat = (mix: SavedMix) => {
    handleLoadFavorite(mix);
    setFavoritesOpen(false);
    setAssistantOpen(true);
  };

  const handleNewChat = () => {
    skipChatSyncRef.current = null;
    setActiveChatId(null);
    setAssistantMessages([]);
  };

  const handleLoadChatSession = (sessionId: string) => {
    const target = chatSessions.find((s) => s.id === sessionId);
    if (!target) return;
    const lastMsg = target.messages[target.messages.length - 1];
    const nextTopic = target.topic ?? aiCreations.topic;
    skipChatSyncRef.current = `${target.id}:${target.messages.length}:${lastMsg?.id ?? ''}:${nextTopic ?? ''}`;
    setActiveChatId(target.id);
    setAssistantMessages([...target.messages]);
    if (target.topic) {
      setAiCreations((prev) => ({
        ...prev,
        topic: target.topic,
        updatedAt: Date.now(),
      }));
    }
  };

  const handleToggleChatSessionFavorite = (sessionId: string) => {
    setChatSessions((prev) => toggleChatSessionFavorite(prev, sessionId));
  };

  const handleToggleCurrentChatFavorite = () => {
    if (assistantMessages.length === 0) return;
    const sessionId =
      activeChatId ?? `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const lastMsg = assistantMessages[assistantMessages.length - 1];
    if (!activeChatId) {
      skipChatSyncRef.current = `${sessionId}:${assistantMessages.length}:${lastMsg?.id ?? ''}:${aiCreations.topic ?? ''}`;
      setActiveChatId(sessionId);
    }
    const now = Date.now();
    setChatSessions((prev) => {
      const existing = prev.find((s) => s.id === sessionId);
      if (existing) {
        return toggleChatSessionFavorite(prev, sessionId);
      }
      return upsertChatSession(prev, {
        id: sessionId,
        title: deriveChatTitle(assistantMessages, aiCreations.topic),
        topic: aiCreations.topic,
        messages: [...assistantMessages],
        isFavorite: true,
        createdAt: now,
        updatedAt: now,
      });
    });
  };

  const handleDeleteChatSession = (sessionId: string) => {
    setChatSessions((prev) => deleteChatSession(prev, sessionId));
    if (activeChatId === sessionId) {
      skipChatSyncRef.current = null;
      setActiveChatId(null);
      setAssistantMessages([]);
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
      suggestion.topic ||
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

        const nextTopic =
          suggestion.topic?.trim() ||
          suggestion.customTheme?.name ||
          suggestion.freeCanvas?.title ||
          suggestion.customLayout?.tabLabel ||
          prev.topic;

        return {
          topic: nextTopic,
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

  const effectiveAiCreations: AiCreationsState = {
    ...aiCreations,
    freeCanvases: aiFreedomSettings.allowFullCanvas ? aiCreations.freeCanvases : [],
    customTheme: aiFreedomSettings.allowCustomLook ? aiCreations.customTheme : null,
    themeEnabled: aiFreedomSettings.allowCustomLook ? aiCreations.themeEnabled : false,
    customLayouts: aiFreedomSettings.allowCustomLook ? aiCreations.customLayouts : [],
    customBlocks: aiFreedomSettings.allowCustomBlocks ? aiCreations.customBlocks : [],
    webImages: aiFreedomSettings.allowWebImages ? aiCreations.webImages : [],
  };

  const effectiveUseFreeCanvas =
    aiFreedomSettings.allowFullCanvas &&
    useFreeCanvas &&
    effectiveAiCreations.freeCanvases.length > 0;

  const effectiveUseCustomLayout =
    aiFreedomSettings.allowCustomLook &&
    !effectiveUseFreeCanvas &&
    useCustomLayout &&
    effectiveAiCreations.customLayouts.length > 0;

  const activeFreeCanvasObj =
    effectiveUseFreeCanvas && effectiveAiCreations.freeCanvases.length > 0
      ? effectiveAiCreations.freeCanvases.find((c) => c.id === effectiveAiCreations.activeCanvasId) ??
        effectiveAiCreations.freeCanvases[0]
      : null;

  const aiCreationsSummaryText = [
    effectiveAiCreations.topic ? `Thema="${effectiveAiCreations.topic}"` : '',
    effectiveAiCreations.freeCanvases[0]
      ? `FreieLeinwand="${effectiveAiCreations.freeCanvases[0].tabLabel}"`
      : '',
    effectiveAiCreations.customTheme ? `Look="${effectiveAiCreations.customTheme.name}"` : '',
    effectiveAiCreations.customLayouts[0]
      ? `Aufbau="${effectiveAiCreations.customLayouts[0].tabLabel}"`
      : '',
    effectiveAiCreations.customBlocks.length > 0
      ? `KI-Bausteine=[${effectiveAiCreations.customBlocks.map((b) => b.name).join(', ')}]`
      : '',
    effectiveAiCreations.webImages.length > 0
      ? `Bilder=${effectiveAiCreations.webImages.length}`
      : '',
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
  const isCurrentChatFavorite = Boolean(
    activeChatId && chatSessions.some((s) => s.id === activeChatId && s.isFavorite),
  );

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

        {/* Rechte Aktionen: App-Hell/Dunkel + Einstellungen + RGB Export-Button */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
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
          {/* Schlanke einzeilige Werkzeugleiste über der Demo-Webseite */}
          <div className="px-2.5 sm:px-3 py-1.5 min-h-[42px] bg-white/65 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 transition-colors">
            {/* Demo-Inhalt Tabs (inkl. KI-Aufbau & Voll-Freiheit) – scrollbar statt mehrzeilig */}
            <div className="flex-1 min-w-0 flex items-center gap-0.5 bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/70 dark:border-white/10 overflow-x-auto flex-nowrap sm-scroll">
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
                    className={`px-2 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? 'sm-rgb-btn-primary font-semibold'
                        : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}

              {aiFreedomSettings.allowFullCanvas &&
                aiCreations.freeCanvases.map((canvas) => {
                  const active = effectiveUseFreeCanvas && aiCreations.activeCanvasId === canvas.id;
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
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer ${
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

              {aiFreedomSettings.allowCustomLook &&
                aiCreations.customLayouts.map((layout) => {
                  const active =
                    effectiveUseCustomLayout && aiCreations.activeLayoutId === layout.id;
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
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer ${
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

            {/* Rechte kompakte Vorschau-Steuerung: Gerät + Demo-Hell/Dunkel + Vollbild */}
            <div className="flex items-center gap-1.5 shrink-0">
              {!isSimple && (
                <div
                  className="hidden md:flex items-center gap-0.5 bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/70 dark:border-white/10"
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
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg cursor-pointer transition-all ${
                          active
                            ? 'bg-white dark:bg-slate-950/90 text-[#0f172a] dark:text-[#f8fafc] shadow-xs ring-1 ring-slate-200/80 dark:ring-cyan-400/40'
                            : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Einziger Hell-/Dunkel-Schalter für die Demo-Webseite */}
              <div
                className="inline-flex items-center bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/70 dark:border-white/10 shrink-0"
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
                  className={`inline-flex items-center gap-1 px-2 h-7 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    !isPreviewDark
                      ? 'bg-white text-[#0f172a] shadow-xs ring-1 ring-slate-200/80'
                      : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                  }`}
                >
                  <Sun className={`w-3.5 h-3.5 ${!isPreviewDark ? 'text-amber-500' : ''}`} aria-hidden="true" />
                  <span className="hidden xl:inline">Hell</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetPreviewAppearance('dark')}
                  aria-pressed={isPreviewDark}
                  aria-label="Demo-Webseite Dunkel"
                  title="Demo-Webseite: Dunkel"
                  data-testid="preview-appearance-dark-btn"
                  className={`inline-flex items-center gap-1 px-2 h-7 text-[11px] font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    isPreviewDark
                      ? 'bg-slate-950 text-[#f8fafc] shadow-[0_0_12px_rgba(6,182,212,0.28)] ring-1 ring-white/15'
                      : 'text-slate-600 hover:text-[#0f172a]'
                  }`}
                >
                  <Moon className={`w-3.5 h-3.5 ${isPreviewDark ? 'text-cyan-400' : ''}`} aria-hidden="true" />
                  <span className="hidden xl:inline">Dunkel</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleEnterFullscreen}
                aria-label="Demo-Webseite im Vollbild öffnen"
                title="Vollbild (inkl. Browser-Leiste)"
                data-testid="preview-fullscreen-btn"
                className="inline-flex items-center gap-1 px-2 h-8 text-[11px] font-semibold rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-white/15 text-[#0f172a] dark:text-[#f8fafc] hover:border-cyan-500/60 dark:hover:border-cyan-400/60 shadow-xs whitespace-nowrap cursor-pointer transition-all"
              >
                <Maximize2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                <span className="hidden xl:inline">Vollbild</span>
              </button>
            </div>
          </div>

          {/* Mobile Schnellaktionen (nur auf kleinen Bildschirmen) */}
          <div className="md:hidden px-2.5 py-1.5 bg-white/70 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto sm-scroll">
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="sm-ai-hero-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 sm-ai-sparkle" aria-hidden="true" />
              KI-Assistent
            </button>
            <button
              type="button"
              onClick={() => setBacklogOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lightbulb className="w-3 h-3" aria-hidden="true" />
              Dev-Liste{openBacklogCount > 0 ? ` (${openBacklogCount})` : ''}
            </button>
            <button
              type="button"
              onClick={handleSurprise}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Dice5 className="w-3 h-3 text-cyan-500" aria-hidden="true" />
              {isSimple ? 'Zufall' : 'Überrasch mich'}
            </button>
            {!isSimple && (
              <button
                type="button"
                onClick={handleOnePerCategory}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3 h-3 text-violet-500" aria-hidden="true" />
                Pro Kategorie 1
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-slate-600 dark:text-[#94a3b8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              data-testid="mobile-strip-prompt-export-btn"
              className="sm-rgb-btn-primary sm:hidden inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3 h-3" aria-hidden="true" />
              KI-Prompt
            </button>
          </div>

          {/* Scrollbare Vorschau-Bühne ohne zusätzliche Kopfzeile, damit maximal viel Demo sichtbar ist */}
          <div
            ref={previewContainerRef}
            className="sm-studio-stage flex-1 overflow-y-auto p-2.5 sm:p-4 lg:p-5 sm-scroll"
          >
            <DemoPreview
              activeIds={activeIds}
              colorFocus={colorFocus}
              templateId={templateId}
              deviceMode={isSimple ? 'desktop' : deviceMode}
              appearance={previewAppearance}
              aiCreations={effectiveAiCreations}
              useCustomLayout={effectiveUseCustomLayout}
              useFreeCanvas={effectiveUseFreeCanvas}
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
            activeIds={activeIds}
            onToggleBlock={toggleBlock}
            colorFocus={colorFocus}
            onChangeColorFocus={setColorFocus}
            aiCreations={aiCreations}
            aiFreedomSettings={aiFreedomSettings}
            previewAppearance={previewAppearance}
            useFreeCanvas={effectiveUseFreeCanvas}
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
        currentChatMessages={assistantMessages}
        currentAiCreations={effectiveAiCreations}
        currentUseCustomLayout={effectiveUseCustomLayout}
        currentUseFreeCanvas={effectiveUseFreeCanvas}
        onSaveFavorite={handleSaveFavorite}
        onLoadFavorite={handleLoadFavorite}
        onContinueChat={handleContinueFavoriteChat}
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
        aiCreations={effectiveAiCreations}
        useCustomLayout={effectiveUseCustomLayout}
        useFreeCanvas={effectiveUseFreeCanvas}
        onUpdateTopic={(nextTopic) =>
          setAiCreations((prev) => ({
            ...prev,
            topic: nextTopic.trim() || undefined,
            updatedAt: Date.now(),
          }))
        }
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          setSettingsFocusSection(null);
          setContinueToAssistantAfterSettings(false);
        }}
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
        onReplayPromo={() => {
          setSettingsOpen(false);
          setSettingsFocusSection(null);
          setContinueToAssistantAfterSettings(false);
          setPromoEnforceLock(false);
          setPromoOpen(true);
        }}
        fullScopeOnboarding={continueToAssistantAfterSettings}
        onContinueToAssistant={() => {
          setContinueToAssistantAfterSettings(false);
          setSettingsOpen(false);
          setSettingsFocusSection(null);
          setAssistantOpen(true);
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
            aiCreations={effectiveAiCreations}
            useCustomLayout={effectiveUseCustomLayout}
            useFreeCanvas={effectiveUseFreeCanvas}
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
        onOpenFreedomSettings={handleOpenFreedomSettings}
        activeFreeCanvas={activeFreeCanvasObj}
        aiCreationsSummary={aiCreationsSummaryText}
        variant={previewFullscreen ? 'drawer' : 'modal'}
        chatSessions={chatSessions}
        activeChatId={activeChatId}
        isCurrentChatFavorite={isCurrentChatFavorite}
        onToggleCurrentChatFavorite={handleToggleCurrentChatFavorite}
        onNewChat={handleNewChat}
        onLoadChatSession={handleLoadChatSession}
        onToggleChatSessionFavorite={handleToggleChatSessionFavorite}
        onDeleteChatSession={handleDeleteChatSession}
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
        onStartFullScope={() => {
          setAiFreedomSettings({
            allowFullCanvas: true,
            allowCustomLook: true,
            allowWebImages: true,
            allowCustomBlocks: true,
            persistLocally: true,
          });
          markPromoSeen();
          setPromoOpen(false);
          if (showModeChooser) {
            handleSelectMode(mode);
          }
          setContinueToAssistantAfterSettings(true);
          setSettingsFocusSection('api-key');
          setSettingsOpen(true);
        }}
      />
    </div>
  );
}
