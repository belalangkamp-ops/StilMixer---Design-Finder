import {
  AiFreedomSettings,
  AiMixSuggestion,
  AiWebsiteContext,
  AppearanceMode,
  DemoTemplateId,
  PreviewSnapshotPayload,
  StyleBlock,
  StyleCategory,
} from '../types/style';
import {
  resolveImageRequestsInBrowser,
  sanitizeAiCustomBlocks,
  sanitizeAiCustomLayout,
  sanitizeAiCustomTheme,
  sanitizeAiFreeCanvas,
  sanitizeAiImageRequests,
  sanitizeAiWebImage,
} from './aiCreations';
import { sanitizeWebsiteContextForRequest } from './aiControl';
import { sanitizeAiMixResponse } from './missingBlocks';

export const DEFAULT_REFINE_PROMPT =
  'Schau dir das neue Vorschaubild genau an und verbessere das Design passend zu meinem ursprünglichen Wunsch: Entferne alles Überladene oder Unruhige, sorge für starken Kontrast, klare Lesbarkeit und stimmige Abstände, behalte den Charakter und feile den Baustein-Mix gezielt nach.';

export const GEMINI_API_KEY_STORAGE_KEY = 'stilmixer.gemini-api-key.v1';

export type AiErrorCode = 'MISSING_KEY' | 'INVALID_KEY' | 'QUOTA' | 'BAD_INPUT' | 'UPSTREAM_ERROR';

export interface AiProgressUpdate {
  percent: number;
  label: string;
}

export class AiRequestError extends Error {
  readonly code: AiErrorCode;
  readonly needsApiKey: boolean;

  constructor(message: string, code: AiErrorCode, needsApiKey = false) {
    super(message);
    this.name = 'AiRequestError';
    this.code = code;
    this.needsApiKey = needsApiKey;
  }
}

export interface CompactCatalogEntry {
  id: string;
  name: string;
  categoryId: string;
  subgroupId: string;
  description?: string;
  tags?: string[];
}

export interface CompactCategoryEntry {
  id: string;
  label: string;
  subgroups: { id: string; label: string }[];
}

export interface AiRecommendRequestInput {
  prompt: string;
  catalog: CompactCatalogEntry[];
  categories: CompactCategoryEntry[];
  activeIds: string[];
  currentTemplateId: DemoTemplateId;
  currentAppearance: AppearanceMode;
  previewImage?: PreviewSnapshotPayload;
  isRefinementPass?: boolean;
  freedomSettings?: Pick<
    AiFreedomSettings,
    'allowFullCanvas' | 'allowCustomLook' | 'allowWebImages' | 'allowCustomBlocks'
  >;
  activeCanvasContext?: {
    title: string;
    tabLabel: string;
    html: string;
    css: string;
    js?: string;
  };
  aiCreationsSummary?: string;
  websiteContext?: AiWebsiteContext;
}

export const AI_WEBSITE_CONTROL_SCHEMA_PROPERTIES: Record<string, unknown> = {
  actions: {
    type: 'array',
    description:
      'Optionale App-Steuerungsbefehle für die StyleMixer-Webseite (Modus, Gerät, Vollbild, Vorlagen, Zufalls-Mix, Thema, Favoriten speichern/laden/umbenennen/löschen, Auto-Speichern im Chat, KI-Einstellungen, Dialoge, Chats). Niemals für API-Keys verwenden.',
    items: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          description:
            'set_mode | set_device | set_fullscreen | set_template | select_free_canvas | select_custom_layout | toggle_ai_theme | set_topic | surprise_mix | one_per_category | reset_mix | save_favorite | load_favorite | rename_favorite | delete_favorite | set_freedom_settings | set_auto_save_chat | clear_ai_creations | open_dialog | new_chat | favorite_current_chat',
        },
        mode: { type: 'string', description: 'simple | medium | advanced (für set_mode)' },
        deviceMode: { type: 'string', description: 'desktop | tablet | mobile (für set_device)' },
        enabled: {
          type: 'boolean',
          description: 'Für set_fullscreen, toggle_ai_theme, set_auto_save_chat, favorite_current_chat',
        },
        templateId: {
          type: 'string',
          description: 'profile | club | portfolio | shop (für set_template)',
        },
        canvasId: { type: 'string', description: 'Für select_free_canvas' },
        layoutId: { type: 'string', description: 'Für select_custom_layout' },
        query: { type: 'string', description: 'Name/Titel-Suche für select_free_canvas oder select_custom_layout' },
        topic: { type: 'string', description: 'Für set_topic' },
        name: { type: 'string', description: 'Name für save_favorite' },
        favoriteId: { type: 'string', description: 'ID für load_favorite | rename_favorite | delete_favorite' },
        favoriteName: { type: 'string', description: 'Name für load_favorite | delete_favorite' },
        oldName: { type: 'string', description: 'Bisheriger Name für rename_favorite' },
        newName: { type: 'string', description: 'Neuer Name für rename_favorite' },
        settings: {
          type: 'object',
          description: 'Für set_freedom_settings',
          properties: {
            allowFullCanvas: { type: 'boolean' },
            allowCustomLook: { type: 'boolean' },
            allowWebImages: { type: 'boolean' },
            allowCustomBlocks: { type: 'boolean' },
            persistLocally: { type: 'boolean' },
          },
        },
        dialog: {
          type: 'string',
          description: 'favorites | export | backlog | settings | promo (für open_dialog)',
        },
      },
      required: ['type'],
    },
  },
  approvalRequest: {
    type: 'object',
    description:
      'PFLICHT vor essentiellen Einstellungs-Erhöhungen (enable_freedom), Datenschutz-Zugriff auf bestehende Favoriten (favorites_access) oder Lösch-/Zurücksetz-Aktionen (confirm_actions).',
    properties: {
      kind: {
        type: 'string',
        description: 'enable_freedom | favorites_access | confirm_actions',
      },
      title: { type: 'string', description: 'Kurzer deutscher Titel der Rückfrage' },
      description: {
        type: 'string',
        description: 'Verständliche deutsche Erklärung, warum um Erlaubnis gefragt wird.',
      },
      proposedSettings: {
        type: 'object',
        description: 'Bei enable_freedom: die Einstellungen, die hochgesetzt werden sollen.',
        properties: {
          allowFullCanvas: { type: 'boolean' },
          allowCustomLook: { type: 'boolean' },
          allowWebImages: { type: 'boolean' },
          allowCustomBlocks: { type: 'boolean' },
          persistLocally: { type: 'boolean' },
        },
      },
      resumePrompt: {
        type: 'string',
        description: 'Der ursprüngliche Wunsch, der nach Zustimmung automatisch ausgeführt werden soll.',
      },
    },
    required: ['kind', 'title', 'description'],
  },
};

