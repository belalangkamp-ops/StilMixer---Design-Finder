import {
  AiAppAction,
  AiApprovalKind,
  AiApprovalRequest,
  AiFreedomSettings,
  AiWebsiteContext,
  DemoTemplateId,
  DeviceMode,
  ExperienceMode,
} from '../types/style';

export const CHAT_AUTO_SAVE_STORAGE_KEY = 'stilmixer.chat-autosave.v1';

export const FREEDOM_SETTING_LABELS: Record<keyof AiFreedomSettings, string> = {
  allowFullCanvas: 'Komplette Freiheit (Freies HTML, CSS, SVG & JS)',
  allowCustomLook: 'Eigener Aufbau & Look (KI-Theme & KI-Aufbau)',
  allowWebImages: 'Bilder aus dem Netz (Wikimedia / Wikipedia)',
  allowCustomBlocks: 'Fehlende Bausteine durch KI ersetzen',
  persistLocally: 'KI-Kreationen lokal im Browser speichern',
};

const VALID_MODES = new Set<ExperienceMode>(['simple', 'medium', 'advanced']);
const VALID_DEVICES = new Set<DeviceMode>(['desktop', 'tablet', 'mobile']);
const VALID_TEMPLATES = new Set<DemoTemplateId>(['profile', 'club', 'portfolio', 'shop']);
const VALID_DIALOGS = new Set(['favorites', 'export', 'backlog', 'settings', 'promo']);
const VALID_APPROVAL_KINDS = new Set<AiApprovalKind>([
  'enable_freedom',
  'favorites_access',
  'confirm_actions',
]);

