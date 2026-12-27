import {
  AiMixSuggestion,
  AppearanceMode,
  DemoTemplateId,
  StyleBlock,
  StyleCategory,
} from '../types/style';
import { sanitizeAiMixResponse } from './missingBlocks';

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
}

export const AI_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Kurze, freundliche deutsche Antwort (Mix erklärt + ggf. fehlende Ideen erwähnt).',
    },
    selectedIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Nur exakte IDs aus dem Katalog (3–14 Stück). Nie erfinden.',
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

  const systemInstruction = [
    'Du bist der freundliche Design-Assistent von StyleMixer (StilMixer).',
    'Regeln:',
    '1. Prüfe den gesamten Katalog und baue einen harmonischen Mix (3–14 Bausteine) für den Nutzerwunsch.',
    '2. `selectedIds` darf NUR exakte IDs aus dem Katalog enthalten. Niemals IDs erfinden.',
    '3. Echte Lücken (fehlende Sticker, Effekte, Hintergründe, Stile, Schriften) separat in `missingBlocks` eintragen (name, category=categoryId, subgroup=subgroupId, description, reason). Sonst `[]`.',
    '4. Falls `missingBlocks` nicht leer ist, erwähne sie kurz in `reply` (auf die Ideen-Liste gesetzt).',
    '5. `appearance` (light|dark, nur Demo-Webseite) konsistent zu Polaritäts-Bausteinen (`col-light` vs. `col-dark`/`col-oled`). Passende `templateId` und optional `colorFocus`.',
    '6. Antworte kurz, freundlich und auf Deutsch.',
  ].join('\n');

  const userMessage = [
    `Wunsch: "${input.prompt}"`,
    `Aktuell: tpl=${input.currentTemplateId}, mode=${input.currentAppearance}, ids=[${input.activeIds.join(',')}]`,
    `Kategorien:\n${categoriesText}`,
    `Katalog (${input.catalog.length} Bausteine, Format [kat/sub] id:Name|...):\n${catalogText}`,
  ].join('\n\n');

  return { systemInstruction, userMessage };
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

    onProgress?.({ percent: 24, label: 'Verbindung zu Gemini wird aufgebaut …' });

    const stream = await client.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: userMessage,
      system_instruction: systemInstruction,
      store: false,
      stream: true,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: AI_RESPONSE_SCHEMA,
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
          label: 'Mix & fehlende Ideen werden zusammengestellt …',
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

  onProgress?.({ percent: 96, label: 'Vorschlag wird gegen den Katalog geprüft …' });

  if (!rawText) {
    throw new AiRequestError(
      'Die KI hat keine auswertbare Antwort geliefert. Bitte versuche es erneut.',
      'UPSTREAM_ERROR',
      false,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new AiRequestError(
      'Die KI-Antwort konnte nicht als JSON gelesen werden.',
      'UPSTREAM_ERROR',
      false,
    );
  }

  const sanitized = sanitizeAiMixResponse(parsed, catalogLookup);
  onProgress?.({ percent: 100, label: 'Fertig!' });
  return sanitized;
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

  const payload = (await res.json().catch(() => ({}))) as {
    error?: unknown;
    code?: unknown;
  };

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
  onProgress?.({ percent: 100, label: 'Fertig!' });
  return sanitized;
}