export const AI_WEBSITE_CONTROL_RULES: string[] = [
  'WEBSEITEN-STEUERUNG PER CHAT & SPRACHE (`actions`): Du kannst fast die gesamte StyleMixer-Webseite steuern (`set_mode`, `set_device`, `set_fullscreen`, `set_template`, `select_free_canvas`, `select_custom_layout`, `toggle_ai_theme`, `set_topic`, `surprise_mix`, `one_per_category`, `reset_mix`, `save_favorite`, `load_favorite`, `rename_favorite`, `delete_favorite`, `set_freedom_settings`, `set_auto_save_chat`, `clear_ai_creations`, `open_dialog`, `new_chat`, `favorite_current_chat`). Bei reinen Bedien-Befehlen (z. B. "mach Tablet-Ansicht", "Vollbild an", "speichere das als Favorit XY", "schalte Auto-Speichern im Chat ein") verändere das Design nicht unnötig (`selectedIds: []`, keine neue Leinwand) und setze nur `actions` + `reply`.',
  'STRIKTER API-KEY-SCHUTZ: Du hast KEINEN Zugriff auf API-Keys und siehst sie nicht. Du darfst niemals einen API-Key anzeigen, abfragen, testen, setzen oder löschen.',
  'DATENSCHUTZ BEI BESTEHENDEN FAVORITEN (PFLICHT): Solange `favoritesAccessGranted=false`, kennst du keine Namen/Inhalte bestehender Favoriten. Wenn der Nutzer zu einem bestehenden Favoriten wechseln, ihn laden, anzeigen, umbenennen oder löschen möchte, führe die Aktion NICHT sofort aus, sondern frage zuerst über `approvalRequest` (`kind: "favorites_access"`, kurzer Titel & Erklärung, `resumePrompt` = Nutzerwunsch) um Erlaubnis! Das reine Speichern eines NEUEN Favoriten (`save_favorite`) liest keine bestehenden Favoriten und darf direkt ausgeführt werden.',
  'ESSENTIELLE EINSTELLUNGEN VORHER ANFRAGEN (PFLICHT): Wenn der Nutzer kreative Einstellungen hochsetzen möchte ODER ein Design-Wunsch eine aktuell ausgeschaltete Freiheitseinstellung benötigt (`allowFullCanvas`, `allowCustomLook`, `allowWebImages`, `allowCustomBlocks`, `persistLocally`), schalte sie NIEMALS ungefragt hoch! Liefere stattdessen `approvalRequest` (`kind: "enable_freedom"`, `proposedSettings` mit den benötigten `true`-Schaltern, `resumePrompt` = Nutzerwunsch) und frage freundlich in `reply`.',
  'DESTRUKTIVE AKTIONEN VORHER BESTÄTIGEN: Vor `delete_favorite`, `reset_mix` oder `clear_ai_creations` immer `approvalRequest` (`kind: "confirm_actions"`) verwenden.',
];

export function formatWebsiteContextLines(rawContext?: AiWebsiteContext | null): string[] {
  const ctx = sanitizeWebsiteContextForRequest(rawContext);
  if (!ctx) return [];

  const freedomText = [
    `allowFullCanvas=${ctx.freedomSettings.allowFullCanvas}`,
    `allowCustomLook=${ctx.freedomSettings.allowCustomLook}`,
    `allowWebImages=${ctx.freedomSettings.allowWebImages}`,
    `allowCustomBlocks=${ctx.freedomSettings.allowCustomBlocks}`,
    `persistLocally=${ctx.freedomSettings.persistLocally}`,
  ].join(', ');

  const lines = [
    `Cockpit-Status: uiMode=${ctx.mode}, device=${ctx.deviceMode}, fullscreen=${ctx.previewFullscreen}, appMode=${ctx.shellAppearance}, demoMode=${ctx.previewAppearance}, autoSaveInChat=${ctx.autoSaveInChat}, themeEnabled=${ctx.themeEnabled}, useFreeCanvas=${ctx.useFreeCanvas}, useCustomLayout=${ctx.useCustomLayout}`,
    `Kreativ-Einstellungen: ${freedomText}`,
    `Favoriten-Datenschutz: count=${ctx.favoritesCount}, favoritesAccessGranted=${ctx.favoritesAccessGranted}`,
  ];

  if (ctx.freeCanvases.length > 0) {
    lines.push(
      `Vorhandene freie KI-Leinwände: ${ctx.freeCanvases.map((c) => `${c.id}:"${c.tabLabel}"`).join(', ')}`,
    );
  }
  if (ctx.customLayouts.length > 0) {
    lines.push(
      `Vorhandene KI-Aufbauten: ${ctx.customLayouts.map((l) => `${l.id}:"${l.tabLabel}"`).join(', ')}`,
    );
  }
  if (ctx.favoritesAccessGranted) {
    if (ctx.favoritesSummary && ctx.favoritesSummary.length > 0) {
      lines.push(
        `Freigegebene Favoriten: ${ctx.favoritesSummary
          .map((f) => `${f.id}:"${f.name}"(${f.templateId}/${f.appearance}${f.topic ? `, Thema="${f.topic}"` : ''})`)
          .join(' | ')}`,
      );
    } else {
      lines.push('Freigegebene Favoriten: (noch keine gespeichert)');
    }
  }
  return lines;
}

