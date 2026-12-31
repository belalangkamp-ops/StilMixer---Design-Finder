import 'dotenv/config';
import express from 'express';
import { createServer as createHttpServer } from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';
import {
  sanitizeAiCustomBlocks,
  sanitizeAiCustomLayout,
  sanitizeAiCustomTheme,
  sanitizeAiFreeCanvas,
  sanitizeAiImageRequests,
  isSafeHttpsImageUrl,
} from './src/utils/aiCreations';
import {
  cleanSpokenTranscriptLocal,
  normalizeAudioMimeType,
  VOICE_CLEANUP_SYSTEM_INSTRUCTION,
} from './src/utils/voiceInput';
import {
  AI_WEBSITE_CONTROL_RULES,
  AI_WEBSITE_CONTROL_SCHEMA_PROPERTIES,
  buildCanvasVariantPromptParts,
  CANVAS_VARIANT_RESPONSE_SCHEMA,
  formatWebsiteContextLines,
} from './src/utils/aiRecommend';
import {
  sanitizeAiAppActions,
  sanitizeAiApprovalRequest,
  sanitizeWebsiteContextForRequest,
} from './src/utils/aiControl';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Pre-recorded audio transcription requires v1beta
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface CatalogItemInput {
  id: string;
  name: string;
  categoryId: string;
  subgroupId: string;
  description?: string;
  tags?: string[];
}

interface CategoryInput {
  id: string;
  label: string;
  subgroups: { id: string; label: string }[];
}

