import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  Check,
  Eye,
  GripVertical,
  History,
  KeyRound,
  Lightbulb,
  Loader2,
  Lock,
  Mic,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import { STYLE_BLOCKS, STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { STYLE_CATEGORIES } from '../data/categories';
import { DEMO_TEMPLATES } from '../data/templates';
import {
  AiAppAction,
  AiApprovalRequest,
  AiChatSession,
  AiFreeCanvas,
  AiFreedomSettings,
  AiMixSuggestion,
  AiWebsiteContext,
  AppearanceMode,
  AssistantMessage,
  ColorFocusState,
  DemoTemplateId,
  MissingBlockProposal,
  PreviewSnapshotPayload,
} from '../types/style';
import {
  AiProgressUpdate,
  AiRequestError,
  buildCompactAiPayload,
  DEFAULT_REFINE_PROMPT,
  detectPureAppearanceSwitch,
  isApiKeyErrorMessage,
  requestAiRecommendation,
} from '../utils/aiRecommend';
import {
  detectAffirmativeConsent,
  detectApiKeyPromptIntent,
  detectExistingFavoritesIntent,
  detectNeededFreedomUpgrade,
  formatAiActionLabel,
  FREEDOM_SETTING_LABELS,
  partitionActionsByConsent,
} from '../utils/aiControl';
import { captureCompactPreviewJpeg } from '../utils/exportImages';
import { splitChatSessions } from '../utils/chatHistory';
import {
  formatRecordingDuration,
  pickSupportedAudioMimeType,
  transcribeAudioPrompt,
} from '../utils/voiceInput';
import {
  clampPointToViewport,
  FloatingPoint,
  FULLSCREEN_AI_DRAWER_POS_KEY,
  loadFloatingPos,
  saveFloatingPos,
} from '../utils/floatingDrag';
import { applyAppearanceSwitch } from '../utils/styleEngine';

interface AiAssistantModalProps {
  open: boolean;
  onClose: () => void;
  activeIds: string[];
  colorFocus: ColorFocusState;
  templateId: DemoTemplateId;
  previewAppearance: AppearanceMode;
  messages: AssistantMessage[];
  onAddMessage: (msg: AssistantMessage) => void;
  onApplySuggestion: (
    suggestion: AiMixSuggestion,
    opts?: { suppressAutoSave?: boolean },
  ) => string | undefined;
  onRecordMissingBlocks: (
    blocks: MissingBlockProposal[],
    prompt: string,
  ) => { addedCount: number; incrementedCount: number };
  openBacklogCount: number;
  onOpenBacklog: () => void;
  userApiKey: string;
  hasServerKey: boolean;
  apiKeyChecked: boolean;
  onOpenApiKeySettings: () => void;
  freedomSettings: AiFreedomSettings;
  onOpenFreedomSettings?: () => void;
  activeFreeCanvas?: AiFreeCanvas | null;
  aiCreationsSummary: string;
  websiteContext: AiWebsiteContext;
  onExecuteActions?: (
    actions: AiAppAction[],
    opts?: { bypassFavoritesAccess?: boolean },
  ) => { executedLabels: string[]; errors: string[] };
  onGrantFreedomSettings?: (patch: Partial<AiFreedomSettings>) => void;
  onGrantFavoritesAccess?: () => void;
  onSetAutoSaveInChat?: (enabled: boolean) => void;
  onUpdateMessageApproval?: (messageId: string, status: 'approved' | 'rejected') => void;
  variant?: 'modal' | 'drawer';
  chatSessions?: AiChatSession[];
  activeChatId?: string | null;
  isCurrentChatFavorite?: boolean;
  onToggleCurrentChatFavorite?: () => void;
  onNewChat?: () => void;
  onLoadChatSession?: (sessionId: string) => void;
  onToggleChatSessionFavorite?: (sessionId: string) => void;
  onDeleteChatSession?: (sessionId: string) => void;
}

function getActivePreviewElement(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(
      '[data-testid="demo-preview-fullscreen"] [data-testid="demo-preview-canvas"]',
    ) ?? document.querySelector<HTMLElement>('[data-testid="demo-preview-canvas"]')
  );
}

async function safeCapturePreviewSnapshot(params: {
  activeIds: string[];
  colorFocus: ColorFocusState;
  appearance: AppearanceMode;
  templateId: DemoTemplateId;
}): Promise<PreviewSnapshotPayload | undefined> {
  try {
    const captured = await captureCompactPreviewJpeg({
      ...params,
      mode: 'advanced',
      previewElement: getActivePreviewElement(),
    });
    return {
      mimeType: captured.mimeType,
      data: captured.data,
    };
  } catch {
    return undefined;
  }
}

function waitForPreviewRepaint(delayMs = 360): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => resolve());
      });
    }, delayMs);
  });
}