export function buildAiResponseSchema(
  freedom: {
    allowFullCanvas: boolean;
    allowCustomLook: boolean;
    allowWebImages: boolean;
    allowCustomBlocks: boolean;
  } = {
    allowFullCanvas: true,
    allowCustomLook: true,
    allowWebImages: true,
    allowCustomBlocks: true,
  },
) {
  const properties: Record<string, unknown> = {
    ...(AI_RESPONSE_SCHEMA.properties as Record<string, unknown>),
  };

  if (freedom.allowFullCanvas) {
    properties.freeCanvas = {
      type: 'object',
      description: 'Komplett frei gestaltete Webseite (HTML, CSS, SVG, Animationen & optionales interaktives JS) für die sichere Sandbox-Vorschau.',
      properties: {
        id: { type: 'string' },
        tabLabel: { type: 'string' },
        title: { type: 'string' },
        summary: { type: 'string' },
        features: { type: 'array', items: { type: 'string' } },
        html: { type: 'string' },
        css: {
          type: 'string',
          description:
            'Vollständiges CSS inkl. PFLICHT-Regeln für BOTH html[data-appearance="light"] UND html[data-appearance="dark"] (CSS-Variablen für Hintergrund, Karten, Rahmen, Text, Akzent).',
        },
        js: { type: 'string' },
        googleFonts: { type: 'array', items: { type: 'string' } },
      },
      required: ['tabLabel', 'title', 'html', 'css'],
    };
  }

  if (freedom.allowCustomLook) {
    properties.customTheme = {
      type: 'object',
      description: 'Optionaler komplett eigener Look außerhalb der Bausteine (z. B. Minecraft, Retro-OS, Terminal, Comic).',
      properties: {
        name: { type: 'string' },
        summary: { type: 'string' },
        bg: { type: 'string' },
        bgPattern: { type: 'string' },
        bgPatternColor: { type: 'string' },
        bgSize: { type: 'number' },
        surface: { type: 'string' },
        surfaceAlt: { type: 'string' },
        surfaceBorder: { type: 'string' },
        surfaceBorderWidth: { type: 'number' },
        surfaceBorderStyle: { type: 'string' },
        windowChrome: { type: 'string' },
        cardShadow: { type: 'string' },
        cardRadius: { type: 'number' },
        buttonRadius: { type: 'number' },
        buttonStyle: { type: 'string' },
        text: { type: 'string' },
        muted: { type: 'string' },
        accent: { type: 'string' },
        accent2: { type: 'string' },
        accentText: { type: 'string' },
        fontFamily: { type: 'string' },
        headingTransform: { type: 'string' },
        pixelated: { type: 'boolean' },
        letterSpacing: { type: 'number' },
        navStyle: { type: 'string' },
        extraEffect: { type: 'string' },
      },
      required: ['name', 'bg', 'surface', 'surfaceBorder', 'windowChrome', 'text', 'accent', 'fontFamily'],
    };

    properties.customLayout = {
      type: 'object',
      description: 'Optionaler komplett eigener Seitenaufbau für den Tab „KI-Aufbau“.',
      properties: {
        id: { type: 'string' },
        tabLabel: { type: 'string' },
        summary: { type: 'string', description: 'Klare deutsche Erklärung (1–2 Sätze) zu Zweck, Struktur und Wirkung dieses Aufbaus für den KI-Prompt.' },
        brand: { type: 'string' },
        badge: { type: 'string' },
        navLinks: { type: 'array', items: { type: 'string' } },
        navCta: { type: 'string' },
        footerNote: { type: 'string' },
        sections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string' },
              badge: { type: 'string' },
              title: { type: 'string' },
              subtitle: { type: 'string' },
              heading: { type: 'string' },
              body: { type: 'string' },
              text: { type: 'string' },
              accentLabel: { type: 'string' },
              icon: { type: 'string' },
              primaryBtn: { type: 'string' },
              secondaryBtn: { type: 'string' },
              buttonLabel: { type: 'string' },
              imageId: { type: 'string' },
              columns: { type: 'number' },
              bullets: { type: 'array', items: { type: 'string' } },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    kicker: { type: 'string' },
                    title: { type: 'string' },
                    text: { type: 'string' },
                    meta: { type: 'string' },
                    badge: { type: 'string' },
                    icon: { type: 'string' },
                    imageId: { type: 'string' },
                    caption: { type: 'string' },
                    tag: { type: 'string' },
                    value: { type: 'string' },
                    label: { type: 'string' },
                    step: { type: 'string' },
                  },
                },
              },
              slots: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    icon: { type: 'string' },
                    label: { type: 'string' },
                    value: { type: 'string' },
                    count: { type: 'number' },
                    active: { type: 'boolean' },
                    rarity: { type: 'string' },
                  },
                },
              },
              fieldLabel: { type: 'string' },
              placeholder: { type: 'string' },
              emailLabel: { type: 'string' },
              submitLabel: { type: 'string' },
              successText: { type: 'string' },
            },
            required: ['type'],
          },
        },
      },
      required: ['tabLabel', 'brand', 'sections'],
    };
  }

  if (freedom.allowCustomBlocks) {
    properties.customBlocks = {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string' },
          replaces: { type: 'string' },
          accentColor: { type: 'string' },
          cssEffect: {
            type: 'object',
            properties: {
              bgPattern: { type: 'string' },
              windowChrome: { type: 'string' },
              extraEffect: { type: 'string' },
              fontFamily: { type: 'string' },
              pixelated: { type: 'boolean' },
              buttonStyle: { type: 'string' },
              cardShadow: { type: 'string' },
              accent: { type: 'string' },
              surfaceBorder: { type: 'string' },
            },
          },
        },
        required: ['name', 'description'],
      },
    };
  }

  if (freedom.allowWebImages) {
    properties.imageRequests = {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          query: { type: 'string' },
          alt: { type: 'string' },
          placement: { type: 'string' },
          frame: { type: 'string' },
          borderColor: { type: 'string' },
          borderRadius: { type: 'number' },
          opacity: { type: 'number' },
          blur: { type: 'number' },
          grayscale: { type: 'number' },
          saturate: { type: 'number' },
          contrast: { type: 'number' },
          brightness: { type: 'number' },
          pixelated: { type: 'boolean' },
          shadow: { type: 'string' },
          overlayTint: { type: 'string' },
          rotation: { type: 'number' },
          widthPercent: { type: 'number' },
        },
        required: ['id', 'query', 'alt', 'placement'],
      },
    };
  }

  return {
    type: 'object',
    properties,
    required: ['reply', 'selectedIds', 'missingBlocks'],
  };
}

export const AI_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Kurze, freundliche deutsche Antwort (Mix erklärt + ggf. fehlende Ideen erwähnt).',
    },
    topic: {
      type: 'string',
      description: 'Kurzes Thema bzw. Projekt-Motto auf Deutsch (z. B. "Minecraft-Server", "Cyberpunk-Dashboard", "Bäckerei-Shop"), damit der KI-Prompt das Thema direkt übernehmen kann.',
    },
    selectedIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Nur exakte IDs aus dem Katalog (ideal 5–9 harmonische Stück, max. 12). Nie erfinden.',
    },
    templateId: {
      type: 'string',
      description: 'profile | club | portfolio | shop',
    },
    appearance: {
      type: 'string',
      description: 'light | dark (Hell-/Dunkel-Modus der Demo-Webseite)',
    },
    shellAppearance: {
      type: 'string',
      description:
        'light | dark (optional: nur setzen, wenn ausdrücklich auch der Hell-/Dunkel-Modus der StyleMixer-App-Oberfläche/Seitenleiste geändert werden soll)',
    },
    colorFocus: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        hex: { type: 'string', description: '#RRGGBB' },
        name: { type: 'string', description: 'Farbname auf Deutsch' },
        strength: { type: 'number', description: '0–100' },
      },
      required: ['enabled', 'hex', 'name', 'strength'],
    },
    missingBlocks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          category: { type: 'string', description: 'categoryId' },
          subgroup: { type: 'string', description: 'subgroupId' },
          description: { type: 'string', description: 'Visuelle Wirkung' },
          reason: { type: 'string', description: 'Warum es fehlt / Nutzen' },
        },
        required: ['name', 'category', 'subgroup', 'description', 'reason'],
      },
      description: 'Nur echte Lücken im Katalog, sonst [].',
    },
    ...AI_WEBSITE_CONTROL_SCHEMA_PROPERTIES,
  },
  required: ['reply', 'selectedIds', 'missingBlocks'],
};

/** Lädt einen vom Nutzer gespeicherten Gemini API-Key aus localStorage. */
export function loadUserApiKey(): string {
  try {
    const raw = window.localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY);
    return typeof raw === 'string' ? raw.trim() : '';
  } catch {
    return '';
  }
}