function buildResponseSchema(freedom: {
  allowFullCanvas: boolean;
  allowCustomLook: boolean;
  allowWebImages: boolean;
  allowCustomBlocks: boolean;
}) {
  const properties: Record<string, unknown> = {
    reply: {
      type: 'string',
      description: 'Kurze, freundliche deutsche Antwort.',
    },
    topic: {
      type: 'string',
      description: 'Kurzes Thema bzw. Projekt-Motto auf Deutsch (z. B. "Minecraft-Server", "Cyberpunk-Dashboard", "Bäckerei-Shop"), damit der KI-Prompt es direkt übernehmen kann.',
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
  };

  if (freedom.allowFullCanvas) {
    properties.freeCanvas = {
      type: 'object',
      description: 'Komplett frei gestaltete Webseite (HTML, CSS, SVG, Animationen & optionales interaktives JS) für die sichere Sandbox-Vorschau. Nutze dieses Feld großzügig für kreative, thematische, interaktive oder völlig eigenständige Wünsche!',
      properties: {
        id: { type: 'string' },
        tabLabel: { type: 'string', description: 'Kurzer Tab-Name (max. 20 Zeichen), z. B. "Minecraft-Welt"' },
        title: { type: 'string' },
        summary: { type: 'string', description: 'Kurze deutsche Beschreibung (max. 160 Zeichen)' },
        features: {
          type: 'array',
          items: { type: 'string' },
          description: 'Max. 5 kurze Stichworte z. B. ["HTML+CSS","Animation","Interaktiv","SVG"]',
        },
        html: {
          type: 'string',
          description: 'Reines HTML-Body-Fragment ohne <html>/<head>/<body>. Darf inline SVG, interaktive Elemente und {{IMG:bildId}} Platzhalter nutzen.',
        },
        css: {
          type: 'string',
          description: 'Vollständiges, modernes, responsives CSS inkl. @keyframes, Variablen, Media Queries und PFLICHT-Regeln für BOTH html[data-appearance="light"] UND html[data-appearance="dark"] (Farben, Flächen, Rahmen, Kontrast).',
        },
        js: {
          type: 'string',
          description: 'Optionales Vanilla-JavaScript für echte Interaktivität (Tabs, Inventar-Klicks, Modal, Filter, Zähler, Canvas-Partikel, Mini-Game usw.). Kein fetch/external network.',
        },
        googleFonts: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional bis zu 2 Google Font Namen (z. B. ["Silkscreen","JetBrains Mono"]).',
        },
      },
      required: ['tabLabel', 'title', 'html', 'css'],
    };
  }

  if (freedom.allowCustomLook) {
    properties.customTheme = {
      type: 'object',
      description: 'Optionaler komplett eigener Look außerhalb der Bausteine (z. B. Minecraft, Retro-OS, Terminal, Comic). Null wenn Standard-Bausteine reichen.',
      properties: {
        name: { type: 'string' },
        summary: { type: 'string' },
        bg: { type: 'string' },
        bgPattern: { type: 'string', description: 'none|grid|pixel-grass|pixel-stone|dots|stripes|scanlines|stars|wood-grain|blueprint|checker' },
        bgPatternColor: { type: 'string' },
        bgSize: { type: 'number' },
        surface: { type: 'string' },
        surfaceAlt: { type: 'string' },
        surfaceBorder: { type: 'string' },
        surfaceBorderWidth: { type: 'number' },
        surfaceBorderStyle: { type: 'string', description: 'solid|dashed|dotted|double|ridge|groove|outset|inset' },
        windowChrome: { type: 'string', description: 'default|minecraft|retro-os|terminal|blueprint|comic|glass-hud|parchment|neon-frame' },
        cardShadow: { type: 'string', description: 'none|soft|pixel-hard|minecraft-bevel|neon|comic' },
        cardRadius: { type: 'number' },
        buttonRadius: { type: 'number' },
        buttonStyle: { type: 'string', description: 'default|minecraft|retro-bevel|pill|outline|comic|neon|glass' },
        text: { type: 'string' },
        muted: { type: 'string' },
        accent: { type: 'string' },
        accent2: { type: 'string' },
        accentText: { type: 'string' },
        fontFamily: { type: 'string', description: 'sans|pixel|mono|serif|rounded|display|comic|handwriting' },
        headingTransform: { type: 'string', description: 'none|uppercase|lowercase' },
        pixelated: { type: 'boolean' },
        letterSpacing: { type: 'number' },
        navStyle: { type: 'string', description: 'default|minecraft-hotbar|retro-bar|minimal|floating|terminal-bar' },
        extraEffect: { type: 'string', description: 'none|scanlines|vignette|floating-pixels|crt-glow|sparkle|paper-grain' },
      },
      required: ['name', 'bg', 'surface', 'surfaceBorder', 'windowChrome', 'text', 'accent', 'fontFamily'],
    };

    properties.customLayout = {
      type: 'object',
      description: 'Optionaler komplett eigener Seitenaufbau für den Tab „KI-Aufbau“. Null wenn ein Standard-Aufbau passt.',
      properties: {
        id: { type: 'string' },
        tabLabel: { type: 'string', description: 'Kurze Überschrift (max 24 Zeichen), z. B. Minecraft-Welt' },
        summary: { type: 'string', description: 'Klare Erklärung auf Deutsch (1–2 Sätze), wie der Aufbau aufgebaut ist und wirkt — wird automatisch in den KI-Prompt übernommen.' },
        brand: { type: 'string' },
        badge: { type: 'string' },
        navLinks: { type: 'array', items: { type: 'string' } },
        navCta: { type: 'string' },
        footerNote: { type: 'string' },
        sections: {
          type: 'array',
          description: '3–7 strukturierte Sektionen (type: hero | cards | inventory | gallery | banner | stats | steps | text-window | ticker | form).',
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
      description: 'Eigene KI-Bausteine, die fehlende Funktionen/Optik ersetzen (max. 6).',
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
      description: 'Bis zu 3 englische Suchbegriffe für echte Web-Bilder (Wikimedia Commons) samt Rahmen-/Filter-Einstellungen.',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          query: { type: 'string', description: 'Kurzer englischer Motiv-Suchbegriff (1–3 Wörter, z. B. "pine forest", "wooden cabin", "neon city")' },
          alt: { type: 'string' },
          placement: { type: 'string', description: 'background|hero|banner|card|floating' },
          frame: { type: 'string', description: 'none|thin|thick|pixel|neon|glass|double|polaroid|dashed|wooden' },
          borderColor: { type: 'string' },
          borderRadius: { type: 'number' },
          opacity: { type: 'number', description: '0.1 bis 1' },
          blur: { type: 'number', description: '0 bis 20' },
          grayscale: { type: 'number', description: '0 bis 100' },
          saturate: { type: 'number', description: '0 bis 200' },
          contrast: { type: 'number', description: '50 bis 200' },
          brightness: { type: 'number', description: '30 bis 180' },
          pixelated: { type: 'boolean' },
          shadow: { type: 'string', description: 'none|soft|hard-pixel|glow' },
          overlayTint: { type: 'string' },
          rotation: { type: 'number', description: '-12 bis 12' },
          widthPercent: { type: 'number', description: '20 bis 100' },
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

async function fetchWikipediaPageImagesServer(
  host: 'en.wikipedia.org' | 'de.wikipedia.org',
  query: string,
  limit: number,
  credit: string,
): Promise<{ url: string; title: string; credit: string }[]> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrlimit: String(Math.max(4, Math.min(10, limit * 3))),
    gsrsearch: query,
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '960',
  });
  try {
    const res = await fetch(`https://${host}/w/api.php?${params.toString()}`, {
      headers: { 'User-Agent': 'StilMixer/1.0 (https://github.com/belalangkamp-ops/StilMixer---Design-Finder)' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      error?: unknown;
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            index?: number;
            thumbnail?: { source?: string };
          }
        >;
      };
    };
    if (data.error) return [];
    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999),
    );
    const out: { url: string; title: string; credit: string }[] = [];
    for (const page of pages) {
      const url = page.thumbnail?.source || '';
      if (!url || !isSafeHttpsImageUrl(url)) continue;
      if (/\.svg(\.png)?(\?|$)/i.test(url)) continue;
      out.push({
        url,
        title: (page.title || query).slice(0, 80),
        credit,
      });
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

const NOISY_IMAGE_WORDS = new Set([
  'minecraft', 'roblox', 'fortnite', 'pixel', 'pixelated', 'voxel', 'style',
  'aesthetic', 'theme', 'themed', 'background', 'wallpaper', 'banner', 'hero',
  'photo', 'image', 'picture', 'illustration', 'art', 'hd', '4k', 'realistic',
  'cute', 'cool', 'modern', 'minimal', 'minimalist', 'green', 'blue', 'dark', 'light',
]);

function buildImageQueryCandidates(raw: string): string[] {
  const cleaned = raw.trim().slice(0, 80);
  if (!cleaned) return [];
  const candidates: string[] = [cleaned];
  const words = cleaned.toLowerCase().split(/[^a-z0-9äöüß]+/).filter((w) => w.length >= 3);
  const core = words.filter((w) => !NOISY_IMAGE_WORDS.has(w));
  if (core.length >= 2) {
    const two = core.slice(0, 2).join(' ');
    if (two !== cleaned.toLowerCase()) candidates.push(two);
  }
  if (core.length >= 1) {
    const one = core[0];
    if (!candidates.some((c) => c.toLowerCase() === one)) candidates.push(one);
  }
  return candidates.slice(0, 3);
}

async function searchWikimediaCommonsOnce(
  cleaned: string,
  limit: number,
): Promise<{ url: string; title: string; credit: string }[]> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: String(Math.max(1, Math.min(8, limit * 2))),
    gsrsearch: `${cleaned} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
    iiurlwidth: '960',
  });

  try {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      headers: { 'User-Agent': 'StilMixer/1.0 (https://github.com/belalangkamp-ops/StilMixer---Design-Finder)' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      error?: unknown;
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: { url?: string; thumburl?: string; mime?: string }[];
          }
        >;
      };
    };
    if (data.error) return [];
    const pages = Object.values(data.query?.pages ?? {});
    const out: { url: string; title: string; credit: string }[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      if (info.mime && !/^image\/(jpeg|png|webp)$/i.test(info.mime)) continue;
      const url = info.thumburl || info.url || '';
      if (!isSafeHttpsImageUrl(url)) continue;
      out.push({
        url,
        title: (page.title || cleaned).replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, ''),
        credit: 'Wikimedia Commons',
      });
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function searchWikimediaCommonsServer(
  query: string,
  limit = 4,
): Promise<{ url: string; title: string; credit: string }[]> {
  const candidates = buildImageQueryCandidates(query);
  for (const candidate of candidates) {
    const commonsHits = await searchWikimediaCommonsOnce(candidate, limit);
    if (commonsHits.length > 0) return commonsHits;
    const enHits = await fetchWikipediaPageImagesServer('en.wikipedia.org', candidate, limit, 'Wikipedia / Wikimedia');
    if (enHits.length > 0) return enHits;
    const deHits = await fetchWikipediaPageImagesServer('de.wikipedia.org', candidate, limit, 'Wikipedia / Wikimedia');
    if (deHits.length > 0) return deHits;
  }
  return [];
}

function sanitizeCatalog(raw: unknown): CatalogItemInput[] {
  if (!Array.isArray(raw)) return [];
  const out: CatalogItemInput[] = [];
  for (const item of raw.slice(0, 2500)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 80) : '';
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 100) : '';
    const categoryId = typeof obj.categoryId === 'string' ? obj.categoryId.trim().slice(0, 40) : '';
    const subgroupId = typeof obj.subgroupId === 'string' ? obj.subgroupId.trim().slice(0, 50) : '';
    if (!id || !name || !categoryId) continue;
    const description = typeof obj.description === 'string' ? obj.description.trim().slice(0, 140) : '';
    const tags = Array.isArray(obj.tags)
      ? obj.tags.filter((t): t is string => typeof t === 'string').slice(0, 6).map((t) => t.slice(0, 30))
      : [];
    out.push({ id, name, categoryId, subgroupId, description, tags });
  }
  return out;
}

function sanitizeCategories(raw: unknown): CategoryInput[] {
  if (!Array.isArray(raw)) return [];
  const out: CategoryInput[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === 'string' ? obj.id.trim().slice(0, 40) : '';
    const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 80) : '';
    if (!id || !label) continue;
    const subgroups = Array.isArray(obj.subgroups)
      ? obj.subgroups
          .slice(0, 30)
          .filter((s): s is Record<string, unknown> => Boolean(s) && typeof s === 'object')
          .map((s) => ({
            id: typeof s.id === 'string' ? s.id.trim().slice(0, 50) : '',
            label: typeof s.label === 'string' ? s.label.trim().slice(0, 80) : '',
          }))
          .filter((s) => s.id && s.label)
      : [];
    out.push({ id, label, subgroups });
  }
  return out;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BASE64_LENGTH = 1_500_000;
const BASE64_PATTERN = /^[A-Za-z0-9+/=]+$/;

interface PreviewImageInput {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: string;
}

function sanitizePreviewImage(
  raw: unknown,
): { ok: true; value?: PreviewImageInput } | { ok: false; error: string } {
  if (raw === undefined || raw === null) {
    return { ok: true };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Ungültiges Vorschaubild-Format.' };
  }
  const obj = raw as Record<string, unknown>;
  const mimeType = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return { ok: false, error: 'Nicht unterstütztes Bildformat für die Vorschau.' };
  }
  const data = typeof obj.data === 'string' ? obj.data.trim() : '';
  if (!data || data.length > MAX_IMAGE_BASE64_LENGTH || !BASE64_PATTERN.test(data)) {
    return { ok: false, error: 'Das Vorschaubild ist leer, fehlerhaft oder zu groß.' };
  }
  return {
    ok: true,
    value: {
      mimeType: mimeType as PreviewImageInput['mimeType'],
      data,
    },
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/ai/status', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const hasServerKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
    return res.json({ hasServerKey });
  });

  app.post('/api/ai/transcribe', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          code: 'MISSING_KEY',
          error: 'Es ist aktuell kein Gemini API-Key hinterlegt. Bitte trage deinen eigenen API-Key in den Einstellungen ein.',
        });
      }

      const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType : 'audio/webm';
      const mimeType = normalizeAudioMimeType(rawMime);

      if (!audioBase64 || audioBase64.length > 14_000_000 || !BASE64_PATTERN.test(audioBase64)) {
        return res.status(400).json({ error: 'Die Sprachaufnahme ist leer, fehlerhaft oder zu groß.' });
      }

      const transcription = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: 'Transkribiere diese deutsche Sprachaufnahme vollständig und genau.',
          },
        ],
        store: false,
      });

      const rawText = (transcription.output_text ?? '').trim();
      if (!rawText) {
        return res.status(422).json({
          error: 'Es wurde keine verständliche Sprache erkannt. Bitte versuche es noch einmal.',
        });
      }

      let cleanedText = cleanSpokenTranscriptLocal(rawText);
      try {
        const cleanup = await ai.interactions.create({
          model: 'gemini-helium',
          input: rawText,
          system_instruction: VOICE_CLEANUP_SYSTEM_INSTRUCTION,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        });
        const candidate = (cleanup.output_text ?? '').trim();
        if (candidate) {
          cleanedText = candidate.replace(/^["„](.*)["“]$/s, '$1').trim();
        }
      } catch (cleanupErr) {
        console.warn('[/api/ai/transcribe] cleanup fallback:', cleanupErr);
      }

      return res.json({ rawText, text: cleanedText });
    } catch (err: unknown) {
      console.error('[/api/ai/transcribe] error:', err);
      const message = err instanceof Error ? err.message : 'Unbekannter Serverfehler';
      if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(message)) {
        return res.status(403).json({
          code: 'INVALID_KEY',
          error: 'Der Gemini API-Key wurde abgelehnt oder ist ungültig. Bitte prüfe deinen Key in den Einstellungen.',
        });
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        return res.status(429).json({
          code: 'QUOTA',
          error: 'Das Gemini-Kontingent ist vorübergehend erreicht. Bitte versuche es gleich noch einmal.',
        });
      }
      return res.status(500).json({
        error: `Die Spracheingabe konnte nicht verarbeitet werden: ${message}`,
      });
    }
  });

  app.get('/api/images/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const limit = Math.max(1, Math.min(8, Number(req.query.limit) || 4));
    if (!q) {
      return res.json({ results: [] });
    }
    const results = await searchWikimediaCommonsServer(q, limit);
    return res.json({ results });
  });

  app.post('/api/ai/recommend', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          code: 'MISSING_KEY',
          error: 'Es ist aktuell kein Gemini API-Key hinterlegt. Bitte trage deinen eigenen API-Key in den Einstellungen ein.',
        });
      }

      const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
      if (!prompt) {
        return res.status(400).json({ error: 'Bitte beschreibe kurz dein gewünschtes Design.' });
      }

      const catalog = sanitizeCatalog(body.catalog);
      if (catalog.length === 0) {
        return res.status(400).json({ error: 'Der Baustein-Katalog konnte nicht übergeben werden.' });
      }

      const categories = sanitizeCategories(body.categories);
      const activeIds = Array.isArray(body.activeIds)
        ? body.activeIds.filter((id): id is string => typeof id === 'string').slice(0, 100)
        : [];
      const currentTemplateId = typeof body.currentTemplateId === 'string' ? body.currentTemplateId : 'profile';
      const currentAppearance = body.currentAppearance === 'light' ? 'light' : 'dark';
      const isRefinementPass = body.isRefinementPass === true;
      const rawFreedom = body.freedomSettings && typeof body.freedomSettings === 'object'
        ? (body.freedomSettings as Record<string, unknown>)
        : {};
      const freedom = {
        allowFullCanvas: rawFreedom.allowFullCanvas !== false,
        allowCustomLook: rawFreedom.allowCustomLook !== false,
        allowWebImages: rawFreedom.allowWebImages !== false,
        allowCustomBlocks: rawFreedom.allowCustomBlocks !== false,
      };
      const aiSummary =
        typeof body.aiCreationsSummary === 'string'
          ? body.aiCreationsSummary.trim().slice(0, 800)
          : '';
      const rawCanvasCtx =
        body.activeCanvasContext && typeof body.activeCanvasContext === 'object'
          ? (body.activeCanvasContext as Record<string, unknown>)
          : null;
      const activeCanvasContext = rawCanvasCtx
        ? {
            title: typeof rawCanvasCtx.title === 'string' ? rawCanvasCtx.title.slice(0, 80) : '',
            tabLabel: typeof rawCanvasCtx.tabLabel === 'string' ? rawCanvasCtx.tabLabel.slice(0, 40) : '',
            html: typeof rawCanvasCtx.html === 'string' ? rawCanvasCtx.html.slice(0, 8000) : '',
            css: typeof rawCanvasCtx.css === 'string' ? rawCanvasCtx.css.slice(0, 6000) : '',
            js: typeof rawCanvasCtx.js === 'string' ? rawCanvasCtx.js.slice(0, 4000) : '',
          }
        : null;
      const websiteContext = sanitizeWebsiteContextForRequest(body.websiteContext as never);

      const imageCheck = sanitizePreviewImage(body.previewImage);
      if (!imageCheck.ok) {
        return res.status(400).json({ error: imageCheck.error });
      }
      const previewImage = imageCheck.value;

      const validIdSet = new Set(catalog.map((c) => c.id));

      // Gruppierte Kompakt-Darstellung: ~70 % weniger Eingabe-Tokens bei 100 % aller Bausteine
      const groupedCatalog = new Map<string, string[]>();
      for (const b of catalog) {
        const groupKey = `${b.categoryId}/${b.subgroupId}`;
        const list = groupedCatalog.get(groupKey);
        const entry = `${b.id}:${b.name}`;
        if (list) {
          list.push(entry);
        } else {
          groupedCatalog.set(groupKey, [entry]);
        }
      }
      const catalogText = Array.from(groupedCatalog.entries())
        .map(([groupKey, entries]) => `[${groupKey}] ${entries.join('|')}`)
        .join('\n');

      const categoriesText = categories
        .map((c) => `${c.id}(${c.label}):${c.subgroups.map((s) => s.id).join(',')}`)
        .join('\n');

      const rules = [
        'Du bist der kreative Design-Assistent von StyleMixer (StilMixer).',
        'Regeln:',
        `1. Du arbeitest IMMER im vollständigen erweiterten Modus und hast stets Zugriff auf alle ${catalog.length} Bausteine (Basis + Erweiterung) – unabhängig davon, welcher UI-Modus beim Nutzer aktiv ist. Prüfe den gesamten Katalog und baue einen ausgewogenen, aufgeräumten Mix (ideal 5–9 Bausteine, maximal 12) für den Nutzerwunsch. Weniger ist mehr!`,
        '2. Vermeide Überladung: Maximal 1 dominantes Muster/Hintergrundmotiv, maximal 1 Sticker-Set, höchstens 1–2 Licht-/Glow-/Effekt-Bausteine. Achte auf ruhige Flächen, gute Lesbarkeit und starken Kontrast.',
        '3. `selectedIds` darf NUR exakte IDs aus dem Katalog enthalten. Niemals IDs erfinden.',
        '4. Echte Lücken (fehlende Sticker, Effekte, Hintergründe, Stile, Schriften) separat in `missingBlocks` eintragen (name, category=categoryId, subgroup=subgroupId, description, reason). Sonst `[]`.',
        '5. HELL-/DUNKEL-EINSTELLUNGEN (`appearance` & optional `shellAppearance`): Setze `appearance` ("light"|"dark") passend für die Demo-Webseite (konsistent zu `col-light` vs. `col-dark`/`col-oled`). Setze `shellAppearance` ("light"|"dark") NUR dann zusätzlich, wenn der Nutzer ausdrücklich die StyleMixer-App-Oberfläche, das Cockpit, die Seitenleiste oder "alles" hell/dunkel schalten möchte.',
        '6. REINER MODUS-WECHSEL OHNE NEUDESIGN (EXTREM WICHTIG): Wenn bereits ein Design existiert und der Nutzer NUR zwischen Hellmodus und Dunkelmodus wechseln möchte (z. B. "doch lieber im hellen Modus", "schalte auf Dark Mode", "wechsel auf hell", "mach es dunkel"), VERÄNDERE DAS BESTEHENDE DESIGN NICHT! Lasse `freeCanvas`, `customTheme`, `customLayout`, `customBlocks`, `imageRequests`, `templateId` und `colorFocus` komplett weg und gib `selectedIds: []` zurück – setze ausschließlich `appearance` (und ggf. `shellAppearance`), `reply` und `missingBlocks: []`! StyleMixer behält das aktuelle Design exakt bei und schaltet nur den Modus um.',
        '7. Antworte kurz, freundlich und auf Deutsch.',
        '8. THEMA & ERKLÄRUNGEN FÜR DEN KI-PROMPT: Gib IMMER ein kurzes, treffendes `topic` an (z. B. "Minecraft-Server", "Retro-OS-Desktop", "Café-Portfolio"). Schreibe bei jedem erzeugten `customTheme` (`summary`), `customLayout` (`summary`), `freeCanvas` (`summary`) und `customBlocks[]` (`description`) eine klare, selbsterklärende deutsche Beschreibung (Wirkung, Struktur, wichtige Details), damit sie nahtlos in den kopierbaren KI-Prompt einfließt.',
      ];

      if (freedom.allowFullCanvas) {
        rules.push(
          '9. KOMPLETTE FREIHEIT (FREE CANVAS) AKTIV: Du hast völlig freie Hand, über `freeCanvas` eine komplette, außergewöhnliche, eigenständige Webseite mit beliebigem HTML, CSS, @keyframes-Animationen, inline SVGs, Google Fonts und echtem interaktiven Vanilla-JS zu bauen (läuft sicher isoliert in einer Sandbox-Vorschau). Nutze `freeCanvas` für alle Wünsche, die über Standard-Bausteine hinausgehen (z. B. Minecraft-Welt mit Crafting/Inventar, Retro-Windows-95-Desktop, Raumschiff-HUD, interaktiver Shop/Warenkorb, animierte Natur-/Unterwasser-Szene, Mini-Game, kreatives Magazin, Dashboard). WICHTIG: Achte auf hochwertige Ästhetik, starken Kontrast, responsive Layouts, saubere Abstände und funktionierende Interaktionen (kein fetch/externes Netzwerk im JS). PFLICHT für Hell & Dunkel: Definiere im `css` IMMER vollständige Farbregeln für BEIDE Modi (`html[data-appearance="light"]` UND `html[data-appearance="dark"]` über CSS-Variablen für Hintergrund, Karten, Ränder, Text, gedimmten Text, Akzent und Schatten), sodass das Umschalten zwischen Hell und Dunkel sofort perfekt aussieht! Wenn du Web-Bilder in `imageRequests` anforderst, binde sie direkt per `{{IMG:deine-id}}` in `html` oder `css` ein! Bei Überarbeitungen einer bestehenden `freeCanvas` übernimm ihren Aufbau und verbessere ihn gezielt — bei einem reinen Hell/Dunkel-Wechsel gib KEIN neues `freeCanvas` zurück, sondern setze nur `appearance`!',
        );
      }
      if (freedom.allowCustomLook) {
        rules.push(
          '8. EIGENER LOOK & AUFBAU AKTIV: Zusätzlich kannst du `customTheme` (Farben, Fenster-Chrome, Muster, Schriften, Buttons) und `customLayout` (kurzes `tabLabel`, 3–7 Sektionen: hero, cards, inventory, gallery, banner, stats, steps, text-window, ticker, form) für die Standard-/KI-Aufbau-Ansicht liefern. Für Minecraft: windowChrome="minecraft", bgPattern="pixel-grass" oder "pixel-stone", fontFamily="pixel", buttonStyle="minecraft", cardShadow="minecraft-bevel", navStyle="minecraft-hotbar", pixelated=true, cardRadius=0.',
        );
      }
      if (freedom.allowCustomBlocks) {
        rules.push(
          '9. KI-BAUSTEINE AKTIV: Jedes Teil, das im Katalog fehlt, kannst du zusätzlich direkt als funktionierenden Baustein in `customBlocks` anlegen (mit `name`, `description`, `replaces`, optionalem `cssEffect`).',
        );
      }
      if (freedom.allowWebImages) {
        rules.push(
          '10. WEB-BILDER AKTIV: Du darfst in `imageRequests` bis zu 3 echte Web-Bilder anfordern. Nutze als `query` immer einen KURZEN englischen Motiv-Begriff (1–3 Wörter, z. B. "pine forest", "wooden cabin", "sunset mountain" — keine langen Sätze oder "minecraft/pixel" als Suchwort!) und gestalte das Bild exakt mit `placement` (background|hero|banner|card|floating), `frame` (pixel|wooden|neon|glass|polaroid|thick|thin|double|dashed|none), `opacity`, `blur`, `pixelated`, `borderRadius`, `rotation` usw. Verknüpfe `imageId` in `customLayout`-Sektionen und nutze `{{IMG:id}}` in `freeCanvas`!',
        );
      }
      if (previewImage) {
        rules.push(
          '10. Du erhältst ein aktuelles Vorschaubild der Demo-Webseite. Prüfe es visuell auf Überladung, Unruhe, Kontrast und Stilbrüche und gehe in `reply` kurz darauf ein, was dir im Bild aufgefallen ist.',
        );
      }
      if (isRefinementPass) {
        rules.push(
          '11. Dies ist der automatische Verbesserungs-Durchlauf: Nimm den Entwurf im Vorschaubild kritisch unter die Lupe, räume Unstimmigkeiten konsequent auf und liefere die verfeinerte Endfassung.',
        );
      }

      for (const controlRule of AI_WEBSITE_CONTROL_RULES) {
        rules.push(controlRule);
      }

      const systemInstruction = rules.join('\n');

      const headerLines = [
        isRefinementPass ? `Verbesserungs-Auftrag: "${prompt}"` : `Wunsch: "${prompt}"`,
        `Aktuell: tpl=${currentTemplateId}, mode=${currentAppearance}, ids=[${activeIds.join(',')}]`,
        ...formatWebsiteContextLines(websiteContext),
      ];
      if (aiSummary) {
        headerLines.push(`Bereits aktive KI-Kreationen: ${aiSummary}`);
      }
      if (activeCanvasContext && freedom.allowFullCanvas) {
        headerLines.push(
          `Aktive freie KI-Leinwand zum Weiterentwickeln ("${activeCanvasContext.title}"):\nHTML:\n${activeCanvasContext.html}\nCSS:\n${activeCanvasContext.css}${activeCanvasContext.js ? `\nJS:\n${activeCanvasContext.js}` : ''}`,
        );
      }
      if (previewImage) {
        headerLines.push('Hinweis: Das beigefügte Bild zeigt die aktuelle Demo-Webseite.');
      }

      const userMessage = [
        ...headerLines,
        `Kategorien:\n${categoriesText}`,
        `Katalog (${catalog.length} Bausteine, Format [kat/sub] id:Name|...):\n${catalogText}`,
      ].join('\n\n');

      const interactionInput = previewImage
        ? [
            {
              type: 'image' as const,
              mime_type: previewImage.mimeType,
              data: previewImage.data,
            },
            {
              type: 'text' as const,
              text: userMessage,
            },
          ]
        : userMessage;

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: interactionInput,
        system_instruction: systemInstruction,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: buildResponseSchema(freedom),
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Die KI hat keine auswertbare Antwort geliefert. Bitte versuche es erneut.' });
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return res.status(502).json({ error: 'Die KI-Antwort konnte nicht als JSON gelesen werden.' });
      }

      // Serverseitiger ID-Schutz: unbekannte IDs strikt aussortieren
      const rawSelected = Array.isArray(parsed.selectedIds) ? parsed.selectedIds : [];
      const validSelectedIds = rawSelected
        .filter((id): id is string => typeof id === 'string')
        .map((id) => id.trim())
        .filter((id, idx, arr) => validIdSet.has(id) && arr.indexOf(id) === idx);

      const freeCanvas = freedom.allowFullCanvas ? sanitizeAiFreeCanvas(parsed.freeCanvas) : null;
      const customTheme = freedom.allowCustomLook ? sanitizeAiCustomTheme(parsed.customTheme) : null;
      const customLayout = freedom.allowCustomLook ? sanitizeAiCustomLayout(parsed.customLayout) : null;
      const customBlocks = freedom.allowCustomBlocks ? sanitizeAiCustomBlocks(parsed.customBlocks) : [];
      const imageRequests = freedom.allowWebImages ? sanitizeAiImageRequests(parsed.imageRequests) : [];

      const webImages = freedom.allowWebImages && imageRequests.length > 0
        ? (
            await Promise.all(
              imageRequests.slice(0, 4).map(async (imgReq) => {
                const hits = await searchWikimediaCommonsServer(imgReq.query, 2);
                const hit = hits[0];
                if (!hit) return null;
                return {
                  id: imgReq.id,
                  url: hit.url,
                  alt: imgReq.alt || hit.title,
                  query: imgReq.query,
                  credit: hit.credit,
                  placement: imgReq.placement,
                  frame: imgReq.frame ?? (customTheme?.windowChrome === 'minecraft' ? 'pixel' : 'thin'),
                  borderColor: imgReq.borderColor ?? customTheme?.accent ?? 'rgba(255,255,255,0.45)',
                  borderRadius: imgReq.borderRadius ?? (imgReq.frame === 'pixel' || customTheme?.windowChrome === 'minecraft' ? 0 : 12),
                  opacity: imgReq.opacity ?? (imgReq.placement === 'background' ? 0.32 : 1),
                  blur: imgReq.blur ?? 0,
                  grayscale: imgReq.grayscale ?? 0,
                  saturate: imgReq.saturate ?? 100,
                  contrast: imgReq.contrast ?? 100,
                  brightness: imgReq.brightness ?? 100,
                  objectFit: imgReq.objectFit ?? 'cover',
                  pixelated: imgReq.pixelated ?? (imgReq.frame === 'pixel' || customTheme?.pixelated === true),
                  shadow: imgReq.shadow ?? (customTheme?.windowChrome === 'minecraft' ? 'hard-pixel' : 'soft'),
                  overlayTint: imgReq.overlayTint,
                  rotation: imgReq.rotation ?? 0,
                  widthPercent: imgReq.widthPercent ?? 100,
                };
              }),
            )
          ).filter((x) => Boolean(x))
        : [];

      const rawTopic = typeof parsed.topic === 'string' ? parsed.topic.trim().slice(0, 80) : '';
      const resolvedTopic =
        rawTopic ||
        customTheme?.name ||
        freeCanvas?.title ||
        customLayout?.tabLabel ||
        undefined;

      const parsedShellAppearance =
        parsed.shellAppearance === 'light' || parsed.shellAppearance === 'dark'
          ? parsed.shellAppearance
          : undefined;
      const sanitizedActions = sanitizeAiAppActions(parsed.actions);
      const sanitizedApproval = sanitizeAiApprovalRequest(parsed.approvalRequest);

      return res.json({
        reply: parsed.reply,
        topic: resolvedTopic,
        selectedIds: validSelectedIds,
        templateId: parsed.templateId,
        appearance: parsed.appearance,
        shellAppearance: parsedShellAppearance,
        colorFocus: parsed.colorFocus,
        missingBlocks: Array.isArray(parsed.missingBlocks) ? parsed.missingBlocks : [],
        freeCanvas,
        customTheme,
        customLayout,
        customBlocks,
        imageRequests,
        webImages,
        useCustomLayout: Boolean(customLayout),
        useFreeCanvas: Boolean(freeCanvas),
        ...(sanitizedActions.length > 0 ? { actions: sanitizedActions } : {}),
        ...(sanitizedApproval ? { approvalRequest: sanitizedApproval } : {}),
      });
    } catch (err: unknown) {
      console.error('[/api/ai/recommend] error:', err);
      const message = err instanceof Error ? err.message : 'Unbekannter Serverfehler';
      if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(message)) {
        return res.status(403).json({
          code: 'INVALID_KEY',
          error: 'Der Gemini API-Key wurde abgelehnt oder ist ungültig. Bitte prüfe deinen Key oder trage einen eigenen API-Key in den Einstellungen ein.',
        });
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        return res.status(429).json({
          code: 'QUOTA',
          error: 'Das Anfrage-Kontingent für Gemini ist vorübergehend erreicht. Bitte versuche es gleich noch einmal.',
        });
      }
      return res.status(500).json({
        error: `Die KI-Anfrage konnte nicht abgeschlossen werden: ${message}`,
      });
    }
  });

  app.post('/api/ai/canvas-variant', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(503).json({
          code: 'MISSING_KEY',
          error: 'Es ist aktuell kein Gemini API-Key hinterlegt. Bitte trage deinen eigenen API-Key in den Einstellungen ein.',
        });
      }

      const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : 'KI-Kreation';
      const summary = typeof body.summary === 'string' ? body.summary.trim().slice(0, 320) : '';
      const html = typeof body.html === 'string' ? body.html.trim().slice(0, 65_000) : '';
      const css = typeof body.css === 'string' ? body.css.trim().slice(0, 45_000) : '';
      const js = typeof body.js === 'string' ? body.js.trim().slice(0, 30_000) : '';
      const targetAppearance = body.targetAppearance === 'light' ? 'light' : 'dark';

      if (!html) {
        return res.status(400).json({ error: 'Kein HTML-Entwurf für die Modus-Umwandlung übergeben.' });
      }

      const { systemInstruction, userMessage } = buildCanvasVariantPromptParts({
        title,
        summary,
        html,
        css,
        js: js || undefined,
        targetAppearance,
      });

      const interaction = await ai.interactions.create({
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

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Die KI hat keine CSS-Variante geliefert.' });
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return res.status(502).json({ error: 'Die KI-Antwort konnte nicht als JSON gelesen werden.' });
      }

      const nextCss = typeof parsed.css === 'string' ? parsed.css.trim().slice(0, 45_000) : '';
      const nextHtml = typeof parsed.html === 'string' ? parsed.html.trim().slice(0, 65_000) : '';
      const nextJs = typeof parsed.js === 'string' ? parsed.js.trim().slice(0, 30_000) : '';
      if (!nextCss) {
        return res.status(502).json({ error: 'Die KI hat kein passendes CSS für diesen Modus geliefert.' });
      }

      return res.json({
        css: nextCss,
        html: nextHtml || undefined,
        js: nextJs || undefined,
      });
    } catch (err: unknown) {
      console.error('[/api/ai/canvas-variant] error:', err);
      const message = err instanceof Error ? err.message : 'Unbekannter Serverfehler';
      if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(message)) {
        return res.status(403).json({
          code: 'INVALID_KEY',
          error: 'Der Gemini API-Key wurde abgelehnt oder ist ungültig.',
        });
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        return res.status(429).json({
          code: 'QUOTA',
          error: 'Das Gemini-Kontingent ist vorübergehend erreicht. Bitte versuche es gleich noch einmal.',
        });
      }
      return res.status(500).json({
        error: `Die Modus-Variante konnte nicht erstellt werden: ${message}`,
      });
    }
  });

  const httpServer = createHttpServer(app);

  if (!isProduction) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (disableHmr) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay {}
`);
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      if (fs.existsSync(indexHtml)) {
        return res.sendFile(indexHtml);
      }
      return res.status(404).send('Build output not found.');
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`StyleMixer server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