function mergeUniqueMissingBlocks(
  first: MissingBlockProposal[],
  second: MissingBlockProposal[],
): MissingBlockProposal[] {
  const seen = new Set<string>();
  const merged: MissingBlockProposal[] = [];
  for (const item of [...first, ...second]) {
    const key = item.name.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  return merged;
}

const EXAMPLE_PROMPTS = [
  'Komplett freie Minecraft-Welt mit animiertem Himmel, interaktivem Crafting-Inventar & Wald-Bild',
  'Interaktiver Retro-Windows-95-Desktop mit anklickbaren Fenstern, Taskleiste & Start-Menü',
  'Futuristische Raumschiff-Kommandobrücke mit Radar-Animation, Schaltern & Sternenhimmel',
  'Ruhige Bäckerei-Webseite mit warmem Papier, Tagesangeboten & interaktivem Warenkorb',
];

/**
 * KI-Assistent für StyleMixer:
 * - Nutzt automatisch einen eigenen Gemini API-Key aus den Einstellungen (auch auf GitHub Pages)
 *   oder alternativ die Server-Route `/api/ai/recommend`
 * - Zeigt bei fehlendem oder falschem Key eine klare Fehlermeldung mit Direkt-Knopf zu den Einstellungen
 * - Baut den bestmöglichen Mix ausschließlich aus echten Katalog-IDs & sammelt Lücken in der Dev-Liste
 */
export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  open,
  onClose,
  activeIds,
  colorFocus,
  templateId,
  previewAppearance,
  messages,
  onAddMessage,
  onApplySuggestion,
  onRecordMissingBlocks,
  openBacklogCount,
  onOpenBacklog,
  userApiKey,
  hasServerKey,
  apiKeyChecked,
  onOpenApiKeySettings,
  freedomSettings,
  onOpenFreedomSettings,
  activeFreeCanvas = null,
  aiCreationsSummary,
  websiteContext,
  onExecuteActions,
  onGrantFreedomSettings,
  onGrantFavoritesAccess,
  onSetAutoSaveInChat,
  onUpdateMessageApproval,
  variant = 'modal',
  chatSessions = [],
  activeChatId = null,
  isCurrentChatFavorite = false,
  onToggleCurrentChatFavorite,
  onNewChat,
  onLoadChatSession,
  onToggleChatSessionFavorite,
  onDeleteChatSession,
}) => {
  const [input, setInput] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMode, setLoadingMode] = useState<'send' | 'refine'>('send');
  const [progress, setProgress] = useState<AiProgressUpdate>({
    percent: 0,
    label: '',
  });
  const [elapsedMs, setElapsedMs] = useState(0);
  const [drawerPos, setDrawerPos] = useState<FloatingPoint | null>(() =>
    loadFloatingPos(FULLSCREEN_AI_DRAWER_POS_KEY),
  );
  const [isDraggingDrawer, setIsDraggingDrawer] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const cancelVoiceRef = useRef(false);
  const recordTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const drawerWrapRef = useRef<HTMLDivElement | null>(null);
  const drawerDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
    height: number;
  } | null>(null);
  const maxProgressRef = useRef(0);
  const progressPhaseRef = useRef<'single' | 'pass1' | 'snapshot' | 'pass2'>('single');
  const phaseStartedAtRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages, loading]);

  const releaseVoiceResources = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
  };

  useEffect(() => {
    if (!open && voiceState === 'recording') {
      cancelVoiceRef.current = true;
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // bereits gestoppt
      }
      releaseVoiceResources();
      setVoiceState('idle');
      setRecordingSeconds(0);
    }
  }, [open, voiceState]);

  useEffect(() => {
    return () => {
      cancelVoiceRef.current = true;
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // bereits gestoppt
      }
      releaseVoiceResources();
    };
  }, []);

  const handleStartVoice = async () => {
    setVoiceError('');
    if (loading || voiceState !== 'idle') return;
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setVoiceError('Dein Browser unterstützt keine Mikrofon-Aufnahme.');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      setVoiceError('Dein Browser unterstützt die Audio-Aufnahme (MediaRecorder) nicht.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = pickSupportedAudioMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaStreamRef.current = stream;
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      cancelVoiceRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelVoiceRef.current;
        const mime = recorder.mimeType || preferredMime || 'audio/webm';
        const chunks = audioChunksRef.current.slice();
        releaseVoiceResources();

        if (wasCancelled || chunks.length === 0) {
          setVoiceState('idle');
          setRecordingSeconds(0);
          return;
        }

        const audioBlob = new Blob(chunks, { type: mime });
        setVoiceState('transcribing');
        setRecordingSeconds(0);

        const result = await transcribeAudioPrompt({
          blob: audioBlob,
          userApiKey,
        });

        setVoiceState('idle');
        if (!result.ok) {
          setVoiceError(result.error);
          return;
        }

        setInput((prev) => {
          const base = prev.trim();
          return base ? `${base} ${result.text}` : result.text;
        });
      };

      recorder.start();
      setRecordingSeconds(0);
      setVoiceState('recording');
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
    } catch (err) {
      releaseVoiceResources();
      setVoiceState('idle');
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setVoiceError(
        isDenied
          ? 'Mikrofon-Zugriff wurde abgelehnt. Bitte erlaube das Mikrofon im Browser.'
          : 'Mikrofon konnte nicht gestartet werden.',
      );
    }
  };

  const handleStopVoice = (cancel: boolean) => {
    cancelVoiceRef.current = cancel;
    try {
      mediaRecorderRef.current?.stop();
    } catch {
      releaseVoiceResources();
      setVoiceState('idle');
      setRecordingSeconds(0);
    }
  };

  useEffect(() => {
    if (!loading) {
      maxProgressRef.current = 0;
      progressPhaseRef.current = 'single';
      return;
    }
    const startedAt = Date.now();
    phaseStartedAtRef.current = startedAt;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setElapsedMs(now - startedAt);
      const phaseMs = now - phaseStartedAtRef.current;
      const phase = progressPhaseRef.current;

      let curvePct = 0;
      let label = '';

      if (phase === 'pass1') {
        curvePct = Math.min(44, Math.round(8 + 36 * (1 - Math.exp(-phaseMs / 1700))));
        label = `Schritt 1/2: Entwurf mit Vorschaubild wird erstellt …`;
      } else if (phase === 'snapshot') {
        curvePct = 50;
        label = 'Neues Vorschaubild wird aufgenommen …';
      } else if (phase === 'pass2') {
        curvePct = Math.min(94, Math.round(54 + 40 * (1 - Math.exp(-phaseMs / 1700))));
        label = 'Schritt 2/2: Neues Vorschaubild wird geprüft & verbessert …';
      } else {
        curvePct = Math.min(88, Math.round(14 + 74 * (1 - Math.exp(-phaseMs / 1800))));
        label =
          curvePct < 24
            ? 'Vorschaubild & Katalog werden vorbereitet …'
            : curvePct < 56
              ? `KI prüft Vorschaubild & ${STYLE_BLOCKS.length} Bausteine …`
              : 'Mix & fehlende Ideen werden zusammengestellt …';
      }

      if (curvePct > maxProgressRef.current) {
        maxProgressRef.current = curvePct;
        setProgress({ percent: curvePct, label });
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    if (!open || variant !== 'drawer') return;
    const clampCurrent = () => {
      const el = drawerWrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setDrawerPos((prev) => {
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
    clampCurrent();
    window.addEventListener('resize', clampCurrent);
    return () => window.removeEventListener('resize', clampCurrent);
  }, [open, variant]);

  if (!open) return null;

  const hasUserKey = userApiKey.trim().length > 0;
  const isMissingKey = apiKeyChecked && !hasUserKey && !hasServerKey;

  const handleApprovalDecision = (
    messageId: string,
    approval: AiApprovalRequest,
    decision: 'approved' | 'rejected',
  ) => {
    if (loading || approval.status !== 'pending') return;
    onUpdateMessageApproval?.(messageId, decision);

    if (decision === 'rejected') {
      onAddMessage({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: 'Alles klar, ich habe nichts an den geschützten Einstellungen oder Daten geändert.',
        createdAt: Date.now(),
      });
      return;
    }

    if (approval.kind === 'enable_freedom' && approval.proposedSettings) {
      const nextFreedom: AiFreedomSettings = {
        ...freedomSettings,
        ...approval.proposedSettings,
      };
      onGrantFreedomSettings?.(approval.proposedSettings);
      if (approval.resumePrompt) {
        void submitPrompt(approval.resumePrompt, 'send', {
          freedomOverride: nextFreedom,
          skipUserEcho: true,
        });
      } else {
        onAddMessage({
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: 'Die gewünschten kreativen Einstellungen sind jetzt aktiviert.',
          executedActions: ['Kreativ-Einstellungen angepasst'],
          createdAt: Date.now(),
        });
      }
      return;
    }

    if (approval.kind === 'favorites_access') {
      onGrantFavoritesAccess?.();
      if (approval.resumePrompt) {
        void submitPrompt(approval.resumePrompt, 'send', {
          favoritesAccessOverride: true,
          skipUserEcho: true,
        });
      } else if (approval.actions && approval.actions.length > 0 && onExecuteActions) {
        const res = onExecuteActions(approval.actions, { bypassFavoritesAccess: true });
        onAddMessage({
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text:
            res.errors.length > 0
              ? res.errors.join(' ')
              : 'Zugriff erlaubt – ich habe deinen Favoriten-Wunsch direkt ausgeführt.',
          executedActions: res.executedLabels,
          createdAt: Date.now(),
        });
      } else {
        onAddMessage({
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: 'Vielen Dank! Ich darf jetzt für diese Sitzung auf deine gespeicherten Favoriten zugreifen. Was möchtest du laden oder umbenennen?',
          createdAt: Date.now(),
        });
      }
      return;
    }

    if (approval.kind === 'confirm_actions' && approval.actions && onExecuteActions) {
      const res = onExecuteActions(approval.actions, { bypassFavoritesAccess: true });
      onAddMessage({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text:
          res.errors.length > 0
            ? res.errors.join(' ')
            : 'Bestätigt – ich habe den gewünschten Schritt ausgeführt.',
        executedActions: res.executedLabels,
        createdAt: Date.now(),
      });
    }
  };

  const submitPrompt = async (
    rawText: string,
    submitMode: 'send' | 'refine' = 'send',
    overrides?: {
      freedomOverride?: AiFreedomSettings;
      favoritesAccessOverride?: boolean;
      skipUserEcho?: boolean;
    },
  ) => {
    const prompt = rawText.trim();
    if (!prompt || loading) return;

    const pushProgress = (percent: number, label: string) => {
      const clamped = Math.max(0, Math.min(100, Math.round(percent)));
      if (clamped >= maxProgressRef.current) {
        maxProgressRef.current = clamped;
        setProgress({ percent: clamped, label });
      }
    };

    if (!overrides?.skipUserEcho) {
      setInput('');
      const userMsg: AssistantMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: prompt,
        createdAt: Date.now(),
      };
      onAddMessage(userMsg);
    }

    // 1. Strenger API-Key-Schutz: Für die KI komplett unsichtbar & nicht bearbeitbar
    if (detectApiKeyPromptIntent(prompt)) {
      onAddMessage({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: 'Auf deinen Gemini API-Key habe ich bewusst keinerlei Zugriff – er ist für mich komplett unsichtbar und geschützt. Du kannst ihn ausschließlich selbst oben rechts über die Einstellungen verwalten.',
        createdAt: Date.now(),
      });
      return;
    }

    // 2. Kurze Ja/Nein-Antwort per Sprache oder Text auf eine offene Rückfrage-Karte
    if (!overrides?.skipUserEcho) {
      const lastPendingMsg = [...messages]
        .reverse()
        .find((m) => m.role === 'assistant' && m.approvalRequest?.status === 'pending');
      if (lastPendingMsg?.approvalRequest) {
        const consent = detectAffirmativeConsent(prompt);
        if (consent === 'yes' || consent === 'no') {
          handleApprovalDecision(
            lastPendingMsg.id,
            lastPendingMsg.approvalRequest,
            consent === 'yes' ? 'approved' : 'rejected',
          );
          return;
        }
      }
    }

    const effectiveFreedom: AiFreedomSettings = overrides?.freedomOverride ?? freedomSettings;
    const effectiveFavoritesAccess =
      overrides?.favoritesAccessOverride ?? websiteContext.favoritesAccessGranted;

    // 3. Datenschutz-Gate vor dem Lesen/Wechseln/Umbenennen bestehender Favoriten
    if (!effectiveFavoritesAccess && detectExistingFavoritesIntent(prompt)) {
      const approval: AiApprovalRequest = {
        id: `apr-fav-${Date.now()}`,
        kind: 'favorites_access',
        title: 'Zugriff auf bestehende Favoriten erlauben?',
        description:
          'Aus Datenschutzgründen sehe ich deine gespeicherten Favoriten noch nicht. Darf ich für diese Sitzung darauf zugreifen, um deinen Wunsch auszuführen?',
        status: 'pending',
        resumePrompt: prompt,
      };
      onAddMessage({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: 'Bevor ich auf deine bereits gespeicherten Favoriten zugreife, brauche ich aus Datenschutzgründen kurz dein Einverständnis.',
        approvalRequest: approval,
        createdAt: Date.now(),
      });
      return;
    }

    // 4. Essentielle Einstellungen: Vorab fragen, bevor Freiheitsstufen hochgesetzt werden
    const neededFreedom = detectNeededFreedomUpgrade(prompt, effectiveFreedom);
    if (neededFreedom) {
      const labels = (Object.keys(neededFreedom) as (keyof AiFreedomSettings)[]).map(
        (k) => FREEDOM_SETTING_LABELS[k],
      );
      const approval: AiApprovalRequest = {
        id: `apr-freedom-${Date.now()}`,
        kind: 'enable_freedom',
        title: 'Kreative Einstellungen hochsetzen?',
        description: `Dafür müssen folgende Einstellungen aktiviert werden: ${labels.join('; ')}. Darf ich sie einschalten und danach direkt loslegen?`,
        status: 'pending',
        proposedSettings: neededFreedom,
        resumePrompt: prompt,
      };
      onAddMessage({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: 'Dafür müssten erst höhere Kreativ- bzw. Freiheitseinstellungen aktiviert werden. Möchtest du das erlauben?',
        approvalRequest: approval,
        createdAt: Date.now(),
      });
      return;
    }

    const effectiveWebsiteContext: AiWebsiteContext = {
      ...websiteContext,
      freedomSettings: effectiveFreedom,
      favoritesAccessGranted: effectiveFavoritesAccess,
      favoritesSummary: effectiveFavoritesAccess ? websiteContext.favoritesSummary : undefined,
    };

    const isRefine = submitMode === 'refine';
    setLoadingMode(submitMode);
    progressPhaseRef.current = isRefine ? 'pass1' : 'single';
    phaseStartedAtRef.current = Date.now();
    maxProgressRef.current = 4;
    setElapsedMs(0);
    setProgress({
      percent: 4,
      label: isRefine
        ? 'Schritt 1/2: Vorschaubild wird aufgenommen …'
        : 'Vorschaubild wird aufgenommen …',
    });
    setLoading(true);

    try {
      const { catalog, categories } = buildCompactAiPayload(STYLE_BLOCKS, STYLE_CATEGORIES);

      // Aktuelles Vorschaubild der Demo-Webseite erfassen (damit die KI immer sieht, wie es wirkt)
      const firstSnapshot = await safeCapturePreviewSnapshot({
        activeIds,
        colorFocus,
        appearance: previewAppearance,
        templateId,
      });

      const hasCreativePayload = (s: AiMixSuggestion) =>
        Boolean(
          s.selectedIds.length > 0 ||
            s.templateId ||
            s.appearance ||
            s.shellAppearance ||
            s.colorFocus ||
            s.freeCanvas ||
            s.customTheme ||
            s.customLayout ||
            (s.customBlocks && s.customBlocks.length > 0) ||
            (s.webImages && s.webImages.length > 0),
        );

      const pureModeSwitch = detectPureAppearanceSwitch(prompt);

      const initialCanvasContext = activeFreeCanvas
        ? {
            title: activeFreeCanvas.title,
            tabLabel: activeFreeCanvas.tabLabel,
            html: activeFreeCanvas.html.slice(0, 8000),
            css: activeFreeCanvas.css.slice(0, 6000),
            js: activeFreeCanvas.js?.slice(0, 4000),
          }
        : undefined;

      const firstSuggestion = await requestAiRecommendation(
        {
          prompt,
          catalog,
          categories,
          activeIds,
          currentTemplateId: templateId,
          currentAppearance: previewAppearance,
          previewImage: firstSnapshot,
          freedomSettings: {
            allowFullCanvas: effectiveFreedom.allowFullCanvas,
            allowCustomLook: effectiveFreedom.allowCustomLook,
            allowWebImages: effectiveFreedom.allowWebImages,
            allowCustomBlocks: effectiveFreedom.allowCustomBlocks,
          },
          activeCanvasContext: initialCanvasContext,
          aiCreationsSummary,
          websiteContext: effectiveWebsiteContext,
        },
        STYLE_BLOCKS_BY_ID,
        userApiKey,
        (update) => {
          if (isRefine) {
            const mapped = Math.min(48, Math.round((update.percent / 100) * 48));
            pushProgress(mapped, `Schritt 1/2: ${update.label}`);
          } else {
            pushProgress(update.percent, update.label);
          }
        },
      );

      const effectiveFirstSuggestion: AiMixSuggestion = pureModeSwitch
        ? {
            reply: firstSuggestion.reply,
            selectedIds: [],
            droppedInvalidIds: [],
            missingBlocks: [],
            appearance: pureModeSwitch.appearance ?? firstSuggestion.appearance,
            shellAppearance: pureModeSwitch.shellAppearance ?? firstSuggestion.shellAppearance,
          }
        : firstSuggestion;

      const finalizeSuggestion = (
        sug: AiMixSuggestion,
        meta: { usedPreviewImage: boolean; refinedWithPreview?: boolean },
      ) => {
        if (sug.missingBlocks.length > 0) {
          onRecordMissingBlocks(sug.missingBlocks, prompt);
        }

        const { immediateActions, approvalRequest } = partitionActionsByConsent({
          actions: sug.actions ?? [],
          incomingApproval: sug.approvalRequest ?? null,
          currentFreedom: effectiveFreedom,
          favoritesAccessGranted: effectiveFavoritesAccess,
          userPrompt: prompt,
        });

        let executedLabels: string[] = [];
        let actionErrors: string[] = [];
        if (immediateActions.length > 0 && onExecuteActions) {
          const actionResult = onExecuteActions(immediateActions, {
            bypassFavoritesAccess: effectiveFavoritesAccess,
          });
          executedLabels = actionResult.executedLabels;
          actionErrors = actionResult.errors;
        } else if (immediateActions.length > 0) {
          executedLabels = immediateActions.map(formatAiActionLabel);
        }

        let autoSavedFavoriteName: string | undefined;
        if (hasCreativePayload(sug) && approvalRequest?.kind !== 'enable_freedom') {
          autoSavedFavoriteName = onApplySuggestion(sug);
        }

        const finalText =
          actionErrors.length > 0 ? `${sug.reply}\n\n${actionErrors.join(' ')}` : sug.reply;

        onAddMessage({
          id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: finalText,
          suggestion: sug,
          approvalRequest: approvalRequest ?? undefined,
          executedActions: executedLabels.length > 0 ? executedLabels : undefined,
          autoSavedFavoriteName,
          usedPreviewImage: meta.usedPreviewImage,
          refinedWithPreview: meta.refinedWithPreview,
          createdAt: Date.now(),
        });
      };

      if (!isRefine || pureModeSwitch) {
        finalizeSuggestion(effectiveFirstSuggestion, {
          usedPreviewImage: Boolean(firstSnapshot),
        });
        return;
      }

      // Durchlauf 1 live anwenden, damit das neue Design gerendert und fotografiert werden kann
      if (hasCreativePayload(firstSuggestion)) {
        onApplySuggestion(firstSuggestion, { suppressAutoSave: true });
      }

      const nextAppearance: AppearanceMode =
        firstSuggestion.appearance === 'light' || firstSuggestion.appearance === 'dark'
          ? firstSuggestion.appearance
          : previewAppearance;
      const nextTemplateId: DemoTemplateId = firstSuggestion.templateId ?? templateId;
      const nextColorFocus: ColorFocusState = firstSuggestion.colorFocus ?? colorFocus;
      const nextIds =
        firstSuggestion.selectedIds.length > 0
          ? (() => {
              const cleaned = applyAppearanceSwitch(firstSuggestion.selectedIds, nextAppearance);
              return cleaned.length > 0 ? cleaned : firstSuggestion.selectedIds;
            })()
          : activeIds;

      progressPhaseRef.current = 'snapshot';
      phaseStartedAtRef.current = Date.now();
      pushProgress(50, 'Neues Vorschaubild wird aufgenommen …');
      await waitForPreviewRepaint(360);

      const secondSnapshot = await safeCapturePreviewSnapshot({
        activeIds: nextIds,
        colorFocus: nextColorFocus,
        appearance: nextAppearance,
        templateId: nextTemplateId,
      });

      progressPhaseRef.current = 'pass2';
      phaseStartedAtRef.current = Date.now();
      pushProgress(54, 'Schritt 2/2: Neues Vorschaubild wird geprüft & verbessert …');

      const refineCanvas = firstSuggestion.freeCanvas ?? activeFreeCanvas ?? null;
      const refineCanvasContext = refineCanvas
        ? {
            title: refineCanvas.title,
            tabLabel: refineCanvas.tabLabel,
            html: refineCanvas.html.slice(0, 8000),
            css: refineCanvas.css.slice(0, 6000),
            js: refineCanvas.js?.slice(0, 4000),
          }
        : undefined;

      const refinePrompt = `${DEFAULT_REFINE_PROMPT} Ursprünglicher Wunsch: „${prompt}“`;
      const secondSuggestion = await requestAiRecommendation(
        {
          prompt: refinePrompt,
          catalog,
          categories,
          activeIds: nextIds,
          currentTemplateId: nextTemplateId,
          currentAppearance: nextAppearance,
          previewImage: secondSnapshot,
          isRefinementPass: true,
          freedomSettings: {
            allowFullCanvas: effectiveFreedom.allowFullCanvas,
            allowCustomLook: effectiveFreedom.allowCustomLook,
            allowWebImages: effectiveFreedom.allowWebImages,
            allowCustomBlocks: effectiveFreedom.allowCustomBlocks,
          },
          activeCanvasContext: refineCanvasContext,
          aiCreationsSummary,
          websiteContext: effectiveWebsiteContext,
        },
        STYLE_BLOCKS_BY_ID,
        userApiKey,
        (update) => {
          const mapped = Math.min(99, 54 + Math.round((update.percent / 100) * 44));
          pushProgress(mapped, `Schritt 2/2: ${update.label}`);
        },
      );

      const mergedMissing = mergeUniqueMissingBlocks(
        firstSuggestion.missingBlocks,
        secondSuggestion.missingBlocks,
      );
      const finalSuggestion: AiMixSuggestion = {
        ...secondSuggestion,
        freeCanvas: secondSuggestion.freeCanvas ?? firstSuggestion.freeCanvas,
        useFreeCanvas: Boolean(secondSuggestion.freeCanvas ?? firstSuggestion.freeCanvas),
        customTheme: secondSuggestion.customTheme ?? firstSuggestion.customTheme,
        customLayout: secondSuggestion.customLayout ?? firstSuggestion.customLayout,
        customBlocks:
          secondSuggestion.customBlocks && secondSuggestion.customBlocks.length > 0
            ? secondSuggestion.customBlocks
            : firstSuggestion.customBlocks,
        webImages:
          secondSuggestion.webImages && secondSuggestion.webImages.length > 0
            ? secondSuggestion.webImages
            : firstSuggestion.webImages,
        missingBlocks: mergedMissing,
        actions: secondSuggestion.actions ?? firstSuggestion.actions,
        approvalRequest: secondSuggestion.approvalRequest ?? firstSuggestion.approvalRequest,
        droppedInvalidIds: [
          ...new Set([
            ...firstSuggestion.droppedInvalidIds,
            ...secondSuggestion.droppedInvalidIds,
          ]),
        ],
      };

      pushProgress(100, 'Fertig!');

      finalizeSuggestion(finalSuggestion, {
        usedPreviewImage: Boolean(firstSnapshot || secondSnapshot),
        refinedWithPreview: true,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Die Verbindung zum KI-Assistenten konnte nicht hergestellt werden.';
      const needsApiKey =
        err instanceof AiRequestError ? err.needsApiKey : isApiKeyErrorMessage(message);
      onAddMessage({
        id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: message,
        isError: true,
        needsApiKey,
        createdAt: Date.now(),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPrompt(input, 'send');
  };

  const isDrawer = variant === 'drawer';

  const handleDrawerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawer) return;
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select')) return;
    const el = drawerWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    drawerDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      width: rect.width,
      height: rect.height,
    };
    setIsDraggingDrawer(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // synthetischer oder bereits beendeter Pointer
    }
  };

  const handleDrawerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = drawerDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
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
    setDrawerPos(next);
  };

  const handleDrawerPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = drawerDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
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
    setDrawerPos(next);
    saveFloatingPos(FULLSCREEN_AI_DRAWER_POS_KEY, next);
    drawerDragRef.current = null;
    setIsDraggingDrawer(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // bereits freigegeben
    }
  };

  const panelContent = (
    <div
      role={isDrawer ? 'region' : undefined}
      aria-label={isDrawer ? 'KI-Assistent' : undefined}
      data-testid={isDrawer ? 'ai-assistant-drawer' : 'ai-assistant-modal'}
      className={
        isDrawer
          ? 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/90 dark:border-white/15 shadow-[0_20px_60px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.75)] w-[min(420px,calc(100vw-1rem))] h-[min(560px,calc(100vh-6rem))] flex flex-col overflow-hidden'
          : 'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden'
      }
    >
        {/* Kopfzeile (im Vollbild-Drawer zum Verschieben greifbar) */}
        <div
          data-testid={isDrawer ? 'ai-drawer-drag-handle' : undefined}
          onPointerDown={isDrawer ? handleDrawerPointerDown : undefined}
          onPointerMove={isDrawer ? handleDrawerPointerMove : undefined}
          onPointerUp={isDrawer ? handleDrawerPointerEnd : undefined}
          onPointerCancel={isDrawer ? handleDrawerPointerEnd : undefined}
          title={isDrawer ? 'Ziehen, um das KI-Fenster zu verschieben' : undefined}
          className={`flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200/80 dark:border-white/10 ${
            isDrawer
              ? `select-none touch-none ${isDraggingDrawer ? 'cursor-grabbing' : 'cursor-grab'}`
              : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {isDrawer && (
              <GripVertical
                className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 -ml-1"
                aria-hidden="true"
              />
            )}
            <span
              className="w-8 h-8 rounded-xl sm-rgb-btn-primary flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc] leading-tight">
                KI-Assistent
              </h2>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5 truncate">
                Immer im vollen Modus: durchsucht alle {STYLE_BLOCKS.length} Bausteine &amp; sammelt Ideen.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && onToggleCurrentChatFavorite && (
              <button
                type="button"
                onClick={onToggleCurrentChatFavorite}
                aria-pressed={isCurrentChatFavorite}
                aria-label={isCurrentChatFavorite ? 'Chat aus Favoriten entfernen' : 'Chat als Favorit speichern'}
                title={isCurrentChatFavorite ? 'Als Favorit gespeichert (Klick zum Entfernen)' : 'Aktuellen KI-Chat als Favorit merken'}
                data-testid="assistant-favorite-chat-btn"
                className={`w-8 h-8 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
                  isCurrentChatFavorite
                    ? 'border-amber-400/70 bg-amber-400/20 text-amber-500 dark:text-amber-300'
                    : 'border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-slate-500 dark:text-slate-300 hover:border-amber-400/50 hover:text-amber-500'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isCurrentChatFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              aria-pressed={showHistory}
              title="Gespeicherte KI-Chats (Favoriten & letzte 10)"
              data-testid="assistant-history-toggle-btn"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                showHistory
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-800/75 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50'
              }`}
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Chats</span>
              {chatSessions.length > 0 && (
                <span className="font-mono-ui text-[10px] opacity-80">({chatSessions.length})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBacklog();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Dev-Liste</span>
              <span>({openBacklogCount})</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="KI-Assistent schließen"
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Fehlermeldung bei fehlendem API-Key */}
        {isMissingKey && (
          <div
            role="alert"
            data-testid="assistant-missing-key-banner"
            className="mx-5 mt-4 p-3.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 text-rose-900 dark:text-rose-100 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <KeyRound className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-bold">Kein API-Key vorhanden</p>
                <p className="text-rose-800 dark:text-rose-200 leading-relaxed">
                  Um den KI-Assistenten (z.&nbsp;B. auf GitHub Pages) zu nutzen, hinterlege bitte deinen eigenen Gemini API-Key in den Einstellungen.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenApiKeySettings}
              data-testid="assistant-goto-settings-btn"
              className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              Zu den Einstellungen
            </button>
          </div>
        )}

        {/* Chat-Verlauf (inkl. umschaltbarer Liste mit allen Favoriten + letzten 10 KI-Chats) */}
        {showHistory ? (
          <div
            data-testid="assistant-chat-history-panel"
            className="flex-1 overflow-y-auto px-5 py-4 space-y-4 sm-scroll min-h-[260px]"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-white/10">
              <div>
                <h3 className="text-sm font-bold text-[#0f172a] dark:text-[#f8fafc]">
                  Gespeicherte KI-Chats
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-[#94a3b8]">
                  Alle Favoriten bleiben dauerhaft erhalten · zusätzlich die letzten 10 Chats lokal gespeichert.
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onNewChat && (
                  <button
                    type="button"
                    onClick={() => {
                      onNewChat();
                      setShowHistory(false);
                    }}
                    data-testid="assistant-new-chat-btn"
                    className="sm-rgb-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Neuer Chat
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="px-2.5 py-1.5 text-[11px] font-medium rounded-xl border border-slate-200/80 dark:border-white/15 bg-white/80 dark:bg-slate-800/75 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Zurück
                </button>
              </div>
            </div>

            {(() => {
              const { favoriteChats, recentChats } = splitChatSessions(chatSessions, 10);
              const renderSessionRow = (session: AiChatSession) => {
                const isActive = session.id === activeChatId;
                return (
                  <div
                    key={session.id}
                    data-testid={`chat-history-item-${session.id}`}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                      isActive
                        ? 'border-cyan-500/60 bg-cyan-500/10'
                        : 'border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/45 hover:border-cyan-500/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onLoadChatSession?.(session.id);
                        setShowHistory(false);
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] truncate">
                          {session.title}
                        </span>
                        {session.topic && session.topic !== session.title && (
                          <span className="px-1.5 py-0.5 rounded bg-violet-500/12 text-[10px] font-medium text-violet-700 dark:text-violet-300">
                            {session.topic}
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {session.messages.length} Nachricht{session.messages.length === 1 ? '' : 'en'} ·{' '}
                        {new Date(session.updatedAt).toLocaleString('de-DE', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {isActive ? ' · aktuell offen' : ''}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {onToggleChatSessionFavorite && (
                        <button
                          type="button"
                          onClick={() => onToggleChatSessionFavorite(session.id)}
                          aria-label={session.isFavorite ? 'Aus Favoriten entfernen' : 'Als Favorit markieren'}
                          title={session.isFavorite ? 'Als Favorit gespeichert' : 'Als Favorit markieren'}
                          className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                            session.isFavorite
                              ? 'text-amber-500 dark:text-amber-300 bg-amber-400/15'
                              : 'text-slate-400 hover:text-amber-500 hover:bg-amber-400/10'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${session.isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
                        </button>
                      )}
                      {onDeleteChatSession && (
                        <button
                          type="button"
                          onClick={() => onDeleteChatSession(session.id)}
                          aria-label={`Chat ${session.title} löschen`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              };

              if (favoriteChats.length === 0 && recentChats.length === 0) {
                return (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-10">
                    Noch keine gespeicherten KI-Chats vorhanden. Sobald du etwas schreibst, wird der Verlauf automatisch lokal gesichert.
                  </p>
                );
              }

              return (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-300">
                      <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Favoriten-Chats ({favoriteChats.length})</span>
                    </div>
                    {favoriteChats.length === 0 ? (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Noch keine Chats als Favorit markiert. Tippe auf den Stern bei einem Chat oder speichere eine Webseite als Favorit.
                      </p>
                    ) : (
                      <div className="space-y-1.5">{favoriteChats.map(renderSessionRow)}</div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      <History className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Letzte KI-Chats ({recentChats.length} / 10)</span>
                    </div>
                    {recentChats.length === 0 ? (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Keine weiteren aktuellen Chats.
                      </p>
                    ) : (
                      <div className="space-y-1.5">{recentChats.map(renderSessionRow)}</div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        ) : (
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4 sm-scroll min-h-[260px]"
        >
          {messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="text-center max-w-md mx-auto">
                <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                  Beschreib mir deinen Wunsch-Look!
                </p>
                <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-1 leading-relaxed">
                  Ich wähle die passenden Bausteine aus dem gesamten Katalog direkt für dich aus. Fehlt etwas (z.&nbsp;B. ein neues Sticker-Set oder ein Effekt), merke ich es automatisch in der Dev-Liste vor.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {EXAMPLE_PROMPTS.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => submitPrompt(example)}
                    className="text-left p-3 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-slate-950/50 hover:border-cyan-500/60 dark:hover:border-cyan-400/60 text-xs text-slate-700 dark:text-slate-200 transition-all flex items-start justify-between gap-2 cursor-pointer"
                  >
                    <span className="leading-snug">{example}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-cyan-500 shrink-0 mt-0.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-sm sm-rgb-btn-primary text-xs font-medium leading-relaxed shadow-xs">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              if (msg.isError) {
                const showSettingsButton = msg.needsApiKey || isApiKeyErrorMessage(msg.text);
                return (
                  <div
                    key={msg.id}
                    role="alert"
                    data-testid="assistant-error-message"
                    className="p-3.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs flex flex-col gap-2.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" aria-hidden="true" />
                      <span className="leading-relaxed">{msg.text}</span>
                    </div>
                    {showSettingsButton && (
                      <div>
                        <button
                          type="button"
                          onClick={onOpenApiKeySettings}
                          data-testid="assistant-error-goto-settings-btn"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                          Zu den Einstellungen
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              const sug = msg.suggestion;
              return (
                <div key={msg.id} className="flex flex-col gap-2 max-w-[94%]">
                  <div className="p-3.5 rounded-2xl rounded-bl-sm border border-slate-200/90 dark:border-white/15 bg-slate-50/90 dark:bg-slate-950/65 text-xs text-[#0f172a] dark:text-[#f8fafc] leading-relaxed space-y-3">
                    <p>{msg.text}</p>

                    {sug &&
                      (sug.selectedIds.length > 0 ||
                        sug.templateId ||
                        sug.appearance ||
                        sug.shellAppearance ||
                        sug.colorFocus ||
                        sug.freeCanvas ||
                        sug.customTheme ||
                        sug.customLayout ||
                        (sug.customBlocks && sug.customBlocks.length > 0) ||
                        (sug.webImages && sug.webImages.length > 0)) && (
                      <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-400">
                              <Wand2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              {sug.freeCanvas
                                ? `Voll-Freiheit angewendet · ${sug.freeCanvas.tabLabel}${sug.appearance ? ` · Demo ${sug.appearance === 'dark' ? 'Dunkel' : 'Hell'}` : ''}`
                                : sug.selectedIds.length === 0 &&
                                    !sug.templateId &&
                                    !sug.customTheme &&
                                    !sug.customLayout &&
                                    (sug.appearance || sug.shellAppearance)
                                  ? `Einstellung umgeschaltet${sug.appearance ? ` · Demo ${sug.appearance === 'dark' ? 'Dunkel' : 'Hell'}` : ''}${sug.shellAppearance ? ` · App ${sug.shellAppearance === 'dark' ? 'Dunkel' : 'Hell'}` : ''}`
                                  : `Mix angewendet (${sug.selectedIds.length} Bausteine${sug.templateId ? ` · ${DEMO_TEMPLATES[sug.templateId].label}` : ''}${sug.appearance ? ` · Demo ${sug.appearance === 'dark' ? 'Dunkel' : 'Hell'}` : ''}${sug.shellAppearance ? ` · App ${sug.shellAppearance === 'dark' ? 'Dunkel' : 'Hell'}` : ''})`}
                            </span>
                            {msg.refinedWithPreview ? (
                              <span
                                data-testid="assistant-refined-badge"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-500/30 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
                              >
                                <Eye className="w-3 h-3 shrink-0" aria-hidden="true" />
                                Mit Vorschaubild verbessert
                              </span>
                            ) : msg.usedPreviewImage ? (
                              <span
                                data-testid="assistant-preview-badge"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-200/75 dark:bg-slate-800/80 border border-slate-300/70 dark:border-white/10 text-[10px] font-medium text-slate-600 dark:text-slate-300"
                              >
                                <Eye className="w-3 h-3 shrink-0" aria-hidden="true" />
                                Mit Vorschaubild
                              </span>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={() => onApplySuggestion(sug)}
                            className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                          >
                            Erneut anwenden
                          </button>
                        </div>
                        {sug.selectedIds.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {sug.selectedIds.map((id) => {
                              const b = STYLE_BLOCKS_BY_ID[id];
                              if (!b) return null;
                              return (
                                <span
                                  key={id}
                                  className="px-2 py-0.5 rounded-md bg-white/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 text-[10.5px] font-medium text-slate-700 dark:text-slate-200"
                                >
                                  {b.name}
                                </span>
                              );
                            })}
                          </div>
                        )}
                        {(sug.freeCanvas ||
                          sug.customTheme ||
                          sug.customLayout ||
                          (sug.customBlocks && sug.customBlocks.length > 0) ||
                          (sug.webImages && sug.webImages.length > 0)) && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {sug.freeCanvas && (
                              <span className="px-2 py-0.5 rounded-md bg-fuchsia-500/15 border border-fuchsia-500/35 text-[10.5px] font-semibold text-fuchsia-700 dark:text-fuchsia-300">
                                ✦ Frei: {sug.freeCanvas.title}
                                {sug.freeCanvas.features.length > 0
                                  ? ` (${sug.freeCanvas.features.slice(0, 3).join(', ')})`
                                  : ''}
                              </span>
                            )}
                            {sug.customTheme && (
                              <span className="px-2 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/30 text-[10.5px] font-semibold text-violet-700 dark:text-violet-300">
                                Look: {sug.customTheme.name}
                              </span>
                            )}
                            {sug.customLayout && (
                              <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-[10.5px] font-semibold text-cyan-700 dark:text-cyan-300">
                                KI-Aufbau: {sug.customLayout.tabLabel}
                              </span>
                            )}
                            {sug.customBlocks && sug.customBlocks.length > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                                +{sug.customBlocks.length} KI-Bausteine
                              </span>
                            )}
                            {sug.webImages && sug.webImages.length > 0 && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                                +{sug.webImages.length} Web-Bilder
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Ausgeführte Webseiten-Steuerung & Auto-Speichern */}
                    {((msg.executedActions && msg.executedActions.length > 0) ||
                      msg.autoSavedFavoriteName) && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.executedActions?.map((label, idx) => (
                          <span
                            key={`${label}-${idx}`}
                            data-testid="assistant-executed-action-badge"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/12 border border-cyan-500/30 text-[10.5px] font-semibold text-cyan-800 dark:text-cyan-300"
                          >
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                            {label}
                          </span>
                        ))}
                        {msg.autoSavedFavoriteName && (
                          <span
                            data-testid="assistant-autosaved-badge"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/12 border border-emerald-500/30 text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300"
                          >
                            <BookmarkCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                            Auto-gespeichert: {msg.autoSavedFavoriteName}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Rückfrage-Karte für essentielle Einstellungen, Datenschutz (Favoriten) & Lösch-Aktionen */}
                    {msg.approvalRequest && (
                      <div
                        data-testid="assistant-approval-card"
                        className={`p-3 rounded-xl border space-y-2.5 ${
                          msg.approvalRequest.status === 'approved'
                            ? 'border-emerald-500/35 bg-emerald-500/10'
                            : msg.approvalRequest.status === 'rejected'
                              ? 'border-slate-300/80 dark:border-white/15 bg-slate-200/45 dark:bg-slate-900/50'
                              : 'border-amber-500/45 bg-amber-500/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <ShieldCheck
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                msg.approvalRequest.status === 'approved'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : msg.approvalRequest.status === 'rejected'
                                    ? 'text-slate-500'
                                    : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0 space-y-1">
                              <p className="font-bold text-xs text-[#0f172a] dark:text-[#f8fafc]">
                                {msg.approvalRequest.title}
                              </p>
                              <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                                {msg.approvalRequest.description}
                              </p>
                            </div>
                          </div>
                        </div>

                        {msg.approvalRequest.proposedSettings && (
                          <ul className="space-y-1 pl-6 list-disc text-[11px] text-slate-700 dark:text-slate-200">
                            {(
                              Object.keys(msg.approvalRequest.proposedSettings) as (keyof AiFreedomSettings)[]
                            ).map((key) => (
                              <li key={key}>{FREEDOM_SETTING_LABELS[key]}</li>
                            ))}
                          </ul>
                        )}

                        {msg.approvalRequest.status === 'pending' ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleApprovalDecision(msg.id, msg.approvalRequest!, 'approved')
                                }
                                data-testid="assistant-approve-btn"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Erlauben &amp; Fortfahren
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleApprovalDecision(msg.id, msg.approvalRequest!, 'rejected')
                                }
                                data-testid="assistant-reject-btn"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300/90 dark:border-white/15 bg-white/80 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 text-[11px] font-medium transition-colors cursor-pointer"
                              >
                                Ablehnen
                              </button>
                            </div>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              Oder per Chat/Sprache „Ja“ / „Nein“ antworten
                            </span>
                          </div>
                        ) : (
                          <p
                            data-testid="assistant-approval-status"
                            className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                              msg.approvalRequest.status === 'approved'
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {msg.approvalRequest.status === 'approved' ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Erlaubt &amp; ausgeführt
                              </>
                            ) : (
                              <>
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                                Abgelehnt
                              </>
                            )}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Separat erkannte fehlende Bausteine */}
                    {sug && sug.missingBlocks.length > 0 && (
                      <div
                        data-testid="assistant-missing-blocks"
                        className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                            Auf deine Ideen-Liste gesetzt ({sug.missingBlocks.length}):
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenBacklog();
                            }}
                            className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 underline cursor-pointer"
                          >
                            Dev-Liste öffnen
                          </button>
                        </div>
                        <ul className="space-y-1.5">
                          {sug.missingBlocks.map((mb, idx) => (
                            <li
                              key={`${mb.name}-${idx}`}
                              className="text-[11px] text-amber-950 dark:text-amber-100 leading-snug"
                            >
                              <span className="font-bold">{mb.name}</span>{' '}
                              <span className="text-amber-800/80 dark:text-amber-300/80">
                                ({mb.category}/{mb.subgroup})
                              </span>
                              : {mb.description}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div
              data-testid="assistant-progress-card"
              className="w-full max-w-md p-3.5 rounded-2xl border border-cyan-500/30 dark:border-cyan-400/25 bg-slate-50/90 dark:bg-slate-950/70 space-y-2 shadow-xs"
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-[#0f172a] dark:text-[#f8fafc] min-w-0">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500 shrink-0" aria-hidden="true" />
                  <span className="truncate">{progress.label || `Prüfe alle ${STYLE_BLOCKS.length} Bausteine …`}</span>
                </span>
                <span className="font-mono-ui text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 whitespace-nowrap shrink-0">
                  {progress.percent}&nbsp;%
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Fortschritt der KI-Analyse"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percent}
                data-testid="assistant-progress-bar"
                className="w-full h-2 rounded-full bg-slate-200/90 dark:bg-slate-800/90 overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-violet-500 to-pink-500 transition-[width] duration-200 ease-out"
                  style={{ width: `${Math.max(4, Math.min(100, progress.percent))}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-[#94a3b8]">
                <span>
                  {loadingMode === 'refine'
                    ? '2-Stufen-Prüfung mit Vorschaubild aktiv'
                    : 'Kompakt-Modus mit Vorschaubild aktiv'}
                </span>
                <span className="font-mono-ui whitespace-nowrap">
                  {(elapsedMs / 1000).toFixed(1).replace('.', ',')}&nbsp;s
                </span>
              </div>
            </div>
          )}
        </div>
        )}

        {/* Eingabezeile + Statusleiste für Freiheit, Auto-Speichern im Chat & Datenschutz */}
        <div className="border-t border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/45">
          <div className="px-3.5 sm:px-4 pt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-[#94a3b8]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-fuchsia-500 shrink-0" aria-hidden="true" />
                <span>
                  Voll-Freiheit:{' '}
                  <strong className={freedomSettings.allowFullCanvas ? 'text-fuchsia-700 dark:text-fuchsia-300' : 'text-slate-600 dark:text-slate-300'}>
                    {freedomSettings.allowFullCanvas ? 'AN' : 'AUS'}
                  </strong>
                </span>
                {onOpenFreedomSettings && (
                  <button
                    type="button"
                    onClick={onOpenFreedomSettings}
                    data-testid="assistant-goto-freedom-settings-btn"
                    className="underline hover:text-cyan-600 dark:hover:text-cyan-400 cursor-pointer"
                  >
                    ändern
                  </button>
                )}
              </span>

              {onSetAutoSaveInChat && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={websiteContext.autoSaveInChat}
                  onClick={() => onSetAutoSaveInChat(!websiteContext.autoSaveInChat)}
                  data-testid="assistant-autosave-toggle"
                  title="Speichert neue KI-Entwürfe automatisch als Favorit im Chat"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                    websiteContext.autoSaveInChat
                      ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-semibold'
                      : 'border-slate-300/80 dark:border-white/15 bg-white/70 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50'
                  }`}
                >
                  <BookmarkCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Auto-Speichern: {websiteContext.autoSaveInChat ? 'AN' : 'AUS'}</span>
                </button>
              )}

              <span
                data-testid="assistant-privacy-status"
                title={
                  websiteContext.favoritesAccessGranted
                    ? 'KI darf in dieser Sitzung bestehende Favoriten sehen & laden'
                    : 'KI hat aus Datenschutzgründen keinen Zugriff auf bestehende Favoriten (fragt vorher nach)'
                }
                className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400"
              >
                {websiteContext.favoritesAccessGranted ? (
                  <Unlock className="w-3 h-3 text-amber-500 shrink-0" aria-hidden="true" />
                ) : (
                  <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                )}
                <span>
                  Favoriten: {websiteContext.favoritesAccessGranted ? 'Freigegeben' : 'Geschützt'}
                </span>
              </span>
            </div>

            {activeFreeCanvas && (
              <span className="truncate">
                Bearbeitet: <strong className="text-slate-700 dark:text-slate-200">{activeFreeCanvas.tabLabel}</strong>
              </span>
            )}
          </div>
          {/* Statusleiste für Spracheingabe (Aufnahme / Bereinigung ohne Füllwörter) */}
          {voiceState === 'recording' && (
            <div
              data-testid="voice-recording-bar"
              className="mx-3.5 sm:mx-4 mt-2 px-3 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 flex items-center justify-between gap-2 text-xs"
            >
              <span className="inline-flex items-center gap-2 text-rose-700 dark:text-rose-200 font-semibold min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" aria-hidden="true" />
                <span className="truncate">Aufnahme läuft · {formatRecordingDuration(recordingSeconds)}</span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleStopVoice(true)}
                  className="px-2 py-1 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={() => handleStopVoice(false)}
                  data-testid="voice-finish-btn"
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  Fertig
                </button>
              </div>
            </div>
          )}

          {voiceState === 'transcribing' && (
            <div
              data-testid="voice-transcribing-bar"
              className="mx-3.5 sm:mx-4 mt-2 px-3 py-2 rounded-xl border border-cyan-500/35 bg-cyan-500/10 flex items-center gap-2 text-xs text-cyan-800 dark:text-cyan-200 font-medium"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              <span>Sprache wird erkannt &amp; Füllwörter („äh“, „ähm“) werden bereinigt …</span>
            </div>
          )}

          {voiceError && voiceState === 'idle' && (
            <div
              role="alert"
              className="mx-3.5 sm:mx-4 mt-2 px-3 py-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 flex items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-200"
            >
              <span className="truncate">{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError('')}
                aria-label="Hinweis schließen"
                className="p-0.5 hover:bg-black/10 dark:hover:bg-white/10 rounded cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center gap-1.5 sm:gap-2"
          >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              freedomSettings.allowFullCanvas
                ? 'Beschreib ALLES, was die KI frei bauen soll (z. B. Minecraft-Welt, Mini-Game, Shop) …'
                : 'z. B. Cozy Café mit Dampf-Animation, Kreidetafel & Kaffee-Stickern …'
            }
            aria-label="Design-Wunsch eingeben"
            disabled={loading || voiceState === 'transcribing'}
            className="min-w-0 flex-1 h-10 px-3 sm:px-3.5 text-xs rounded-xl border border-slate-200/90 dark:border-white/15 bg-white/90 dark:bg-slate-900/90 text-[#0f172a] dark:text-[#f8fafc] placeholder:text-slate-400 dark:placeholder:text-[#94a3b8] focus:border-cyan-500 dark:focus:border-cyan-400 outline-none transition-colors disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => {
              if (voiceState === 'recording') {
                handleStopVoice(false);
              } else {
                void handleStartVoice();
              }
            }}
            disabled={loading || voiceState === 'transcribing'}
            data-testid="assistant-voice-btn"
            aria-label={voiceState === 'recording' ? 'Aufnahme beenden und bereinigten Text einfügen' : 'Spracheingabe starten (ohne äh/ähm)'}
            title={
              voiceState === 'recording'
                ? 'Klicken zum Beenden & Einfügen'
                : 'Spracheingabe: Erst sprechen, danach wird der bereinigte Text eingefügt'
            }
            className={`h-10 w-10 rounded-xl border inline-flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${
              voiceState === 'recording'
                ? 'bg-rose-600 border-rose-500 text-white shadow-[0_0_16px_rgba(225,29,72,0.5)]'
                : 'border-slate-200/90 dark:border-white/15 bg-white/85 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:border-cyan-500/60 dark:hover:border-cyan-400/60 hover:text-cyan-600 dark:hover:text-cyan-300'
            }`}
          >
            {voiceState === 'transcribing' ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : voiceState === 'recording' ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Mic className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => submitPrompt(input, 'refine')}
            disabled={loading || !input.trim() || voiceState !== 'idle'}
            data-testid="assistant-refine-btn"
            aria-label="Verbessern: Entwurf erstellen und mit Vorschaubild automatisch verfeinern"
            title="Verbessern (sendet Entwurf + zweites Vorschaubild zur automatischen Verfeinerung)"
            className={`h-10 ${isDrawer ? 'w-10 px-0 justify-center' : 'w-10 sm:w-auto px-0 sm:px-3 justify-center'} rounded-xl border border-violet-500/35 dark:border-violet-400/35 bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-45 disabled:pointer-events-none`}
          >
            <Wand2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isDrawer && <span className="hidden sm:inline">Verbessern</span>}
          </button>
          <button
            type="submit"
            disabled={loading || !input.trim() || voiceState !== 'idle'}
            data-testid="assistant-send-btn"
            aria-label="Mix bauen"
            className={`sm-rgb-btn-primary h-10 ${isDrawer ? 'w-10 px-0 justify-center' : 'px-3 sm:px-4'} rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-45 disabled:pointer-events-none`}
          >
            <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {!isDrawer && <span className="hidden sm:inline">Mix bauen</span>}
          </button>
          </form>
        </div>
      </div>
  );

  if (isDrawer) {
    return (
      <div
        ref={drawerWrapRef}
        style={
          drawerPos
            ? { left: `${drawerPos.x}px`, top: `${drawerPos.y}px` }
            : { right: '16px', bottom: '80px' }
        }
        className="fixed z-[45] pointer-events-auto"
      >
        {panelContent}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="KI-Assistent"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {panelContent}
    </div>
  );
};