/** Speichert den eigenen Gemini API-Key lokal im Browser (nie im Code oder auf dem Server). */
export function saveUserApiKey(rawKey: string): string {
  const cleaned = rawKey.trim();
  try {
    if (cleaned) {
      window.localStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
    }
  } catch {
    // Speicher voll oder blockiert
  }
  return cleaned;
}

/** Entfernt den gespeicherten API-Key vollständig aus localStorage. */
export function clearUserApiKey(): void {
  try {
    window.localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
  } catch {
    // ignorieren
  }
}

/** Maskiert einen API-Key für eine unkritische Anzeige im UI. */
export function maskApiKeyPreview(rawKey: string): string {
  const key = rawKey.trim();
  if (!key) return '';
  if (key.length <= 8) return '••••••••';
  return `${key.slice(0, 4)}••••••${key.slice(-4)}`;
}

/** Erkennt Fehlertexte, die auf einen fehlenden oder falschen API-Key hinweisen. */
export function isApiKeyErrorMessage(message: string): boolean {
  return /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|UNAUTHENTICATED|invalid.*key|api[- ]?key|schlüssel.*(fehlt|abgelehnt|ungültig)|kein.*key|nicht hinterlegt|\b401\b|\b403\b/i.test(
    message,
  );
}

/**
 * Gruppiert alle Bausteine kompakt nach `categoryId/subgroupId` (`id:Name|id:Name`).
 * Spart rund 70 % der Eingabe-Tokens bei 100 % Erhalt aller Bausteine und IDs.
 */
export function formatCompactCatalogText(catalog: CompactCatalogEntry[]): string {
  const grouped = new Map<string, string[]>();
  for (const b of catalog) {
    const key = `${b.categoryId}/${b.subgroupId}`;
    const list = grouped.get(key);
    const entry = `${b.id}:${b.name}`;
    if (list) {
      list.push(entry);
    } else {
      grouped.set(key, [entry]);
    }
  }
  const lines: string[] = [];
  for (const [groupKey, entries] of grouped.entries()) {
    lines.push(`[${groupKey}] ${entries.join('|')}`);
  }
  return lines.join('\n');
}

/** Baut die kompakte System- und Nutzeranweisung (identisch für Server- und Client-Modus). */
export function buildAiPromptParts(input: AiRecommendRequestInput): {
  systemInstruction: string;
  userMessage: string;
} {
  const catalogText = formatCompactCatalogText(input.catalog);

  const categoriesText = input.categories
    .map((c) => `${c.id}(${c.label}):${c.subgroups.map((s) => s.id).join(',')}`)
    .join('\n');

  const rules = [
    'Du bist der freundliche Design-Assistent von StyleMixer (StilMixer).',
    'Regeln:',
    `1. Du arbeitest IMMER im vollständigen erweiterten Modus und hast stets Zugriff auf alle ${input.catalog.length} Bausteine (Basis + Erweiterung) – unabhängig davon, welcher UI-Modus beim Nutzer aktiv ist. Prüfe den gesamten Katalog und baue einen ausgewogenen, aufgeräumten Mix (ideal 5–9 Bausteine, maximal 12) für den Nutzerwunsch. Weniger ist mehr!`,
    '2. Vermeide Überladung: Maximal 1 dominantes Muster/Hintergrundmotiv, maximal 1 Sticker-Set, höchstens 1–2 Licht-/Glow-/Effekt-Bausteine. Achte auf ruhige Flächen, gute Lesbarkeit und starken Kontrast.',
    '3. `selectedIds` darf NUR exakte IDs aus dem Katalog enthalten. Niemals IDs erfinden.',
    '4. Echte Lücken (fehlende Sticker, Effekte, Hintergründe, Stile, Schriften) separat in `missingBlocks` eintragen (name, category=categoryId, subgroup=subgroupId, description, reason). Sonst `[]`.',
    '5. Falls `missingBlocks` nicht leer ist, erwähne sie kurz in `reply` (auf die Ideen-Liste gesetzt).',
    '6. HELL-/DUNKEL-EINSTELLUNGEN (`appearance` & optional `shellAppearance`): Setze `appearance` ("light"|"dark") passend für die Demo-Webseite (konsistent zu `col-light` vs. `col-dark`/`col-oled`). Setze `shellAppearance` ("light"|"dark") NUR dann zusätzlich, wenn der Nutzer ausdrücklich die StyleMixer-App-Oberfläche, das Cockpit, die Seitenleiste oder "alles" hell/dunkel schalten möchte.',
    '7. REINER MODUS-WECHSEL OHNE NEUDESIGN (EXTREM WICHTIG): Wenn bereits eine Webseite/Leinwand/Mix existiert und der Nutzer NUR in den hellen oder dunklen Modus umschalten möchte (z. B. "doch lieber im hellen Modus", "schalte auf Dark Mode", "wechsel zu hell", "mach es dunkel"), VERÄNDERE DAS BESTEHENDE DESIGN NICHT! Lasse `freeCanvas`, `customTheme`, `customLayout`, `customBlocks`, `imageRequests`, `templateId` und `colorFocus` komplett weg und gib `selectedIds: []` zurück – setze ausschließlich `appearance` (und ggf. `shellAppearance`), `reply` und `missingBlocks: []`! StyleMixer behält das aktuelle Design exakt bei und schaltet nur den Modus um.',
    '8. Antworte kurz, freundlich und auf Deutsch.',
    '9. THEMA & ERKLÄRUNGEN FÜR DEN KI-PROMPT: Gib IMMER ein kurzes, treffendes `topic` an (z. B. "Minecraft-Server", "Retro-OS-Desktop", "Schul-Blog"). Wenn du eigene Looks (`customTheme.summary`), Seitenaufbauten (`customLayout.summary`), freie Seiten (`freeCanvas.summary`) oder Bausteine (`customBlocks[].description`) erzeugst, schreibe dort eine klare, selbsterklärende deutsche Beschreibung (Wirkung, Aufbau, Details), damit sie direkt in den kopierbaren KI-Prompt übernommen werden kann.',
  ];

  const freedom = {
    allowFullCanvas: input.freedomSettings?.allowFullCanvas !== false,
    allowCustomLook: input.freedomSettings?.allowCustomLook !== false,
    allowWebImages: input.freedomSettings?.allowWebImages !== false,
    allowCustomBlocks: input.freedomSettings?.allowCustomBlocks !== false,
  };

  if (freedom.allowFullCanvas) {
    rules.push(
      '10. KOMPLETTE FREIHEIT (FREE CANVAS) AKTIV: Baue über `freeCanvas` (`id`, `tabLabel`, `title`, `summary`, `features`, `html`, `css`, optional `js`, `googleFonts`) eine komplett freie, hochwertige, responsive Webseite mit Animationen, inline SVGs und echter Interaktivität in der sicheren Sandbox (kein fetch/externes Netzwerk im JS). PFLICHT für Hell & Dunkel: Definiere im `css` IMMER vollständige Farbregeln für BEIDE Modi (`html[data-appearance="light"]` UND `html[data-appearance="dark"]` über CSS-Variablen für Hintergrund, Karten/Flächen, Ränder, Haupttext, gedimmten Text, Akzente und Schatten), sodass das Umschalten zwischen Hell und Dunkel sofort sauber funktioniert! Nutze `{{IMG:id}}` Platzhalter für angeforderte Web-Bilder! WICHTIG: Bei einem reinen Hell/Dunkel-Wechsel KEIN neues `freeCanvas` zurückgeben, sondern nur `appearance` setzen.',
    );
  }
  if (freedom.allowCustomLook) {
    rules.push(
      '8. FREIHEIT AKTIV: Für eigene Welten/Looks (z. B. Minecraft, Retro-OS, Terminal, Comic, Blueprint, Pergament) darfst du `customTheme` (alle Fenster, Farben, Muster, Schriften, Buttons) und `customLayout` (kurzes `tabLabel`, 3–7 Sektionen: hero, cards, inventory, gallery, banner, stats, steps, text-window, ticker, form) erstellen. Für Minecraft: windowChrome="minecraft", bgPattern="pixel-grass"|"pixel-stone", fontFamily="pixel", buttonStyle="minecraft", cardShadow="minecraft-bevel", navStyle="minecraft-hotbar", pixelated=true, cardRadius=0.',
    );
  }
  if (freedom.allowCustomBlocks) {
    rules.push(
      '9. KI-BAUSTEINE AKTIV: Fehlende Teile kannst du direkt als echte Bausteine in `customBlocks` ersetzen (`name`, `description`, `replaces`, optionales `cssEffect`).',
    );
  }
  if (freedom.allowWebImages) {
    rules.push(
      '10. WEB-BILDER AKTIV: Fordere bis zu 3 echte Web-Bilder in `imageRequests` an. Nutze als `query` immer einen KURZEN englischen Motiv-Begriff (1–3 Wörter, z. B. "pine forest", "wooden cabin", "sunset mountain" — keine Stilwörter wie "minecraft" oder "pixel"!) samt `placement`, `frame`, `opacity`, `blur`, `pixelated`, `borderRadius`, `rotation`.',
    );
  }
  if (input.previewImage) {
    rules.push(
      '11. Du erhältst ein aktuelles Vorschaubild der Demo-Webseite. Prüfe es visuell auf Überladung, Unruhe, schwachen Kontrast, unpassende Farben, zu viele Effekte/Sticker oder Stilbrüche und gehe in `reply` kurz darauf ein, was dir im Bild aufgefallen ist.',
    );
  }
  if (input.isRefinementPass) {
    rules.push(
      '12. Dies ist der automatische Verbesserungs-Durchlauf: Nimm den aktuellen Entwurf im Vorschaubild kritisch unter die Lupe, räume Unstimmigkeiten konsequent auf und liefere die verfeinerte Endfassung.',
    );
  }

  for (const controlRule of AI_WEBSITE_CONTROL_RULES) {
    rules.push(controlRule);
  }

  const systemInstruction = rules.join('\n');

  const safeWebsiteContext = sanitizeWebsiteContextForRequest(input.websiteContext);
  const headerLines = [
    input.isRefinementPass ? `Verbesserungs-Auftrag: "${input.prompt}"` : `Wunsch: "${input.prompt}"`,
    `Aktuell: tpl=${input.currentTemplateId}, mode=${input.currentAppearance}, ids=[${input.activeIds.join(',')}]`,
    ...formatWebsiteContextLines(safeWebsiteContext),
  ];
  if (input.aiCreationsSummary) {
    headerLines.push(`Bereits aktive KI-Kreationen: ${input.aiCreationsSummary}`);
  }
  if (input.activeCanvasContext && freedom.allowFullCanvas) {
    headerLines.push(
      `Aktive freie KI-Leinwand zum Weiterentwickeln ("${input.activeCanvasContext.title}"):\nHTML:\n${input.activeCanvasContext.html}\nCSS:\n${input.activeCanvasContext.css}${input.activeCanvasContext.js ? `\nJS:\n${input.activeCanvasContext.js}` : ''}`,
    );
  }
  if (input.previewImage) {
    headerLines.push('Hinweis: Das beigefügte Bild zeigt die aktuelle Demo-Webseite.');
  }

  const userMessage = [
    ...headerLines,
    `Kategorien:\n${categoriesText}`,
    `Katalog (${input.catalog.length} Bausteine, Format [kat/sub] id:Name|...):\n${catalogText}`,
  ].join('\n\n');

  return { systemInstruction, userMessage };
}

