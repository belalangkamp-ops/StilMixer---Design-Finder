import {
  AiFreedomSettings,
  AiMixSuggestion,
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
        css: { type: 'string' },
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
      description: 'light | dark (nur Demo-Webseite)',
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
    '1. Prüfe den gesamten Katalog und baue einen ausgewogenen, aufgeräumten Mix (ideal 5–9 Bausteine, maximal 12) für den Nutzerwunsch. Weniger ist mehr!',
    '2. Vermeide Überladung: Maximal 1 dominantes Muster/Hintergrundmotiv, maximal 1 Sticker-Set, höchstens 1–2 Licht-/Glow-/Effekt-Bausteine. Achte auf ruhige Flächen, gute Lesbarkeit und starken Kontrast.',
    '3. `selectedIds` darf NUR exakte IDs aus dem Katalog enthalten. Niemals IDs erfinden.',
    '4. Echte Lücken (fehlende Sticker, Effekte, Hintergründe, Stile, Schriften) separat in `missingBlocks` eintragen (name, category=categoryId, subgroup=subgroupId, description, reason). Sonst `[]`.',
    '5. Falls `missingBlocks` nicht leer ist, erwähne sie kurz in `reply` (auf die Ideen-Liste gesetzt).',
    '6. `appearance` (light|dark, nur Demo-Webseite) konsistent zu Polaritäts-Bausteinen (`col-light` vs. `col-dark`/`col-oled`). Passende `templateId` und optional `colorFocus`.',
    '7. Antworte kurz, freundlich und auf Deutsch.',
    '8. THEMA & ERKLÄRUNGEN FÜR DEN KI-PROMPT: Gib IMMER ein kurzes, treffendes `topic` an (z. B. "Minecraft-Server", "Retro-OS-Desktop", "Schul-Blog"). Wenn du eigene Looks (`customTheme.summary`), Seitenaufbauten (`customLayout.summary`), freie Seiten (`freeCanvas.summary`) oder Bausteine (`customBlocks[].description`) erzeugst, schreibe dort eine klare, selbsterklärende deutsche Beschreibung (Wirkung, Aufbau, Details), damit sie direkt in den kopierbaren KI-Prompt übernommen werden kann.',
  ];

  const freedom = {
    allowFullCanvas: input.freedomSettings?.allowFullCanvas !== false,
    allowCustomLook: input.freedomSettings?.allowCustomLook !== false,
    allowWebImages: input.freedomSettings?.allowWebImages !== false,
    allowCustomBlocks: input.freedomSettings?.allowCustomBlocks !== false,
  };

  if (freedom.allowFullCanvas) {
    rules.push(
      '7. KOMPLETTE FREIHEIT (FREE CANVAS) AKTIV: Baue über `freeCanvas` (`id`, `tabLabel`, `title`, `summary`, `features`, `html`, `css`, optional `js`, `googleFonts`) eine komplett freie, hochwertige, responsive Webseite mit Animationen, inline SVGs und echter Interaktivität in der sicheren Sandbox (kein fetch/externes Netzwerk im JS; `html[data-appearance="light"]` / `dark` gern unterstützen). Nutze `{{IMG:id}}` Platzhalter für angeforderte Web-Bilder!',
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

  const systemInstruction = rules.join('\n');

  const headerLines = [
    input.isRefinementPass ? `Verbesserungs-Auftrag: "${input.prompt}"` : `Wunsch: "${input.prompt}"`,
    `Aktuell: tpl=${input.currentTemplateId}, mode=${input.currentAppearance}, ids=[${input.activeIds.join(',')}]`,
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
  const cleanedKey = userApiKey.trim();
  if (cleanedKey) {
    return requestWithUserKey(cleanedKey, input, catalogLookup, onProgress);
  }

  onProgress?.({ percent: 14, label: `Katalog (${input.catalog.length} Bausteine) kompakt verpackt …` });

  let res: Response;
  try {
    res = await fetch('/api/ai/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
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