export function loadChatAutoSaveSetting(): boolean {
  try {
    return window.localStorage.getItem(CHAT_AUTO_SAVE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveChatAutoSaveSetting(enabled: boolean): void {
  try {
    window.localStorage.setItem(CHAT_AUTO_SAVE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Speicher voll oder blockiert
  }
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeFreedomPatch(raw: unknown): Partial<AiFreedomSettings> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const patch: Partial<AiFreedomSettings> = {};
  if (typeof obj.allowFullCanvas === 'boolean') patch.allowFullCanvas = obj.allowFullCanvas;
  if (typeof obj.allowCustomLook === 'boolean') patch.allowCustomLook = obj.allowCustomLook;
  if (typeof obj.allowWebImages === 'boolean') patch.allowWebImages = obj.allowWebImages;
  if (typeof obj.allowCustomBlocks === 'boolean') patch.allowCustomBlocks = obj.allowCustomBlocks;
  if (typeof obj.persistLocally === 'boolean') patch.persistLocally = obj.persistLocally;
  return Object.keys(patch).length > 0 ? patch : undefined;
}

export function sanitizeAiAppActions(raw: unknown): AiAppAction[] {
  if (!Array.isArray(raw)) return [];
  const out: AiAppAction[] = [];

  for (const item of raw.slice(0, 15)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const type = cleanText(obj.type, 40);

    switch (type) {
      case 'set_mode': {
        const mode = cleanText(obj.mode, 20) as ExperienceMode;
        if (VALID_MODES.has(mode)) out.push({ type: 'set_mode', mode });
        break;
      }
      case 'set_device': {
        const deviceMode = cleanText(obj.deviceMode, 20) as DeviceMode;
        if (VALID_DEVICES.has(deviceMode)) out.push({ type: 'set_device', deviceMode });
        break;
      }
      case 'set_fullscreen': {
        if (typeof obj.enabled === 'boolean') {
          out.push({ type: 'set_fullscreen', enabled: obj.enabled });
        }
        break;
      }
      case 'set_template': {
        const templateId = cleanText(obj.templateId, 20) as DemoTemplateId;
        if (VALID_TEMPLATES.has(templateId)) out.push({ type: 'set_template', templateId });
        break;
      }
      case 'select_free_canvas': {
        const canvasId = cleanText(obj.canvasId, 80) || undefined;
        const query = cleanText(obj.query, 80) || undefined;
        out.push({ type: 'select_free_canvas', canvasId, query });
        break;
      }
      case 'select_custom_layout': {
        const layoutId = cleanText(obj.layoutId, 80) || undefined;
        const query = cleanText(obj.query, 80) || undefined;
        out.push({ type: 'select_custom_layout', layoutId, query });
        break;
      }
      case 'toggle_ai_theme': {
        if (typeof obj.enabled === 'boolean') {
          out.push({ type: 'toggle_ai_theme', enabled: obj.enabled });
        }
        break;
      }
      case 'set_topic': {
        const topic = cleanText(obj.topic, 80);
        if (topic) out.push({ type: 'set_topic', topic });
        break;
      }
      case 'surprise_mix':
        out.push({ type: 'surprise_mix' });
        break;
      case 'one_per_category':
        out.push({ type: 'one_per_category' });
        break;
      case 'reset_mix':
        out.push({ type: 'reset_mix' });
        break;
      case 'save_favorite': {
        const name = cleanText(obj.name, 80) || undefined;
        out.push({ type: 'save_favorite', name });
        break;
      }
      case 'load_favorite': {
        const favoriteId = cleanText(obj.favoriteId, 80) || undefined;
        const favoriteName = cleanText(obj.favoriteName, 80) || undefined;
        if (favoriteId || favoriteName) {
          out.push({ type: 'load_favorite', favoriteId, favoriteName });
        }
        break;
      }
      case 'rename_favorite': {
        const favoriteId = cleanText(obj.favoriteId, 80) || undefined;
        const oldName = cleanText(obj.oldName, 80) || undefined;
        const newName = cleanText(obj.newName, 80);
        if (newName && (favoriteId || oldName)) {
          out.push({ type: 'rename_favorite', favoriteId, oldName, newName });
        }
        break;
      }
      case 'delete_favorite': {
        const favoriteId = cleanText(obj.favoriteId, 80) || undefined;
        const favoriteName = cleanText(obj.favoriteName, 80) || undefined;
        if (favoriteId || favoriteName) {
          out.push({ type: 'delete_favorite', favoriteId, favoriteName });
        }
        break;
      }
      case 'set_freedom_settings': {
        const settings = sanitizeFreedomPatch(obj.settings);
        if (settings) out.push({ type: 'set_freedom_settings', settings });
        break;
      }
      case 'set_auto_save_chat': {
        if (typeof obj.enabled === 'boolean') {
          out.push({ type: 'set_auto_save_chat', enabled: obj.enabled });
        }
        break;
      }
      case 'clear_ai_creations':
        out.push({ type: 'clear_ai_creations' });
        break;
      case 'open_dialog': {
        const dialog = cleanText(obj.dialog, 30);
        if (VALID_DIALOGS.has(dialog)) {
          out.push({
            type: 'open_dialog',
            dialog: dialog as 'favorites' | 'export' | 'backlog' | 'settings' | 'promo',
          });
        }
        break;
      }
      case 'new_chat':
        out.push({ type: 'new_chat' });
        break;
      case 'favorite_current_chat': {
        const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : undefined;
        out.push({ type: 'favorite_current_chat', enabled });
        break;
      }
      default:
        break;
    }
  }

  return out;
}

export function sanitizeAiApprovalRequest(raw: unknown): AiApprovalRequest | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const kind = cleanText(obj.kind, 30) as AiApprovalKind;
  if (!VALID_APPROVAL_KINDS.has(kind)) return null;

  const title = cleanText(obj.title, 120);
  const description = cleanText(obj.description, 400);
  if (!title && !description) return null;

  const proposedSettings = sanitizeFreedomPatch(obj.proposedSettings);
  const actions = sanitizeAiAppActions(obj.actions);
  const resumePrompt = cleanText(obj.resumePrompt, 1000) || undefined;

  return {
    id: cleanText(obj.id, 80) || `apr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    title: title || 'Freigabe erforderlich',
    description: description || 'Bitte bestätige diesen Schritt.',
    status: 'pending',
    proposedSettings,
    actions: actions.length > 0 ? actions : undefined,
    resumePrompt,
  };
}

/**
 * Bereinigt den Website-Kontext für KI-Requests und garantiert:
 * 1. Es werden NIEMALS API-Keys oder Key-Metadaten übergeben.
 * 2. Bestehende Favoriten (`favoritesSummary`) werden nur übermittelt, wenn `favoritesAccessGranted === true`.
 */
export function sanitizeWebsiteContextForRequest(
  raw?: AiWebsiteContext | null,
): AiWebsiteContext | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const favoritesAccessGranted = raw.favoritesAccessGranted === true;
  const freedom = raw.freedomSettings;
  const cleanContext: AiWebsiteContext = {
    mode: VALID_MODES.has(raw.mode) ? raw.mode : 'simple',
    deviceMode: VALID_DEVICES.has(raw.deviceMode) ? raw.deviceMode : 'desktop',
    previewFullscreen: raw.previewFullscreen === true,
    shellAppearance: raw.shellAppearance === 'light' ? 'light' : 'dark',
    previewAppearance: raw.previewAppearance === 'light' ? 'light' : 'dark',
    templateId: VALID_TEMPLATES.has(raw.templateId) ? raw.templateId : 'profile',
    useFreeCanvas: raw.useFreeCanvas === true,
    useCustomLayout: raw.useCustomLayout === true,
    themeEnabled: raw.themeEnabled === true,
    topic: cleanText(raw.topic, 80) || undefined,
    autoSaveInChat: raw.autoSaveInChat === true,
    freedomSettings: {
      allowFullCanvas: freedom?.allowFullCanvas === true,
      allowCustomLook: freedom?.allowCustomLook === true,
      allowWebImages: freedom?.allowWebImages === true,
      allowCustomBlocks: freedom?.allowCustomBlocks === true,
      persistLocally: freedom?.persistLocally === true,
    },
    favoritesCount:
      typeof raw.favoritesCount === 'number' && Number.isFinite(raw.favoritesCount)
        ? Math.max(0, Math.round(raw.favoritesCount))
        : 0,
    favoritesAccessGranted,
    freeCanvases: Array.isArray(raw.freeCanvases)
      ? raw.freeCanvases.slice(0, 6).map((c) => ({
          id: cleanText(c.id, 80),
          tabLabel: cleanText(c.tabLabel, 40),
          title: cleanText(c.title, 80),
        })).filter((c) => c.id && c.tabLabel)
      : [],
    customLayouts: Array.isArray(raw.customLayouts)
      ? raw.customLayouts.slice(0, 6).map((l) => ({
          id: cleanText(l.id, 80),
          tabLabel: cleanText(l.tabLabel, 40),
        })).filter((l) => l.id && l.tabLabel)
      : [],
  };

  if (favoritesAccessGranted && Array.isArray(raw.favoritesSummary)) {
    cleanContext.favoritesSummary = raw.favoritesSummary.slice(0, 25).map((f) => {
      const appearance = (f.appearance === 'light' ? 'light' : 'dark') as 'light' | 'dark';
      return {
        id: cleanText(f.id, 80),
        name: cleanText(f.name, 80),
        templateId: VALID_TEMPLATES.has(f.templateId) ? f.templateId : 'profile',
        appearance,
        topic: cleanText(f.topic, 80) || undefined,
      };
    }).filter((f) => f.id && f.name);
  }

  return cleanContext;
}

/**
 * Erkennt Anfragen rund um den Gemini API-Key, sodass der KI-Assistent
 * keinerlei Einsicht, Zugriff oder Bearbeitungsmöglichkeit darauf erhält.
 */
export function detectApiKeyPromptIntent(rawPrompt: string): boolean {
  const prompt = rawPrompt.trim();
  if (!prompt) return false;
  const mentionsKey = /\b(api[-_\s]?key|apikey|gemini[-_\s]?key|api[-_\s]?schl[üu]ssel|zugriffsschl[üu]ssel)\b/i.test(
    prompt,
  );
  if (!mentionsKey) return false;

  const isDesignBuildContext =
    /\b(design|webseite|website|seite|theme|look|template)\s+(f[üu]r|mit|über)\b/i.test(prompt) &&
    !/\b(mein(?:en|em|er)?|dein(?:en|em|er)?|zeig|sag|les|gib|nenn|änder|wechsel|setz|speicher|lösch|entfern|prüf|test|welch|wie\s+lautet)\b/i.test(
      prompt,
    );
  return !isDesignBuildContext;
}

const YES_PHRASES = new Set([
  'ja',
  'ja bitte',
  'ja gerne',
  'ja gern',
  'ja mach das',
  'ja mach',
  'ja okay',
  'ja ok',
  'ja klar',
  'ja einverstanden',
  'ja erlauben',
  'erlauben',
  'erlaubt',
  'einverstanden',
  'genehmigt',
  'freigeben',
  'ok',
  'okay',
  'gerne',
  'gern',
  'klar',
  'sicher',
  'mach das',
  'bitte machen',
  'hochsetzen',
  'aktivieren',
  'zugriff erlauben',
  'weiter',
  'los',
  'yes',
  'approve',
]);

const NO_PHRASES = new Set([
  'nein',
  'nein danke',
  'ne',
  'nee',
  'lieber nicht',
  'nicht erlauben',
  'ablehnen',
  'abbrechen',
  'stopp',
  'stop',
  'lass es',
  'nicht machen',
  'verweigern',
  'no',
  'cancel',
  'deny',
]);

/** Erkennt kurze gesprochene oder getippte Ja/Nein-Antworten für eine offene Bestätigungskarte. */
export function detectAffirmativeConsent(rawPrompt: string): 'yes' | 'no' | null {
  const normalized = rawPrompt
    .toLowerCase()
    .replace(/[.!?,;:„"“'()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized || normalized.length > 60) return null;
  if (YES_PHRASES.has(normalized)) return 'yes';
  if (NO_PHRASES.has(normalized)) return 'no';
  return null;
}

/**
 * Erkennt, ob ein Nutzer bestehende Favoriten einsehen, laden, wechseln,
 * umbenennen oder löschen möchte (Datenschutz-Gate vor Zugriff!).
 * Das reine Speichern eines NEUEN Favoriten („als Favorit speichern“) liest keine
 * bestehenden Favoriten und bleibt ohne Rückfrage erlaubt.
 */
export function detectExistingFavoritesIntent(rawPrompt: string): boolean {
  const prompt = rawPrompt.trim();
  if (!prompt) return false;
  if (!/\bfavorit(?:en)?\b/i.test(prompt)) return false;

  const isOnlySavingNew =
    /\b(als\s+favorit(?:en)?\s+(speichern|merken|ablegen|sichern)|neuen?\s+favorit(?:en)?\s+(anlegen|erstellen|speichern))\b/i.test(
      prompt,
    ) && !/\b(wechsel|lade|öffne|zeige|liste|umbenenn|lösch|entfern|bestehend|alten?)\b/i.test(prompt);
  if (isOnlySavingNew) return false;

  return /\b(wechsel|wechsle|lade|laden|öffne|oeffne|zeige|nenn|liste|welche|suche|finde|umbenenn|benenne|nenn.*um|lösch|loesch|entfern|zugriff|bestehend|gespeichert|anderen?)\b/i.test(
    prompt,
  );
}

/**
 * Prüft lokal, ob eine Anfrage ausdrücklich deaktivierte Freiheitsstufen benötigt
 * (z. B. „stell die kreativen Einstellungen höher“ oder „komplett freie Minecraft-Welt“).
 */
export function detectNeededFreedomUpgrade(
  rawPrompt: string,
  current: AiFreedomSettings,
): Partial<AiFreedomSettings> | null {
  const prompt = rawPrompt.trim();
  if (!prompt) return null;

  const asksToRaiseFreedom =
    /\b(kreativ(?:e|en|itäts)?[- ]?einstellung(?:en)?|freiheit(?:s[- ]?einstellung(?:en)?)?|voll[- ]?freiheit|alles\s+(?:erlauben|freischalten|hochsetzen)|einstellung(?:en)?\s+(?:hochsetzen|erh[öo]hen|anheben))\b/i.test(
      prompt,
    ) &&
    /\b(hoch|höher|hoeher|erhöh|erhoeh|aktivier|einschalt|an|erlaub|freischalt|max|komplett|voll|mehr)\b/i.test(
      prompt,
    );

  const proposed: Partial<AiFreedomSettings> = {};
  if (asksToRaiseFreedom) {
    if (!current.allowFullCanvas) proposed.allowFullCanvas = true;
    if (!current.allowCustomLook) proposed.allowCustomLook = true;
    if (!current.allowWebImages) proposed.allowWebImages = true;
    if (!current.allowCustomBlocks) proposed.allowCustomBlocks = true;
  }

  if (
    !current.allowFullCanvas &&
    /\b(komplett\s+frei(?:e|es|er|en)?|free\s*canvas|voll[- ]?freiheit|mini[- ]?game|minispiel|eigenes\s+html)\b/i.test(
      prompt,
    )
  ) {
    proposed.allowFullCanvas = true;
  }

  if (
    !current.allowCustomLook &&
    /\b(eigener\s+(?:aufbau|look)|ki[- ]?(?:aufbau|theme|look))\b/i.test(prompt)
  ) {
    proposed.allowCustomLook = true;
  }

  if (
    !current.allowWebImages &&
    /\b(echte(?:s|n)?\s+(?:web[- ]?)?bild(?:er)?|fotos?\s+(?:aus\s+dem\s+netz|einbauen))\b/i.test(
      prompt,
    )
  ) {
    proposed.allowWebImages = true;
  }

  return Object.keys(proposed).length > 0 ? proposed : null;
}

const FAVORITE_READ_ACTIONS = new Set(['load_favorite', 'rename_favorite', 'delete_favorite']);
const DESTRUCTIVE_ACTIONS = new Set(['delete_favorite', 'reset_mix', 'clear_ai_creations']);

/**
 * Zentrale Sicherheits- & Datenschutz-Schranke:
 * Teilt KI-Aktionen in sofort ausführbare Aktionen und zustimmungspflichtige
 * Freigabe-Karten (`enable_freedom`, `favorites_access`, `confirm_actions`) auf.
 */
export function partitionActionsByConsent(params: {
  actions: AiAppAction[];
  incomingApproval?: AiApprovalRequest | null;
  currentFreedom: AiFreedomSettings;
  favoritesAccessGranted: boolean;
  userPrompt: string;
}): {
  immediateActions: AiAppAction[];
  approvalRequest: AiApprovalRequest | null;
} {
  const { actions, incomingApproval, currentFreedom, favoritesAccessGranted, userPrompt } = params;

  // 1. Datenschutz-Gate: Bestehende Favoriten vor Zugriff schützen
  const favoriteActions = actions.filter((a) => FAVORITE_READ_ACTIONS.has(a.type));
  if (
    !favoritesAccessGranted &&
    (favoriteActions.length > 0 || incomingApproval?.kind === 'favorites_access')
  ) {
    const immediateActions = actions.filter((a) => !FAVORITE_READ_ACTIONS.has(a.type));
    return {
      immediateActions,
      approvalRequest: {
        id: incomingApproval?.id ?? `apr-fav-${Date.now()}`,
        kind: 'favorites_access',
        title: incomingApproval?.title || 'Zugriff auf bestehende Favoriten erlauben?',
        description:
          incomingApproval?.description ||
          'Aus Datenschutzgründen hat der KI-Assistent noch keinen Einblick in deine gespeicherten Favoriten. Möchtest du den Zugriff für diese Sitzung freigeben?',
        status: 'pending',
        actions: favoriteActions.length > 0 ? favoriteActions : undefined,
        resumePrompt: incomingApproval?.resumePrompt || userPrompt,
      },
    };
  }

  // 2. Essentielle Einstellungen: Erhöhen deaktivierter KI-Freiheitsstufen
  const upgradedFreedom: Partial<AiFreedomSettings> = {};
  const remainingActions: AiAppAction[] = [];

  for (const action of actions) {
    if (action.type === 'set_freedom_settings') {
      const immediatePatch: Partial<AiFreedomSettings> = {};
      for (const key of Object.keys(action.settings) as (keyof AiFreedomSettings)[]) {
        const nextVal = action.settings[key];
        if (nextVal === true && currentFreedom[key] === false) {
          upgradedFreedom[key] = true;
        } else if (typeof nextVal === 'boolean') {
          immediatePatch[key] = nextVal;
        }
      }
      if (Object.keys(immediatePatch).length > 0) {
        remainingActions.push({ type: 'set_freedom_settings', settings: immediatePatch });
      }
    } else {
      remainingActions.push(action);
    }
  }

  if (incomingApproval?.kind === 'enable_freedom' && incomingApproval.proposedSettings) {
    for (const key of Object.keys(incomingApproval.proposedSettings) as (keyof AiFreedomSettings)[]) {
      if (incomingApproval.proposedSettings[key] === true && currentFreedom[key] === false) {
        upgradedFreedom[key] = true;
      }
    }
  }

  const upgradeKeys = Object.keys(upgradedFreedom) as (keyof AiFreedomSettings)[];
  if (upgradeKeys.length > 0) {
    const labels = upgradeKeys.map((k) => FREEDOM_SETTING_LABELS[k]);
    return {
      immediateActions: remainingActions,
      approvalRequest: {
        id: incomingApproval?.id ?? `apr-freedom-${Date.now()}`,
        kind: 'enable_freedom',
        title: incomingApproval?.title || 'Kreative Einstellungen hochsetzen?',
        description:
          incomingApproval?.description ||
          `Dafür müssen folgende Einstellungen aktiviert werden: ${labels.join('; ')}. Soll ich das jetzt einschalten?`,
        status: 'pending',
        proposedSettings: upgradedFreedom,
        resumePrompt: incomingApproval?.resumePrompt || userPrompt,
      },
    };
  }

  // 3. Destruktive Aktionen separat bestätigen lassen
  const destructive = remainingActions.filter((a) => DESTRUCTIVE_ACTIONS.has(a.type));
  const safeImmediate = remainingActions.filter((a) => !DESTRUCTIVE_ACTIONS.has(a.type));

  if (destructive.length > 0) {
    const actionLabels = destructive.map(formatAiActionLabel).join(', ');
    return {
      immediateActions: safeImmediate,
      approvalRequest: {
        id: incomingApproval?.id ?? `apr-confirm-${Date.now()}`,
        kind: 'confirm_actions',
        title: incomingApproval?.title || 'Änderung wirklich ausführen?',
        description:
          incomingApproval?.description ||
          `Dieser Schritt verändert oder löscht gespeicherte Inhalte (${actionLabels}). Möchtest du fortfahren?`,
        status: 'pending',
        actions: destructive,
      },
    };
  }

  if (incomingApproval?.kind === 'confirm_actions' && incomingApproval.actions?.length) {
    return {
      immediateActions: safeImmediate,
      approvalRequest: incomingApproval,
    };
  }

  return {
    immediateActions: safeImmediate,
    approvalRequest: null,
  };
}

export function formatAiActionLabel(action: AiAppAction): string {
  switch (action.type) {
    case 'set_mode':
      return `Modus: ${
        action.mode === 'simple' ? 'Einfach' : action.mode === 'medium' ? 'Mittel' : 'Erweitert'
      }`;
    case 'set_device':
      return `Gerät: ${
        action.deviceMode === 'desktop'
          ? 'Desktop'
          : action.deviceMode === 'tablet'
            ? 'Tablet'
            : 'Mobil'
      }`;
    case 'set_fullscreen':
      return action.enabled ? 'Vollbild an' : 'Vollbild aus';
    case 'set_template':
      return `Vorlage: ${action.templateId}`;
    case 'select_free_canvas':
      return action.query ? `Leinwand: ${action.query}` : 'Freie KI-Leinwand';
    case 'select_custom_layout':
      return action.query ? `KI-Aufbau: ${action.query}` : 'KI-Aufbau';
    case 'toggle_ai_theme':
      return action.enabled ? 'KI-Look aktiv' : 'KI-Look aus';
    case 'set_topic':
      return `Thema: ${action.topic}`;
    case 'surprise_mix':
      return 'Zufalls-Mix';
    case 'one_per_category':
      return '1 je Kategorie';
    case 'reset_mix':
      return 'Mix zurücksetzen';
    case 'save_favorite':
      return action.name ? `Favorit gespeichert: ${action.name}` : 'Als Favorit gespeichert';
    case 'load_favorite':
      return action.favoriteName ? `Favorit geladen: ${action.favoriteName}` : 'Favorit geladen';
    case 'rename_favorite':
      return `Favorit umbenannt → ${action.newName}`;
    case 'delete_favorite':
      return action.favoriteName ? `Favorit löschen: ${action.favoriteName}` : 'Favorit löschen';
    case 'set_freedom_settings':
      return 'Kreativ-Einstellungen angepasst';
    case 'set_auto_save_chat':
      return action.enabled ? 'Auto-Speichern AN' : 'Auto-Speichern AUS';
    case 'clear_ai_creations':
      return 'KI-Kreationen löschen';
    case 'open_dialog': {
      const names = {
        favorites: 'Favoriten geöffnet',
        export: 'KI-Prompt & Export geöffnet',
        backlog: 'Dev-Liste geöffnet',
        settings: 'Einstellungen geöffnet',
        promo: 'Intro-Video gestartet',
      };
      return names[action.dialog];
    }
    case 'new_chat':
      return 'Neuer Chat';
    case 'favorite_current_chat':
      return action.enabled === false ? 'Chat-Favorit entfernt' : 'Chat als Favorit markiert';
  }
}