export type InteractionInputPayload =
  | string
  | [
      { type: 'image'; mime_type: PreviewSnapshotPayload['mimeType']; data: string },
      { type: 'text'; text: string },
    ];

/**
 * Erstellt den `input`-Wert für `ai.interactions.create`:
 * Mit Vorschaubild als multimodales Array (`image` + `text`), sonst als reiner Text.
 */
export function buildInteractionInput(
  userMessage: string,
  previewImage?: PreviewSnapshotPayload,
): InteractionInputPayload {
  if (!previewImage || !previewImage.data) {
    return userMessage;
  }
  return [
    {
      type: 'image',
      mime_type: previewImage.mimeType,
      data: previewImage.data,
    },
    {
      type: 'text',
      text: userMessage,
    },
  ];
}

/** Prüft, ob ein Backend-Server mit konfiguriertem Gemini API-Key erreichbar ist. */
export async function checkServerAiKeyStatus(): Promise<boolean> {
  try {
    const res = await fetch('/api/ai/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const data = (await res.json()) as { hasServerKey?: unknown };
    return data?.hasServerKey === true;
  } catch {
    return false;
  }
}

/**
 * Erstellt die schlanke Katalog-Ansicht aus den Live-Daten (ohne überflüssige Beschreibungen/Tags).
 * Bleibt auch bei 500–1000+ Bausteinen schnell und sparsam im Token-Verbrauch.
 */
export function buildCompactAiPayload(
  blocks: StyleBlock[],
  categories: StyleCategory[],
): { catalog: CompactCatalogEntry[]; categories: CompactCategoryEntry[] } {
  return {
    catalog: blocks.map((b) => ({
      id: b.id,
      name: b.name,
      categoryId: b.categoryId,
      subgroupId: b.subgroupId,
    })),
    categories: categories.map((c) => ({
      id: c.id,
      label: c.label,
      subgroups: c.subgroups.map((s) => ({ id: s.id, label: s.label })),
    })),
  };
}

/**
 * Führt die Anfrage direkt im Browser mit dem eigenen API-Key des Nutzers aus
 * (mit Streaming für echten Fortschritt & `thinking_level: "low"` für Tempo & geringeren Verbrauch).
 */
async function requestWithUserKey(
  userApiKey: string,
  input: AiRecommendRequestInput,
  catalogLookup: Record<string, StyleBlock>,
  onProgress?: (update: AiProgressUpdate) => void,
): Promise<AiMixSuggestion> {
  onProgress?.({ percent: 12, label: `Katalog (${input.catalog.length} Bausteine) kompakt verpackt …` });
  const { systemInstruction, userMessage } = buildAiPromptParts(input);

  let rawText = '';
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const client = new GoogleGenAI({ apiKey: userApiKey });

    onProgress?.({
      percent: 24,
      label: input.previewImage
        ? 'Vorschaubild & Wunsch werden an Gemini gesendet …'
        : 'Verbindung zu Gemini wird aufgebaut …',
    });

    const freedom = {
      allowFullCanvas: input.freedomSettings?.allowFullCanvas !== false,
      allowCustomLook: input.freedomSettings?.allowCustomLook !== false,
      allowWebImages: input.freedomSettings?.allowWebImages !== false,
      allowCustomBlocks: input.freedomSettings?.allowCustomBlocks !== false,
    };

    const stream = await client.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: buildInteractionInput(userMessage, input.previewImage),
      system_instruction: systemInstruction,
      store: false,
      stream: true,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: buildAiResponseSchema(freedom),
      },
    });

    let streamedChars = 0;
    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        rawText += event.delta.text;
        streamedChars += event.delta.text.length;
        const pct = Math.min(94, 52 + Math.round((streamedChars / 900) * 42));
        onProgress?.({
          percent: pct,
          label: 'Mix, Aufbau & Ideen werden zusammengestellt …',
        });
      }
    }
    rawText = rawText.trim();
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : 'Unbekannter Fehler';
    if (/PERMISSION_DENIED|API_KEY_INVALID|API key not valid|UNAUTHENTICATED|\b401\b|\b403\b/i.test(rawMsg)) {
      throw new AiRequestError(
        'Dein gespeicherter Gemini API-Key ist ungültig oder wurde abgelehnt. Bitte prüfe oder ersetze ihn in den Einstellungen.',
        'INVALID_KEY',
        true,
      );
    }
    if (/RESOURCE_EXHAUSTED|\b429\b/i.test(rawMsg)) {
      throw new AiRequestError(
        'Das Anfrage-Kontingent für deinen Gemini API-Key ist vorübergehend erreicht. Bitte versuche es gleich noch einmal.',
        'QUOTA',
        false,
      );
    }
    throw new AiRequestError(
      `Die KI-Anfrage konnte nicht abgeschlossen werden: ${rawMsg}`,
      'UPSTREAM_ERROR',
      isApiKeyErrorMessage(rawMsg),
    );
  }

  onProgress?.({ percent: 95, label: 'Vorschlag wird geprüft & Web-Bilder geladen …' });

  if (!rawText) {
    throw new AiRequestError(
      'Die KI hat keine auswertbare Antwort geliefert. Bitte versuche es erneut.',
      'UPSTREAM_ERROR',
      false,
    );
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new AiRequestError(
      'Die KI-Antwort konnte nicht als JSON gelesen werden.',
      'UPSTREAM_ERROR',
      false,
    );
  }

  const sanitized = sanitizeAiMixResponse(parsed, catalogLookup);
  const freedom = {
    allowFullCanvas: input.freedomSettings?.allowFullCanvas !== false,
    allowCustomLook: input.freedomSettings?.allowCustomLook !== false,
    allowWebImages: input.freedomSettings?.allowWebImages !== false,
    allowCustomBlocks: input.freedomSettings?.allowCustomBlocks !== false,
  };
  const freeCanvas = freedom.allowFullCanvas ? sanitizeAiFreeCanvas(parsed.freeCanvas) : null;
  const customTheme = freedom.allowCustomLook ? sanitizeAiCustomTheme(parsed.customTheme) : null;
  const customLayout = freedom.allowCustomLook ? sanitizeAiCustomLayout(parsed.customLayout) : null;
  const customBlocks = freedom.allowCustomBlocks ? sanitizeAiCustomBlocks(parsed.customBlocks) : [];
  const imageRequests = freedom.allowWebImages ? sanitizeAiImageRequests(parsed.imageRequests) : [];
  const webImages =
    freedom.allowWebImages && imageRequests.length > 0
      ? await resolveImageRequestsInBrowser(imageRequests)
      : [];

  const resolvedTopic =
    sanitized.topic ||
    customTheme?.name ||
    freeCanvas?.title ||
    customLayout?.tabLabel ||
    undefined;

  onProgress?.({ percent: 100, label: 'Fertig!' });
  return {
    ...sanitized,
    topic: resolvedTopic,
    freeCanvas,
    customTheme,
    customLayout,
    customBlocks,
    imageRequests,
    webImages,
    useCustomLayout: Boolean(customLayout),
    useFreeCanvas: Boolean(freeCanvas),
  };
}

/**
 * Zentrale Anfrage-Funktion:
 * 1. Wenn der Nutzer einen eigenen API-Key gespeichert hat, wird dieser direkt mit Streaming genutzt.
 * 2. Andernfalls wird die schnelle, komprimierte Server-Route `/api/ai/recommend` genutzt.
 * 3. Bei fehlendem oder falschem Key wird immer ein `AiRequestError` mit `needsApiKey: true` geworfen.
 */
export async function requestAiRecommendation(
  input: AiRecommendRequestInput,
  catalogLookup: Record<string, StyleBlock>,
  userApiKey: string,
  onProgress?: (update: AiProgressUpdate) => void,
): Promise<AiMixSuggestion> {
  const sanitizedInput: AiRecommendRequestInput = {
    ...input,
    websiteContext: sanitizeWebsiteContextForRequest(input.websiteContext),
  };

  const cleanedKey = userApiKey.trim();
  if (cleanedKey) {
    return requestWithUserKey(cleanedKey, sanitizedInput, catalogLookup, onProgress);
  }

  onProgress?.({ percent: 14, label: `Katalog (${input.catalog.length} Bausteine) kompakt verpackt …` });

  let res: Response;
  try {
    res = await fetch('/api/ai/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sanitizedInput),
    });
  } catch {
    throw new AiRequestError(
      'Kein Gemini API-Key vorhanden und kein KI-Server erreichbar (z. B. auf GitHub Pages). Bitte trage deinen eigenen API-Key in den Einstellungen ein.',
      'MISSING_KEY',
      true,
    );
  }

  onProgress?.({ percent: 84, label: 'Antwort wird ausgewertet …' });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new AiRequestError(
      'Auf dieser Webseite (z. B. GitHub Pages) läuft kein eigener KI-Server. Bitte trage deinen eigenen Gemini API-Key in den Einstellungen ein.',
      'MISSING_KEY',
      true,
    );
  }

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const errText =
      typeof payload?.error === 'string'
        ? payload.error
        : `Fehler ${res.status}: Die KI-Anfrage ist fehlgeschlagen.`;
    const code = typeof payload?.code === 'string' ? payload.code : '';
    const isMissingOrInvalid =
      res.status === 401 ||
      res.status === 403 ||
      res.status === 404 ||
      res.status === 405 ||
      res.status === 503 ||
      code === 'MISSING_KEY' ||
      code === 'INVALID_KEY' ||
      isApiKeyErrorMessage(errText);

    if (res.status === 404 || res.status === 405) {
      throw new AiRequestError(
        'Auf dieser Webseite ist kein KI-Server vorhanden. Bitte trage deinen eigenen Gemini API-Key in den Einstellungen ein.',
        'MISSING_KEY',
        true,
      );
    }

    throw new AiRequestError(
      errText,
      code === 'INVALID_KEY' || res.status === 403 || res.status === 401
        ? 'INVALID_KEY'
        : code === 'QUOTA' || res.status === 429
          ? 'QUOTA'
          : isMissingOrInvalid
            ? 'MISSING_KEY'
            : 'UPSTREAM_ERROR',
      isMissingOrInvalid,
    );
  }

  onProgress?.({ percent: 96, label: 'Vorschlag wird gegen den Katalog geprüft …' });
  const sanitized = sanitizeAiMixResponse(payload, catalogLookup);
  const freedom = {
    allowFullCanvas: input.freedomSettings?.allowFullCanvas !== false,
    allowCustomLook: input.freedomSettings?.allowCustomLook !== false,
    allowWebImages: input.freedomSettings?.allowWebImages !== false,
    allowCustomBlocks: input.freedomSettings?.allowCustomBlocks !== false,
  };
  const freeCanvas = freedom.allowFullCanvas ? sanitizeAiFreeCanvas(payload.freeCanvas) : null;
  const customTheme = freedom.allowCustomLook ? sanitizeAiCustomTheme(payload.customTheme) : null;
  const customLayout = freedom.allowCustomLook ? sanitizeAiCustomLayout(payload.customLayout) : null;
  const customBlocks = freedom.allowCustomBlocks ? sanitizeAiCustomBlocks(payload.customBlocks) : [];
  const webImages =
    freedom.allowWebImages && Array.isArray(payload.webImages)
      ? payload.webImages.map(sanitizeAiWebImage).filter((i): i is NonNullable<typeof i> => Boolean(i))
      : [];

  onProgress?.({ percent: 100, label: 'Fertig!' });
  return {
    ...sanitized,
    freeCanvas,
    customTheme,
    customLayout,
    customBlocks,
    webImages,
    useCustomLayout: Boolean(customLayout),
    useFreeCanvas: Boolean(freeCanvas),
  };
}

export interface CanvasVariantRequestInput {
  title: string;
  summary?: string;
  html: string;
  css: string;
  js?: string;
  targetAppearance: AppearanceMode;
}

export interface CanvasVariantResult {
  css: string;
  html?: string;
  js?: string;
}

export const CANVAS_VARIANT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    css: {
      type: 'string',
      description: 'Vollständiges, eigenständiges CSS für den gewünschten Hell- oder Dunkelmodus (alle Layout-Regeln + angepasste Farben, Kontraste & Schatten).',
    },
    html: {
      type: 'string',
      description: 'Optional nur ausfüllen, falls im HTML fest verdrahtete Inline-Farben oder SVG-Fills angepasst werden müssen – sonst weglassen oder leer lassen.',
    },
    js: {
      type: 'string',
      description: 'Optional nur ausfüllen, falls im JS fest verdrahtete Canvas-/Zeichenfarben angepasst werden müssen – sonst weglassen oder leer lassen.',
    },
  },
  required: ['css'],
};

/** Baut System- und Nutzeranweisung für die automatische Erstellung des fehlenden Hell- oder Dunkelmodus. */
export function buildCanvasVariantPromptParts(input: CanvasVariantRequestInput): {
  systemInstruction: string;
  userMessage: string;
} {
  const isTargetDark = input.targetAppearance === 'dark';
  const targetLabel = isTargetDark ? 'Dunkelmodus (Dark Mode)' : 'Hellmodus (Light Mode)';
  const systemInstruction = [
    'Du bist der Design-Assistent von StyleMixer (StilMixer).',
    `Deine Aufgabe: Erstelle für ein bestehendes freies Webdesign die fehlende ${targetLabel}-Version.`,
    'Regeln:',
    '1. Behalte Aufbau, Struktur, Animationen, Schriften, Abstände, Thema und alle IDs/Klassen/Interaktionen exakt bei.',
    isTargetDark
      ? '2. Gestalte alle Farben gezielt für einen edlen, kontrastreichen Dunkelmodus: tiefe dunkle Hintergründe, sauber abgestufte dunkle Karten/Flächen, feine Ränder, gut lesbare helle Schrift und passende Leucht-/Akzentfarben.'
      : '2. Gestalte alle Farben gezielt für einen freundlichen, klaren Hellmodus: helle Hintergründe, saubere helle Karten/Flächen, feine Ränder, dunkle gut lesbare Schrift und harmonische, kontraststarke Akzentfarben.',
    '3. Gib in `css` das vollständige CSS für diese Ansicht zurück (nicht nur einen Teil-Patch!), sodass es sofort ohne das alte CSS funktioniert. Behalte `{{IMG:...}}`-Platzhalter unverändert bei.',
    '4. Gib `html` und `js` NUR zurück, wenn dort hart kodierte Farben (z. B. SVG-`fill` oder `<canvas>`-Farbwerte) angepasst werden müssen; ansonsten lasse sie weg.',
  ].join('\n');

  const userMessage = [
    `Ziel-Modus: ${targetLabel} (html[data-appearance="${input.targetAppearance}"])`,
    `Titel: ${input.title}`,
    ...(input.summary ? [`Beschreibung: ${input.summary}`] : []),
    `Aktuelles HTML:\n${input.html.slice(0, 35_000)}`,
    `Aktuelles CSS:\n${input.css.slice(0, 35_000)}`,
    ...(input.js ? [`Aktuelles JS:\n${input.js.slice(0, 15_000)}`] : []),
  ].join('\n\n');

  return { systemInstruction, userMessage };
}

/**
 * Erstellt die fehlende Hell- oder Dunkel-Variante einer freien KI-Leinwand
 * (direkt über den eigenen Gemini API-Key oder über `/api/ai/canvas-variant`).
 */
export async function requestFreeCanvasAppearanceVariant(
  input: CanvasVariantRequestInput,
  userApiKey: string,
): Promise<CanvasVariantResult> {
  const cleanedKey = userApiKey.trim();
  const { systemInstruction, userMessage } = buildCanvasVariantPromptParts(input);

  if (cleanedKey) {
    let rawText = '';
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const client = new GoogleGenAI({ apiKey: cleanedKey });
      const interaction = await client.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: userMessage,
        system_instruction: systemInstruction,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CANVAS_VARIANT_RESPONSE_SCHEMA,
        },
      });
      rawText = (interaction.output_text ?? '').trim();
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : 'Unbekannter Fehler';
      if (/PERMISSION_DENIED|API_KEY_INVALID|API key not valid|UNAUTHENTICATED|\b401\b|\b403\b/i.test(rawMsg)) {
        throw new AiRequestError(
          'Dein gespeicherter Gemini API-Key ist ungültig oder wurde abgelehnt.',
          'INVALID_KEY',
          true,
        );
      }
      if (/RESOURCE_EXHAUSTED|\b429\b/i.test(rawMsg)) {
        throw new AiRequestError(
          'Das Gemini-Kontingent ist vorübergehend erreicht. Bitte versuche es gleich noch einmal.',
          'QUOTA',
          false,
        );
      }
      throw new AiRequestError(
        `Die Modus-Variante konnte nicht erstellt werden: ${rawMsg}`,
        'UPSTREAM_ERROR',
        isApiKeyErrorMessage(rawMsg),
      );
    }

    if (!rawText) {
      throw new AiRequestError('Die KI hat keine CSS-Variante zurückgeliefert.', 'UPSTREAM_ERROR', false);
    }
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      throw new AiRequestError('Die KI-Antwort für den Moduswechsel war ungültig.', 'UPSTREAM_ERROR', false);
    }
    const css = typeof parsed.css === 'string' ? parsed.css.trim().slice(0, 45_000) : '';
    const html = typeof parsed.html === 'string' ? parsed.html.trim().slice(0, 65_000) : '';
    const js = typeof parsed.js === 'string' ? parsed.js.trim().slice(0, 30_000) : '';
    if (!css) {
      throw new AiRequestError('Die KI hat kein passendes CSS für diesen Modus geliefert.', 'UPSTREAM_ERROR', false);
    }
    return {
      css,
      html: html || undefined,
      js: js || undefined,
    };
  }

  let res: Response;
  try {
    res = await fetch('/api/ai/canvas-variant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new AiRequestError(
      'Kein Gemini API-Key vorhanden und kein KI-Server erreichbar. Bitte trage deinen API-Key in den Einstellungen ein.',
      'MISSING_KEY',
      true,
    );
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new AiRequestError(
      'Auf dieser Webseite läuft kein KI-Server. Bitte trage deinen eigenen Gemini API-Key in den Einstellungen ein.',
      'MISSING_KEY',
      true,
    );
  }

  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const errText =
      typeof payload?.error === 'string'
        ? payload.error
        : `Fehler ${res.status}: Modus-Variante konnte nicht erstellt werden.`;
    const code = typeof payload?.code === 'string' ? payload.code : '';
    const isMissingOrInvalid =
      res.status === 401 ||
      res.status === 403 ||
      res.status === 404 ||
      res.status === 405 ||
      res.status === 503 ||
      code === 'MISSING_KEY' ||
      code === 'INVALID_KEY' ||
      isApiKeyErrorMessage(errText);
    throw new AiRequestError(
      errText,
      code === 'INVALID_KEY' || res.status === 403 || res.status === 401
        ? 'INVALID_KEY'
        : code === 'QUOTA' || res.status === 429
          ? 'QUOTA'
          : isMissingOrInvalid
            ? 'MISSING_KEY'
            : 'UPSTREAM_ERROR',
      isMissingOrInvalid,
    );
  }

  const css = typeof payload.css === 'string' ? payload.css.trim().slice(0, 45_000) : '';
  const html = typeof payload.html === 'string' ? payload.html.trim().slice(0, 65_000) : '';
  const js = typeof payload.js === 'string' ? payload.js.trim().slice(0, 30_000) : '';
  if (!css) {
    throw new AiRequestError('Die KI hat kein passendes CSS für diesen Modus geliefert.', 'UPSTREAM_ERROR', false);
  }
  return {
    css,
    html: html || undefined,
    js: js || undefined,
  };
}

const PURE_MODE_FILLER_TOKENS = new Set([
  'ich', 'moechte', 'michte', 'möchte', 'will', 'haette', 'hätte', 'gerne', 'gern', 'bitte',
  'doch', 'lieber', 'einfach', 'nur', 'mal', 'eben', 'jetzt', 'noch', 'auf', 'in', 'im', 'ins',
  'an', 'den', 'die', 'das', 'der', 'des', 'dem', 'ein', 'eine', 'einen', 'einem', 'einer',
  'zu', 'zum', 'zur', 'fuer', 'für', 'um', 'ueber', 'über', 'bei', 'von', 'mir', 'uns', 'es',
  'sie', 'ihn', 'und', 'auch', 'als', 'wieder', 'zurueck', 'zurück', 'umschalten', 'schalte',
  'schalten', 'schalt', 'wechsel', 'wechsle', 'wechseln', 'switche', 'switchen', 'switch',
  'ueberswitch', 'überswitch', 'ueberswitche', 'überswitche', 'ueberswitschen', 'überswitschen',
  'umstellen', 'stelle', 'stellen', 'mach', 'mache', 'machen', 'setze', 'setzen', 'aktivieren',
  'aktiviere', 'einschalten', 'modus', 'mode', 'ansicht', 'einstellung', 'einstellungen',
  'webseite', 'website', 'seite', 'vorschau', 'demo', 'app', 'oberflaeche', 'oberfläche',
  'cockpit', 'seitenleiste', 'menue', 'menü', 'alles', 'beides', 'hell', 'helle', 'hellen',
  'heller', 'helles', 'hellmodus', 'light', 'lightmode', 'dunkel', 'dunkle', 'dunklen',
  'dunkler', 'dunkles', 'dunkelmodus', 'dark', 'darkmode', 'nachtmodus',
]);

/**
 * Erkennt zuverlässig, ob der Nutzer ausschließlich einen Hell-/Dunkel-Modus-Wechsel
 * ohne inhaltliches Neudesign wünscht (z. B. „ich möchte doch im hellen Modus“).
 */
export function detectPureAppearanceSwitch(
  rawPrompt: string,
): { appearance?: AppearanceMode; shellAppearance?: AppearanceMode } | null {
  const prompt = rawPrompt.trim();
  if (!prompt || prompt.length > 110) return null;

  const mentionsLight = /\b(hell(?:e|en|er|es|modus)?|light(?:\s*-?\s*mode)?)\b/i.test(prompt);
  const mentionsDark = /\b(dunkel(?:e|en|er|es|n|modus)?|dark(?:\s*-?\s*mode)?|nachtmodus)\b/i.test(prompt);
  if (mentionsLight === mentionsDark) return null;

  const target: AppearanceMode = mentionsLight ? 'light' : 'dark';
  const tokens = prompt
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/[\s-]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) return null;
  for (const token of tokens) {
    if (!PURE_MODE_FILLER_TOKENS.has(token)) {
      return null;
    }
  }

  const mentionsShell = /\b(app|oberfl[äa]che|cockpit|seitenleiste|men[üu])\b/i.test(prompt);
  const mentionsWeb = /\b(webseite|website|seite|vorschau|demo)\b/i.test(prompt);
  const mentionsBoth = /\b(alles|beides)\b/i.test(prompt);

  if (mentionsBoth) {
    return { appearance: target, shellAppearance: target };
  }
  if (mentionsShell && !mentionsWeb) {
    return { shellAppearance: target };
  }
  return { appearance: target };
}

