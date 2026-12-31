import type { CSSProperties } from 'react';
import {
  AiBgPattern,
  AiButtonStyle,
  AiCreationsState,
  AiCustomBlock,
  AiCustomLayout,
  AiCustomTheme,
  AiExtraEffect,
  AiFontPreset,
  AiFreeCanvas,
  AiFreeCanvasVariant,
  AiFreedomSettings,
  AiImageFit,
  AiImageFrame,
  AiImagePlacement,
  AiImageRequest,
  AiImageShadow,
  AiLayoutSection,
  AiNavStyle,
  AiWebImage,
  AiWindowChrome,
  AppearanceMode,
} from '../types/style';

export const AI_FREEDOM_SETTINGS_KEY = 'stilmixer.ai-freedom-settings.v2';
export const AI_CREATIONS_STORAGE_KEY = 'stilmixer.ai-creations.v1';

export const DEFAULT_AI_FREEDOM_SETTINGS: AiFreedomSettings = {
  allowFullCanvas: false,
  allowCustomLook: false,
  allowWebImages: false,
  allowCustomBlocks: false,
  persistLocally: false,
};

export const EMPTY_AI_CREATIONS: AiCreationsState = {
  themeEnabled: true,
  customTheme: null,
  customLayouts: [],
  activeLayoutId: null,
  freeCanvases: [],
  activeCanvasId: null,
  customBlocks: [],
  webImages: [],
  updatedAt: 0,
};

const SAFE_COLOR_RE =
  /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|hsla?\(\s*\d{1,3}(?:\.\d+)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|transparent)$/;

const PRIVATE_OR_LOCAL_HOST_RE =
  /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+|0\.0\.0\.0|\[::1\])$/i;

const WINDOW_CHROMES: readonly AiWindowChrome[] = [
  'default',
  'minecraft',
  'retro-os',
  'terminal',
  'blueprint',
  'comic',
  'glass-hud',
  'parchment',
  'neon-frame',
];

const BG_PATTERNS: readonly AiBgPattern[] = [
  'none',
  'grid',
  'pixel-grass',
  'pixel-stone',
  'dots',
  'stripes',
  'scanlines',
  'stars',
  'wood-grain',
  'blueprint',
  'checker',
];

const FONT_PRESETS: readonly AiFontPreset[] = [
  'sans',
  'pixel',
  'mono',
  'serif',
  'rounded',
  'display',
  'comic',
  'handwriting',
];

const BUTTON_STYLES: readonly AiButtonStyle[] = [
  'default',
  'minecraft',
  'retro-bevel',
  'pill',
  'outline',
  'comic',
  'neon',
  'glass',
];

const NAV_STYLES: readonly AiNavStyle[] = [
  'default',
  'minecraft-hotbar',
  'retro-bar',
  'minimal',
  'floating',
  'terminal-bar',
];

const EXTRA_EFFECTS: readonly AiExtraEffect[] = [
  'none',
  'scanlines',
  'vignette',
  'floating-pixels',
  'crt-glow',
  'sparkle',
  'paper-grain',
];

const BORDER_STYLES = ['solid', 'dashed', 'dotted', 'double', 'ridge', 'groove', 'outset', 'inset'] as const;
const CARD_SHADOWS = ['none', 'soft', 'pixel-hard', 'minecraft-bevel', 'neon', 'comic'] as const;
const HEADING_TRANSFORMS = ['none', 'uppercase', 'lowercase'] as const;
const IMAGE_PLACEMENTS: readonly AiImagePlacement[] = ['background', 'hero', 'banner', 'card', 'floating'];
const IMAGE_FRAMES: readonly AiImageFrame[] = [
  'none',
  'thin',
  'thick',
  'pixel',
  'neon',
  'glass',
  'double',
  'polaroid',
  'dashed',
  'wooden',
];
const IMAGE_SHADOWS: readonly AiImageShadow[] = ['none', 'soft', 'hard-pixel', 'glow'];
const IMAGE_FITS: readonly AiImageFit[] = ['cover', 'contain', 'fill'];

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function pickEnum<T extends string>(val: unknown, list: readonly T[], fallback: T): T {
  if (typeof val === 'string' && (list as readonly string[]).includes(val.trim())) {
    return val.trim() as T;
  }
  return fallback;
}

function str(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.trim().slice(0, maxLen);
  return cleaned || fallback;
}

/** Erlaubt ausschließlich sichere Farbwerte (Hex/RGB/RGBA/HSL/HSLA/transparent). */
export function sanitizeCssColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

/** Prüft, ob eine Bild-URL eine sichere öffentliche HTTPS-Adresse ist. */
export function isSafeHttpsImageUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (PRIVATE_OR_LOCAL_HOST_RE.test(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function sanitizeSlugId(raw: unknown, prefix: string): string {
  const base = typeof raw === 'string' ? raw.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') : '';
  return base ? base.slice(0, 48) : `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function sanitizeAiCustomTheme(raw: unknown): AiCustomTheme | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const name = str(o.name, 48);
  if (!name) return null;

  const windowChrome = pickEnum(o.windowChrome, WINDOW_CHROMES, 'default');
  const bgPattern = pickEnum(o.bgPattern, BG_PATTERNS, 'none');
  const fontFamily = pickEnum(o.fontFamily, FONT_PRESETS, 'sans');
  const fallbackThemeSummary = `Eigener Look „${name}“ (Fenster: ${windowChrome}, Muster: ${bgPattern}, Schrift: ${fontFamily}).`;

  return {
    name,
    summary: str(o.summary, 280, fallbackThemeSummary),
    bg: sanitizeCssColor(o.bg, '#1e293b'),
    bgPattern,
    bgPatternColor: sanitizeCssColor(o.bgPatternColor, 'rgba(255,255,255,0.12)'),
    bgSize: clampNum(o.bgSize, 12, 160, 40),
    surface: sanitizeCssColor(o.surface, '#334155'),
    surfaceAlt: sanitizeCssColor(o.surfaceAlt, '#475569'),
    surfaceBorder: sanitizeCssColor(o.surfaceBorder, '#94a3b8'),
    surfaceBorderWidth: clampNum(o.surfaceBorderWidth, 0, 8, 2),
    surfaceBorderStyle: pickEnum(o.surfaceBorderStyle, BORDER_STYLES, 'solid'),
    windowChrome,
    cardShadow: pickEnum(o.cardShadow, CARD_SHADOWS, 'soft'),
    cardRadius: clampNum(o.cardRadius, 0, 36, 12),
    buttonRadius: clampNum(o.buttonRadius, 0, 999, 8),
    buttonStyle: pickEnum(o.buttonStyle, BUTTON_STYLES, 'default'),
    text: sanitizeCssColor(o.text, '#f8fafc'),
    muted: sanitizeCssColor(o.muted, '#cbd5e1'),
    accent: sanitizeCssColor(o.accent, '#22c55e'),
    accent2: sanitizeCssColor(o.accent2, '#38bdf8'),
    accentText: sanitizeCssColor(o.accentText, '#ffffff'),
    fontFamily,
    headingTransform: pickEnum(o.headingTransform, HEADING_TRANSFORMS, 'none'),
    pixelated: o.pixelated === true,
    letterSpacing: clampNum(o.letterSpacing, -0.04, 0.16, 0),
    navStyle: pickEnum(o.navStyle, NAV_STYLES, 'default'),
    extraEffect: pickEnum(o.extraEffect, EXTRA_EFFECTS, 'none'),
  };
}

export function sanitizeAiCustomBlocks(raw: unknown): AiCustomBlock[] {
  if (!Array.isArray(raw)) return [];
  const out: AiCustomBlock[] = [];
  const seen = new Set<string>();
  for (const item of raw.slice(0, 12)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const o = item as Record<string, unknown>;
    const name = str(o.name, 56);
    if (!name) continue;
    const id = sanitizeSlugId(o.id || name, 'ki-block');
    if (seen.has(id)) continue;
    seen.add(id);

    let cssEffect: AiCustomBlock['cssEffect'];
    if (o.cssEffect && typeof o.cssEffect === 'object' && !Array.isArray(o.cssEffect)) {
      const e = o.cssEffect as Record<string, unknown>;
      cssEffect = {};
      if (typeof e.bgPattern === 'string') cssEffect.bgPattern = pickEnum(e.bgPattern, BG_PATTERNS, 'none');
      if (typeof e.windowChrome === 'string') cssEffect.windowChrome = pickEnum(e.windowChrome, WINDOW_CHROMES, 'default');
      if (typeof e.extraEffect === 'string') cssEffect.extraEffect = pickEnum(e.extraEffect, EXTRA_EFFECTS, 'none');
      if (typeof e.fontFamily === 'string') cssEffect.fontFamily = pickEnum(e.fontFamily, FONT_PRESETS, 'sans');
      if (typeof e.pixelated === 'boolean') cssEffect.pixelated = e.pixelated;
      if (typeof e.buttonStyle === 'string') cssEffect.buttonStyle = pickEnum(e.buttonStyle, BUTTON_STYLES, 'default');
      if (typeof e.cardShadow === 'string') cssEffect.cardShadow = pickEnum(e.cardShadow, CARD_SHADOWS, 'soft');
      if (typeof e.accent === 'string') cssEffect.accent = sanitizeCssColor(e.accent, '#22c55e');
      if (typeof e.surfaceBorder === 'string') cssEffect.surfaceBorder = sanitizeCssColor(e.surfaceBorder, '#94a3b8');
    }

    const replaces = str(o.replaces, 80) || undefined;
    const category = str(o.category, 40, 'Spezial-Baustein');
    const fallbackBlockDesc = replaces
      ? `Individueller Baustein „${name}“ (ergänzt bzw. ersetzt ${replaces}).`
      : `Individueller Baustein „${name}“ im Bereich ${category}.`;

    out.push({
      id,
      name,
      description: str(o.description, 280, fallbackBlockDesc),
      category,
      replaces,
      enabled: o.enabled !== false,
      accentColor: sanitizeCssColor(o.accentColor, '#06b6d4'),
      cssEffect: cssEffect && Object.keys(cssEffect).length > 0 ? cssEffect : undefined,
    });
  }
  return out;
}

function sanitizeLayoutSection(raw: unknown): AiLayoutSection | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const type = typeof o.type === 'string' ? o.type.trim() : '';

  if (type === 'hero') {
    const title = str(o.title, 120);
    if (!title) return null;
    return {
      type: 'hero',
      badge: str(o.badge, 56) || undefined,
      title,
      subtitle: str(o.subtitle, 280),
      primaryBtn: str(o.primaryBtn, 40, 'Starten'),
      secondaryBtn: str(o.secondaryBtn, 40) || undefined,
      imageId: str(o.imageId, 48) || undefined,
    };
  }

  if (type === 'cards') {
    const items = Array.isArray(o.items)
      ? o.items
          .slice(0, 8)
          .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x))
          .map((x) => ({
            kicker: str(x.kicker, 40) || undefined,
            title: str(x.title, 70),
            text: str(x.text, 220),
            meta: str(x.meta, 48) || undefined,
            badge: str(x.badge, 24) || undefined,
            icon: str(x.icon, 8) || undefined,
            imageId: str(x.imageId, 48) || undefined,
          }))
          .filter((x) => x.title)
      : [];
    if (items.length === 0) return null;
    const cols = clampNum(o.columns, 1, 4, Math.min(3, items.length)) as 1 | 2 | 3 | 4;
    return {
      type: 'cards',
      heading: str(o.heading, 70) || undefined,
      columns: cols,
      items,
    };
  }

  if (type === 'inventory') {
    const slots = Array.isArray(o.slots)
      ? o.slots
          .slice(0, 12)
          .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x))
          .map((x) => ({
            icon: str(x.icon, 8, '■'),
            label: str(x.label, 36),
            value: str(x.value, 28) || undefined,
            count: x.count !== undefined ? clampNum(x.count, 1, 999, 1) : undefined,
            active: x.active === true,
            rarity: pickEnum(x.rarity, ['common', 'rare', 'epic', 'legendary'] as const, 'common'),
          }))
          .filter((x) => x.label)
      : [];
    if (slots.length === 0) return null;
    return {
      type: 'inventory',
      heading: str(o.heading, 70) || undefined,
      slots,
    };
  }

  if (type === 'gallery') {
    const items = Array.isArray(o.items)
      ? o.items
          .slice(0, 6)
          .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x))
          .map((x) => ({
            imageId: str(x.imageId, 48) || undefined,
            caption: str(x.caption, 80, 'Bild'),
            tag: str(x.tag, 24) || undefined,
          }))
      : [];
    if (items.length === 0) return null;
    return {
      type: 'gallery',
      heading: str(o.heading, 70) || undefined,
      columns: clampNum(o.columns, 2, 3, items.length >= 3 ? 3 : 2) as 2 | 3,
      items,
    };
  }

  if (type === 'banner') {
    const title = str(o.title, 80);
    if (!title) return null;
    return {
      type: 'banner',
      title,
      text: str(o.text, 240),
      accentLabel: str(o.accentLabel, 32) || undefined,
      icon: str(o.icon, 8) || undefined,
    };
  }

  if (type === 'stats') {
    const items = Array.isArray(o.items)
      ? o.items
          .slice(0, 6)
          .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x))
          .map((x) => ({ value: str(x.value, 24), label: str(x.label, 36) }))
          .filter((x) => x.value && x.label)
      : [];
    if (items.length === 0) return null;
    return { type: 'stats', items };
  }

  if (type === 'steps') {
    const items = Array.isArray(o.items)
      ? o.items
          .slice(0, 6)
          .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x))
          .map((x, idx) => ({
            step: str(x.step, 12, `${idx + 1}`),
            title: str(x.title, 60),
            text: str(x.text, 180),
          }))
          .filter((x) => x.title)
      : [];
    if (items.length === 0) return null;
    return {
      type: 'steps',
      heading: str(o.heading, 70) || undefined,
      items,
    };
  }

  if (type === 'text-window') {
    const title = str(o.title, 80);
    if (!title) return null;
    const bullets = Array.isArray(o.bullets)
      ? o.bullets.filter((b): b is string => typeof b === 'string').slice(0, 6).map((b) => b.trim().slice(0, 100)).filter(Boolean)
      : undefined;
    return {
      type: 'text-window',
      title,
      body: str(o.body, 400),
      bullets: bullets && bullets.length > 0 ? bullets : undefined,
      buttonLabel: str(o.buttonLabel, 36) || undefined,
    };
  }

  if (type === 'ticker') {
    const items = Array.isArray(o.items)
      ? o.items.filter((t): t is string => typeof t === 'string').slice(0, 10).map((t) => t.trim().slice(0, 48)).filter(Boolean)
      : [];
    if (items.length === 0) return null;
    return { type: 'ticker', items };
  }

  if (type === 'form') {
    const title = str(o.title, 80);
    if (!title) return null;
    return {
      type: 'form',
      title,
      subtitle: str(o.subtitle, 160),
      fieldLabel: str(o.fieldLabel, 40, 'Dein Name'),
      placeholder: str(o.placeholder, 50, 'z. B. Alex'),
      emailLabel: str(o.emailLabel, 40, 'E-Mail'),
      submitLabel: str(o.submitLabel, 36, 'Absenden'),
      successText: str(o.successText, 160, 'Erfolgreich vorgemerkt!'),
    };
  }

  return null;
}

export function sanitizeAiCustomLayout(raw: unknown): AiCustomLayout | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const tabLabel = str(o.tabLabel, 28);
  const sections = Array.isArray(o.sections)
    ? o.sections.slice(0, 10).map(sanitizeLayoutSection).filter((s): s is AiLayoutSection => Boolean(s))
    : [];
  if (!tabLabel || sections.length === 0) return null;

  const navLinks = Array.isArray(o.navLinks)
    ? o.navLinks.filter((l): l is string => typeof l === 'string').slice(0, 5).map((l) => l.trim().slice(0, 22)).filter(Boolean)
    : ['Start', 'Details', 'Kontakt'];

  const brand = str(o.brand, 40, tabLabel);
  const sectionTypeNames: Record<AiLayoutSection['type'], string> = {
    hero: 'Startbereich',
    cards: 'Karten-Raster',
    inventory: 'Inventar-Raster',
    gallery: 'Bildergalerie',
    banner: 'Highlight-Banner',
    stats: 'Kennzahlen',
    steps: 'Schritt-für-Schritt',
    'text-window': 'Textfenster',
    ticker: 'Laufband',
    form: 'Formular',
  };
  const uniqueSectionLabels = Array.from(new Set(sections.map((s) => sectionTypeNames[s.type])));
  const fallbackLayoutSummary = `Eigener Seitenaufbau „${tabLabel}“ für „${brand}“ mit ${sections.length} Bereichen (${uniqueSectionLabels.join(', ')}).`;

  return {
    id: sanitizeSlugId(o.id || tabLabel, 'ki-aufbau'),
    tabLabel,
    summary: str(o.summary, 320, fallbackLayoutSummary),
    brand,
    badge: str(o.badge, 48) || undefined,
    navLinks: navLinks.length > 0 ? navLinks : ['Start', 'Kontakt'],
    navCta: str(o.navCta, 24, 'Los'),
    footerNote: str(o.footerNote, 90, 'Individuell gestalteter Seitenaufbau'),
    sections,
    createdAt: typeof o.createdAt === 'number' && Number.isFinite(o.createdAt) ? o.createdAt : Date.now(),
  };
}

const SAFE_GOOGLE_FONT_RE = /^[A-Za-z0-9 ]{2,40}$/;
const LIGHT_APPEARANCE_CSS_RE = /data-appearance\s*=\s*["']?light["']?/i;
const DARK_APPEARANCE_CSS_RE = /data-appearance\s*=\s*["']?dark["']?/i;

function sanitizeAiFreeCanvasVariant(raw: unknown): AiFreeCanvasVariant | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const css = typeof o.css === 'string' ? o.css.trim().slice(0, 45_000) : '';
  const html = typeof o.html === 'string' ? o.html.trim().slice(0, 65_000) : '';
  const js = typeof o.js === 'string' ? o.js.trim().slice(0, 30_000) : '';
  if (!css && !html) return null;
  return {
    css,
    html: html || undefined,
    js: js || undefined,
    createdAt: typeof o.createdAt === 'number' && Number.isFinite(o.createdAt) ? o.createdAt : Date.now(),
  };
}

/** Validiert eine freie KI-Leinwand (HTML/CSS/JS für die sicher isolierte Sandbox). */
export function sanitizeAiFreeCanvas(raw: unknown): AiFreeCanvas | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const htmlRaw = typeof o.html === 'string' ? o.html.trim() : '';
  if (!htmlRaw) return null;
  const title = str(o.title, 64, str(o.tabLabel, 64, 'KI-Kreation'));
  const tabLabel = str(o.tabLabel, 24, title.slice(0, 24));
  const cssRaw = typeof o.css === 'string' ? o.css.trim().slice(0, 45_000) : '';
  const jsRaw = typeof o.js === 'string' ? o.js.trim().slice(0, 30_000) : '';
  const features = Array.isArray(o.features)
    ? o.features
        .filter((f): f is string => typeof f === 'string')
        .map((f) => f.trim().slice(0, 22))
        .filter(Boolean)
        .slice(0, 6)
    : [];
  const googleFonts = Array.isArray(o.googleFonts)
    ? o.googleFonts
        .filter((f): f is string => typeof f === 'string')
        .map((f) => f.trim())
        .filter((f) => SAFE_GOOGLE_FONT_RE.test(f))
        .slice(0, 4)
    : [];

  const sourceAppearance: AppearanceMode | undefined =
    o.sourceAppearance === 'light' || o.sourceAppearance === 'dark'
      ? o.sourceAppearance
      : undefined;

  const rawVariants =
    o.appearanceVariants && typeof o.appearanceVariants === 'object' && !Array.isArray(o.appearanceVariants)
      ? (o.appearanceVariants as Record<string, unknown>)
      : null;
  const lightVar = rawVariants ? sanitizeAiFreeCanvasVariant(rawVariants.light) : null;
  const darkVar = rawVariants ? sanitizeAiFreeCanvasVariant(rawVariants.dark) : null;
  const appearanceVariants: AiFreeCanvas['appearanceVariants'] =
    lightVar || darkVar
      ? {
          ...(lightVar ? { light: lightVar } : {}),
          ...(darkVar ? { dark: darkVar } : {}),
        }
      : undefined;

  return {
    id: sanitizeSlugId(o.id || tabLabel, 'ki-canvas'),
    tabLabel,
    title,
    summary: str(o.summary, 320, `Frei gestaltete Seite „${title}“ mit individuellem Layout und Styling.`),
    features:
      features.length > 0
        ? features
        : [
            'HTML+CSS',
            ...(jsRaw ? ['Interaktiv'] : []),
            ...(/<svg\b/i.test(htmlRaw) ? ['SVG'] : []),
            ...(/@keyframes/i.test(cssRaw) ? ['Animation'] : []),
          ].slice(0, 6),
    html: htmlRaw.slice(0, 65_000),
    css: cssRaw,
    js: jsRaw || undefined,
    googleFonts: googleFonts.length > 0 ? googleFonts : undefined,
    sourceAppearance,
    appearanceVariants,
    createdAt: typeof o.createdAt === 'number' && Number.isFinite(o.createdAt) ? o.createdAt : Date.now(),
  };
}

/** Prüft, ob eine freie KI-Leinwand den gewünschten Hell-/Dunkel-Modus bereits unterstützt. */
export function hasCanvasAppearanceSupport(
  canvas: Pick<AiFreeCanvas, 'css' | 'sourceAppearance' | 'appearanceVariants'>,
  appearance: AppearanceMode,
): boolean {
  if (canvas.appearanceVariants?.[appearance]?.css || canvas.appearanceVariants?.[appearance]?.html) {
    return true;
  }
  const hasLightCss = LIGHT_APPEARANCE_CSS_RE.test(canvas.css);
  const hasDarkCss = DARK_APPEARANCE_CSS_RE.test(canvas.css);
  if (hasLightCss && hasDarkCss) {
    return true;
  }
  if (appearance === 'light' && hasLightCss) return true;
  if (appearance === 'dark' && hasDarkCss) return true;
  if (canvas.sourceAppearance === appearance) return true;
  return false;
}

/** Prüft, ob sowohl Hell- als auch Dunkelmodus für die freie KI-Leinwand vorliegen. */
export function hasDualCanvasAppearances(
  canvas: Pick<AiFreeCanvas, 'css' | 'sourceAppearance' | 'appearanceVariants'>,
): boolean {
  return (
    hasCanvasAppearanceSupport(canvas, 'light') &&
    hasCanvasAppearanceSupport(canvas, 'dark')
  );
}

/** Speichert eine neu erzeugte Hell-/Dunkel-Variante und erhält die bisherige Version ebenfalls. */
export function applyCanvasAppearanceVariant(
  canvas: AiFreeCanvas,
  targetAppearance: AppearanceMode,
  variant: { css: string; html?: string; js?: string },
  fallbackSourceAppearance?: AppearanceMode,
): AiFreeCanvas {
  const otherAppearance: AppearanceMode = targetAppearance === 'dark' ? 'light' : 'dark';
  const existingSource: AppearanceMode =
    canvas.sourceAppearance ?? fallbackSourceAppearance ?? otherAppearance;
  const existingVariants = canvas.appearanceVariants ?? {};
  const preservedSourceVariant: AiFreeCanvasVariant = existingVariants[existingSource] ?? {
    css: canvas.css,
    html: canvas.html,
    js: canvas.js,
    createdAt: canvas.createdAt,
  };

  const now = Date.now();
  const nextTargetVariant: AiFreeCanvasVariant = {
    css: variant.css.trim().slice(0, 45_000),
    html: variant.html?.trim() ? variant.html.trim().slice(0, 65_000) : undefined,
    js: variant.js?.trim() ? variant.js.trim().slice(0, 30_000) : undefined,
    createdAt: now,
  };

  return {
    ...canvas,
    sourceAppearance: existingSource,
    appearanceVariants: {
      ...existingVariants,
      ...(existingSource !== targetAppearance ? { [existingSource]: preservedSourceVariant } : {}),
      [targetAppearance]: nextTargetVariant,
    },
  };
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function replaceImagePlaceholders(
  source: string,
  imageMap: Map<string, AiWebImage>,
  escapeForAttr: boolean,
): string {
  return source.replace(/\{\{IMG:([a-zA-Z0-9_-]{1,64})\}\}/g, (_match, rawId: string) => {
    const img = imageMap.get(rawId) ?? imageMap.get(rawId.toLowerCase());
    if (!img || !isSafeHttpsImageUrl(img.url)) return '';
    return escapeForAttr ? escapeHtmlAttr(img.url) : img.url;
  });
}

function buildCanvasDocument(
  canvas: AiFreeCanvas,
  webImages: AiWebImage[],
  appearance: AppearanceMode,
  includeStrictCsp: boolean,
): string {
  const safeImages = webImages.filter((i) => isSafeHttpsImageUrl(i.url));
  const imageMap = new Map<string, AiWebImage>();
  for (const img of safeImages) {
    imageMap.set(img.id, img);
    imageMap.set(img.id.toLowerCase(), img);
  }

  const activeVariant = canvas.appearanceVariants?.[appearance];
  const rawHtml = activeVariant?.html?.trim() ? activeVariant.html : canvas.html;
  const rawCss = activeVariant?.css?.trim() ? activeVariant.css : canvas.css;
  const rawJs = activeVariant?.js !== undefined ? activeVariant.js : canvas.js;

  const resolvedHtml = replaceImagePlaceholders(rawHtml, imageMap, true);
  // Verhindert, dass ein versehentliches </style> oder </script> den Container verlässt
  const resolvedCss = replaceImagePlaceholders(rawCss, imageMap, false).replace(
    /<\/style/gi,
    '<\\/style',
  );
  const safeJs = (rawJs ?? '').replace(/<\/script/gi, '<\\/script');

  const safeFonts = (canvas.googleFonts ?? []).filter((f) => SAFE_GOOGLE_FONT_RE.test(f));
  const fontLink =
    safeFonts.length > 0
      ? `<link rel="preconnect" href="https://fonts.googleapis.com" />\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${safeFonts
          .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700;800`)
          .join('&')}&display=swap" />`
      : '';

  const cspMeta = includeStrictCsp
    ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none';" />`
    : '';

  const imagesJson = JSON.stringify(
    safeImages.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      credit: img.credit,
      placement: img.placement,
      frame: img.frame,
      opacity: img.opacity,
    })),
  ).replace(/</g, '\\u003c');

  const safeTitle = escapeHtmlAttr(canvas.title || 'KI-Kreation');
  const scriptBlock = safeJs
    ? `<script>\nwindow.__STILMIXER_IMAGES__ = ${imagesJson};\nwindow.__STILMIXER_APPEARANCE__ = ${JSON.stringify(appearance)};\ntry {\n${safeJs}\n} catch (err) { console.warn('KI-Canvas Skript-Hinweis:', err); }\n</script>`
    : `<script>window.__STILMIXER_IMAGES__ = ${imagesJson};window.__STILMIXER_APPEARANCE__ = ${JSON.stringify(appearance)};</script>`;

  return `<!doctype html>
<html lang="de" data-appearance="${appearance}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
${cspMeta}
<title>${safeTitle}</title>
${fontLink}
<style>
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; min-height: 100%; }
body { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.5; overflow-x: hidden; }
img { max-width: 100%; }
${resolvedCss}
</style>
</head>
<body data-appearance="${appearance}">
${resolvedHtml}
${scriptBlock}
</body>
</html>`;
}

/** Erzeugt ein strikt isoliertes HTML-Dokument für `<iframe sandbox="allow-scripts" srcDoc={...}>`. */
export function buildSandboxedCanvasSrcDoc(
  canvas: AiFreeCanvas,
  webImages: AiWebImage[],
  appearance: AppearanceMode,
): string {
  return buildCanvasDocument(canvas, webImages, appearance, true);
}

/** Erzeugt eine eigenständige HTML-Datei zum Herunterladen oder Kopieren. */
export function buildStandaloneCanvasHtml(
  canvas: AiFreeCanvas,
  webImages: AiWebImage[],
  appearance: AppearanceMode,
): string {
  return buildCanvasDocument(canvas, webImages, appearance, false);
}

export function sanitizeAiImageRequests(raw: unknown): AiImageRequest[] {
  if (!Array.isArray(raw)) return [];
  const out: AiImageRequest[] = [];
  const seen = new Set<string>();
  for (const item of raw.slice(0, 5)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const o = item as Record<string, unknown>;
    const query = str(o.query, 80);
    if (!query) continue;
    const id = sanitizeSlugId(o.id || query, 'img');
    if (seen.has(id)) continue;
    seen.add(id);

    out.push({
      id,
      query,
      alt: str(o.alt, 100, query),
      placement: pickEnum(o.placement, IMAGE_PLACEMENTS, 'banner'),
      frame: pickEnum(o.frame, IMAGE_FRAMES, 'thin'),
      borderColor: o.borderColor ? sanitizeCssColor(o.borderColor, 'rgba(255,255,255,0.4)') : undefined,
      borderRadius: o.borderRadius !== undefined ? clampNum(o.borderRadius, 0, 48, 8) : undefined,
      opacity: o.opacity !== undefined ? clampNum(o.opacity, 0.08, 1, 1) : undefined,
      blur: o.blur !== undefined ? clampNum(o.blur, 0, 20, 0) : undefined,
      grayscale: o.grayscale !== undefined ? clampNum(o.grayscale, 0, 100, 0) : undefined,
      saturate: o.saturate !== undefined ? clampNum(o.saturate, 0, 200, 100) : undefined,
      contrast: o.contrast !== undefined ? clampNum(o.contrast, 50, 200, 100) : undefined,
      brightness: o.brightness !== undefined ? clampNum(o.brightness, 30, 180, 100) : undefined,
      objectFit: pickEnum(o.objectFit, IMAGE_FITS, 'cover'),
      pixelated: o.pixelated === true,
      shadow: pickEnum(o.shadow, IMAGE_SHADOWS, 'soft'),
      overlayTint: o.overlayTint ? sanitizeCssColor(o.overlayTint, 'rgba(0,0,0,0.2)') : undefined,
      rotation: o.rotation !== undefined ? clampNum(o.rotation, -12, 12, 0) : undefined,
      widthPercent: o.widthPercent !== undefined ? clampNum(o.widthPercent, 20, 100, 100) : undefined,
    });
  }
  return out;
}

export function sanitizeAiWebImage(raw: unknown): AiWebImage | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (!isSafeHttpsImageUrl(o.url)) return null;
  const query = str(o.query, 80, 'Web-Bild');

  return {
    id: sanitizeSlugId(o.id || query, 'img'),
    url: String(o.url).trim(),
    alt: str(o.alt, 120, query),
    query,
    credit: str(o.credit, 100) || undefined,
    placement: pickEnum(o.placement, IMAGE_PLACEMENTS, 'banner'),
    frame: pickEnum(o.frame, IMAGE_FRAMES, 'thin'),
    borderColor: sanitizeCssColor(o.borderColor, 'rgba(255,255,255,0.45)'),
    borderRadius: clampNum(o.borderRadius, 0, 48, 8),
    opacity: clampNum(o.opacity, 0.08, 1, 1),
    blur: clampNum(o.blur, 0, 20, 0),
    grayscale: clampNum(o.grayscale, 0, 100, 0),
    saturate: clampNum(o.saturate, 0, 200, 100),
    contrast: clampNum(o.contrast, 50, 200, 100),
    brightness: clampNum(o.brightness, 30, 180, 100),
    objectFit: pickEnum(o.objectFit, IMAGE_FITS, 'cover'),
    pixelated: o.pixelated === true,
    shadow: pickEnum(o.shadow, IMAGE_SHADOWS, 'soft'),
    overlayTint: o.overlayTint ? sanitizeCssColor(o.overlayTint, 'transparent') : undefined,
    rotation: clampNum(o.rotation, -12, 12, 0),
    widthPercent: clampNum(o.widthPercent, 20, 100, 100),
  };
}

export function loadAiFreedomSettings(): AiFreedomSettings {
  try {
    const raw = window.localStorage.getItem(AI_FREEDOM_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AI_FREEDOM_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AiFreedomSettings>;
    return {
      allowFullCanvas: Boolean(parsed.allowFullCanvas),
      allowCustomLook: Boolean(parsed.allowCustomLook),
      allowWebImages: Boolean(parsed.allowWebImages),
      allowCustomBlocks: Boolean(parsed.allowCustomBlocks),
      persistLocally: Boolean(parsed.persistLocally),
    };
  } catch {
    return { ...DEFAULT_AI_FREEDOM_SETTINGS };
  }
}

export function saveAiFreedomSettings(next: AiFreedomSettings): void {
  try {
    window.localStorage.setItem(AI_FREEDOM_SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Speicher voll oder blockiert
  }
}

export function loadAiCreations(): AiCreationsState {
  try {
    const raw = window.localStorage.getItem(AI_CREATIONS_STORAGE_KEY);
    if (!raw) return { ...EMPTY_AI_CREATIONS };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const customTheme = sanitizeAiCustomTheme(parsed.customTheme);
    const customLayouts = Array.isArray(parsed.customLayouts)
      ? parsed.customLayouts
          .slice(0, 8)
          .map(sanitizeAiCustomLayout)
          .filter((l): l is AiCustomLayout => Boolean(l))
      : [];
    const freeCanvases = Array.isArray(parsed.freeCanvases)
      ? parsed.freeCanvases
          .slice(0, 6)
          .map(sanitizeAiFreeCanvas)
          .filter((c): c is AiFreeCanvas => Boolean(c))
      : [];
    const customBlocks = sanitizeAiCustomBlocks(parsed.customBlocks);
    const webImages = Array.isArray(parsed.webImages)
      ? parsed.webImages
          .slice(0, 12)
          .map(sanitizeAiWebImage)
          .filter((i): i is AiWebImage => Boolean(i))
      : [];
    const activeLayoutId =
      typeof parsed.activeLayoutId === 'string' && customLayouts.some((l) => l.id === parsed.activeLayoutId)
        ? parsed.activeLayoutId
        : customLayouts[0]?.id ?? null;
    const activeCanvasId =
      typeof parsed.activeCanvasId === 'string' && freeCanvases.some((c) => c.id === parsed.activeCanvasId)
        ? parsed.activeCanvasId
        : freeCanvases[0]?.id ?? null;

    const topic = str(parsed.topic, 80) || undefined;

    return {
      topic,
      themeEnabled: parsed.themeEnabled !== false,
      customTheme,
      customLayouts,
      activeLayoutId,
      freeCanvases,
      activeCanvasId,
      customBlocks,
      webImages,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return { ...EMPTY_AI_CREATIONS };
  }
}

export function saveAiCreations(state: AiCreationsState): void {
  try {
    window.localStorage.setItem(AI_CREATIONS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Speicher voll oder blockiert
  }
}

export function clearStoredAiCreations(): void {
  try {
    window.localStorage.removeItem(AI_CREATIONS_STORAGE_KEY);
  } catch {
    // ignorieren
  }
}

/** Kombiniert das aktive KI-Theme mit allen aktuell eingeschalteten KI-Bausteinen. */
export function resolveEffectiveAiTheme(creations: AiCreationsState | undefined): AiCustomTheme | null {
  if (!creations?.themeEnabled || !creations.customTheme) return null;
  const merged: AiCustomTheme = { ...creations.customTheme };
  for (const block of creations.customBlocks) {
    if (!block.enabled || !block.cssEffect) continue;
    Object.assign(merged, block.cssEffect);
  }
  return merged;
}

export function getAiFontStack(preset: AiFontPreset): string {
  switch (preset) {
    case 'pixel':
      return '"Silkscreen", "VT323", "JetBrains Mono", monospace';
    case 'mono':
      return '"JetBrains Mono", "VT323", ui-monospace, monospace';
    case 'serif':
      return '"Fraunces", Georgia, serif';
    case 'rounded':
      return '"Fredoka", "Plus Jakarta Sans", sans-serif';
    case 'display':
      return '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
    case 'comic':
      return '"Bangers", "Fredoka", sans-serif';
    case 'handwriting':
      return '"Caveat", "Plus Jakarta Sans", cursive';
    default:
      return '"Plus Jakarta Sans", system-ui, sans-serif';
  }
}

export function getThemeBackgroundPatternStyle(theme: AiCustomTheme): CSSProperties {
  const c = theme.bgPatternColor;
  const sz = Math.max(12, Math.min(160, theme.bgSize || 40));

  switch (theme.bgPattern) {
    case 'pixel-grass':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `
          linear-gradient(90deg, rgba(255,255,255,0.06) 50%, transparent 50%),
          linear-gradient(rgba(0,0,0,0.08) 50%, transparent 50%),
          linear-gradient(135deg, ${c} 25%, transparent 25%, transparent 75%, ${c} 75%)
        `,
        backgroundSize: `${sz / 2}px ${sz / 2}px, ${sz / 2}px ${sz / 2}px, ${sz}px ${sz}px`,
      };
    case 'pixel-stone':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `
          linear-gradient(90deg, ${c} 1px, transparent 1px),
          linear-gradient(0deg, ${c} 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,0,0,0.12) 50%, transparent 50%),
          linear-gradient(0deg, rgba(255,255,255,0.06) 50%, transparent 50%)
        `,
        backgroundSize: `${sz}px ${sz}px, ${sz}px ${sz}px, ${sz / 2}px ${sz / 2}px, ${sz / 2}px ${sz / 2}px`,
      };
    case 'grid':
    case 'blueprint':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `linear-gradient(${c} 1px, transparent 1px), linear-gradient(90deg, ${c} 1px, transparent 1px)`,
        backgroundSize: `${sz}px ${sz}px`,
      };
    case 'dots':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `radial-gradient(${c} 1.5px, transparent 1.5px)`,
        backgroundSize: `${sz / 2}px ${sz / 2}px`,
      };
    case 'stripes':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `repeating-linear-gradient(-45deg, ${c}, ${c} 6px, transparent 6px, transparent ${sz / 2}px)`,
      };
    case 'scanlines':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `repeating-linear-gradient(0deg, ${c}, ${c} 1px, transparent 1px, transparent 4px)`,
      };
    case 'stars':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `radial-gradient(${c} 1.5px, transparent 1.5px), radial-gradient(${theme.accent2} 1px, transparent 1px)`,
        backgroundSize: `${sz * 2}px ${sz * 2}px, ${sz * 1.4}px ${sz * 1.4}px`,
        backgroundPosition: '0 0, 19px 27px',
      };
    case 'wood-grain':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `repeating-linear-gradient(0deg, ${c}, ${c} 2px, transparent 2px, transparent 18px), repeating-linear-gradient(90deg, rgba(0,0,0,0.06), rgba(0,0,0,0.06) 1px, transparent 1px, transparent 64px)`,
      };
    case 'checker':
      return {
        backgroundColor: theme.bg,
        backgroundImage: `linear-gradient(45deg, ${c} 25%, transparent 25%), linear-gradient(-45deg, ${c} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${c} 75%), linear-gradient(-45deg, transparent 75%, ${c} 75%)`,
        backgroundSize: `${sz}px ${sz}px`,
        backgroundPosition: `0 0, 0 ${sz / 2}px, ${sz / 2}px -${sz / 2}px, -${sz / 2}px 0`,
      };
    default:
      return { backgroundColor: theme.bg };
  }
}

export function getThemeShadowValue(theme: AiCustomTheme): string {
  switch (theme.cardShadow) {
    case 'minecraft-bevel':
      return 'inset 3px 3px 0 rgba(255,255,255,0.28), inset -3px -3px 0 rgba(0,0,0,0.45), 0 6px 0 rgba(0,0,0,0.35)';
    case 'pixel-hard':
      return '4px 4px 0 rgba(0,0,0,0.65)';
    case 'comic':
      return `6px 6px 0 ${theme.surfaceBorder}`;
    case 'neon':
      return `0 0 18px ${theme.accent}, inset 0 0 8px rgba(255,255,255,0.08)`;
    case 'soft':
      return '0 10px 28px rgba(0,0,0,0.22)';
    default:
      return 'none';
  }
}

export function getThemeWindowStyle(theme: AiCustomTheme, alt = false): CSSProperties {
  const baseRadius =
    theme.windowChrome === 'minecraft' || theme.windowChrome === 'retro-os' || theme.windowChrome === 'blueprint'
      ? 0
      : theme.cardRadius;

  return {
    backgroundColor: alt ? theme.surfaceAlt : theme.surface,
    borderColor: theme.surfaceBorder,
    borderWidth: `${theme.windowChrome === 'minecraft' ? Math.max(3, theme.surfaceBorderWidth) : theme.surfaceBorderWidth}px`,
    borderStyle: theme.windowChrome === 'minecraft' ? 'solid' : theme.surfaceBorderStyle,
    borderRadius: `${baseRadius}px`,
    boxShadow: getThemeShadowValue(theme),
    color: theme.text,
    backdropFilter: theme.windowChrome === 'glass-hud' ? 'blur(14px)' : undefined,
    imageRendering: theme.pixelated ? 'pixelated' : undefined,
  };
}

export function getThemeButtonStyle(theme: AiCustomTheme, primary = true): CSSProperties {
  const base: CSSProperties = {
    fontFamily: getAiFontStack(theme.fontFamily),
    borderRadius:
      theme.buttonStyle === 'minecraft' || theme.buttonStyle === 'retro-bevel'
        ? '0px'
        : theme.buttonStyle === 'pill'
          ? '999px'
          : `${theme.buttonRadius}px`,
    letterSpacing: theme.letterSpacing ? `${theme.letterSpacing}em` : undefined,
    textTransform: theme.headingTransform === 'uppercase' ? 'uppercase' : theme.headingTransform === 'lowercase' ? 'lowercase' : undefined,
    cursor: 'pointer',
  };

  if (theme.buttonStyle === 'minecraft') {
    return {
      ...base,
      backgroundColor: primary ? theme.accent : '#8b8b8b',
      color: primary ? theme.accentText : '#ffffff',
      border: '3px solid #1f1f1f',
      boxShadow: primary
        ? 'inset 3px 3px 0 rgba(255,255,255,0.38), inset -3px -3px 0 rgba(0,0,0,0.42), 0 3px 0 rgba(0,0,0,0.45)'
        : 'inset 3px 3px 0 #c6c6c6, inset -3px -3px 0 #555555, 0 3px 0 rgba(0,0,0,0.4)',
      textShadow: '2px 2px 0 rgba(0,0,0,0.45)',
    };
  }
  if (theme.buttonStyle === 'retro-bevel') {
    return {
      ...base,
      backgroundColor: primary ? theme.accent : theme.surfaceAlt,
      color: primary ? theme.accentText : theme.text,
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: '#f8fafc #334155 #334155 #f8fafc',
    };
  }
  if (theme.buttonStyle === 'comic') {
    return {
      ...base,
      backgroundColor: primary ? theme.accent : theme.surface,
      color: primary ? theme.accentText : theme.text,
      border: `3px solid ${theme.surfaceBorder}`,
      boxShadow: `4px 4px 0 ${theme.surfaceBorder}`,
    };
  }
  if (theme.buttonStyle === 'neon') {
    return {
      ...base,
      backgroundColor: primary ? theme.accent : 'transparent',
      color: primary ? theme.accentText : theme.accent,
      border: `2px solid ${theme.accent}`,
      boxShadow: `0 0 14px ${theme.accent}`,
    };
  }
  if (theme.buttonStyle === 'outline') {
    return {
      ...base,
      backgroundColor: 'transparent',
      color: primary ? theme.accent : theme.text,
      border: `2px solid ${primary ? theme.accent : theme.surfaceBorder}`,
    };
  }
  if (theme.buttonStyle === 'glass') {
    return {
      ...base,
      backgroundColor: primary ? theme.accent : 'rgba(255,255,255,0.12)',
      color: primary ? theme.accentText : theme.text,
      border: '1px solid rgba(255,255,255,0.28)',
      backdropFilter: 'blur(10px)',
    };
  }
  return {
    ...base,
    backgroundColor: primary ? theme.accent : theme.surfaceAlt,
    color: primary ? theme.accentText : theme.text,
    border: primary ? '1px solid transparent' : `1px solid ${theme.surfaceBorder}`,
  };
}

export function getImageFilterStyle(img: AiWebImage): CSSProperties {
  const filters: string[] = [];
  if (img.blur > 0) filters.push(`blur(${img.blur}px)`);
  if (img.grayscale > 0) filters.push(`grayscale(${img.grayscale}%)`);
  if (img.saturate !== 100) filters.push(`saturate(${img.saturate}%)`);
  if (img.contrast !== 100) filters.push(`contrast(${img.contrast}%)`);
  if (img.brightness !== 100) filters.push(`brightness(${img.brightness}%)`);

  return {
    objectFit: img.objectFit,
    opacity: img.opacity,
    filter: filters.length > 0 ? filters.join(' ') : undefined,
    imageRendering: img.pixelated ? 'pixelated' : undefined,
  };
}

export function getImageFrameContainerStyle(img: AiWebImage): CSSProperties {
  const shadow =
    img.shadow === 'hard-pixel'
      ? '4px 4px 0 rgba(0,0,0,0.65)'
      : img.shadow === 'glow'
        ? `0 0 22px ${img.borderColor}`
        : img.shadow === 'soft'
          ? '0 12px 28px rgba(0,0,0,0.26)'
          : 'none';

  const base: CSSProperties = {
    borderRadius: `${img.borderRadius}px`,
    boxShadow: shadow,
    transform: img.rotation ? `rotate(${img.rotation}deg)` : undefined,
    width: `${img.widthPercent}%`,
    overflow: 'hidden',
  };

  switch (img.frame) {
    case 'thin':
      return { ...base, border: `1px solid ${img.borderColor}` };
    case 'thick':
      return { ...base, border: `4px solid ${img.borderColor}` };
    case 'pixel':
      return {
        ...base,
        borderRadius: '0px',
        border: `4px solid #1e1e1e`,
        boxShadow: `inset 3px 3px 0 rgba(255,255,255,0.35), inset -3px -3px 0 rgba(0,0,0,0.45), 5px 5px 0 rgba(0,0,0,0.55)`,
      };
    case 'neon':
      return {
        ...base,
        border: `2px solid ${img.borderColor}`,
        boxShadow: `0 0 18px ${img.borderColor}, inset 0 0 10px ${img.borderColor}`,
      };
    case 'glass':
      return {
        ...base,
        padding: '6px',
        backgroundColor: 'rgba(255,255,255,0.16)',
        border: '1px solid rgba(255,255,255,0.38)',
        backdropFilter: 'blur(12px)',
      };
    case 'double':
      return { ...base, border: `4px double ${img.borderColor}` };
    case 'polaroid':
      return {
        ...base,
        padding: '8px 8px 24px 8px',
        backgroundColor: '#f8fafc',
        border: '1px solid rgba(15,23,42,0.15)',
        boxShadow: '0 10px 24px rgba(0,0,0,0.28)',
      };
    case 'dashed':
      return { ...base, border: `2px dashed ${img.borderColor}` };
    case 'wooden':
      return {
        ...base,
        padding: '6px',
        backgroundColor: '#784824',
        border: '3px solid #3f220e',
        boxShadow: 'inset 2px 2px 0 rgba(255,215,170,0.28), inset -2px -2px 0 rgba(0,0,0,0.45), 0 6px 0 rgba(0,0,0,0.3)',
      };
    default:
      return base;
  }
}

export interface WebImageSearchResult {
  url: string;
  title: string;
  credit: string;
}

async function fetchWikipediaPageImagesBrowser(
  host: 'en.wikipedia.org' | 'de.wikipedia.org',
  query: string,
  limit: number,
): Promise<WebImageSearchResult[]> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrlimit: String(Math.max(4, Math.min(10, limit * 3))),
    gsrsearch: query,
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '960',
  });
  try {
    const res = await fetch(`https://${host}/w/api.php?${params.toString()}`);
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
    const out: WebImageSearchResult[] = [];
    for (const page of pages) {
      const url = page.thumbnail?.source || '';
      if (!url || !isSafeHttpsImageUrl(url)) continue;
      if (/\.svg(\.png)?(\?|$)/i.test(url)) continue;
      out.push({
        url,
        title: (page.title || query).slice(0, 80),
        credit: 'Wikipedia / Wikimedia',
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

async function searchWikimediaCommonsBrowserOnce(
  cleaned: string,
  limit: number,
): Promise<WebImageSearchResult[]> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: String(Math.max(1, Math.min(8, limit * 2))),
    gsrsearch: `${cleaned} filetype:bitmap`,
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
    iiurlwidth: '960',
  });

  try {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`);
    if (!res.ok) return [];
    const data = (await res.json()) as {
      error?: unknown;
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: { url?: string; thumburl?: string; mime?: string; width?: number }[];
          }
        >;
      };
    };
    if (data.error) return [];
    const pages = Object.values(data.query?.pages ?? {});
    const out: WebImageSearchResult[] = [];
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      if (info.mime && !/^image\/(jpeg|png|webp)$/i.test(info.mime)) continue;
      const candidate = info.thumburl || info.url || '';
      if (!isSafeHttpsImageUrl(candidate)) continue;
      out.push({
        url: candidate,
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

/**
 * Sucht echte, frei nutzbare Web-Bilder über Wikimedia Commons (funktioniert direkt
 * im Browser mit `origin=*`, z. B. auch auf GitHub Pages ohne API-Key), mit Fallback
 * auf Wikipedia-Artikelbilder und vereinfachte Suchbegriffe.
 */
export async function searchWikimediaImagesBrowser(
  query: string,
  limit = 4,
): Promise<WebImageSearchResult[]> {
  const candidates = buildImageQueryCandidates(query);
  for (const candidate of candidates) {
    const commonsHits = await searchWikimediaCommonsBrowserOnce(candidate, limit);
    if (commonsHits.length > 0) return commonsHits;
    const enHits = await fetchWikipediaPageImagesBrowser('en.wikipedia.org', candidate, limit);
    if (enHits.length > 0) return enHits;
    const deHits = await fetchWikipediaPageImagesBrowser('de.wikipedia.org', candidate, limit);
    if (deHits.length > 0) return deHits;
  }
  return [];
}

/** Sucht Bilder über die eigene Server-Route, mit automatischem Wikimedia-Fallback auf GitHub Pages. */
export async function searchWebImages(query: string, limit = 4): Promise<WebImageSearchResult[]> {
  try {
    const res = await fetch(
      `/api/images/search?q=${encodeURIComponent(query.trim().slice(0, 80))}&limit=${Math.max(1, Math.min(8, limit))}`,
      { headers: { Accept: 'application/json' } },
    );
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const data = (await res.json()) as { results?: unknown };
      if (Array.isArray(data.results)) {
        const clean = data.results
          .filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === 'object')
          .filter((r) => isSafeHttpsImageUrl(r.url))
          .map((r) => ({
            url: String(r.url),
            title: str(r.title, 80, query),
            credit: str(r.credit, 60, 'Wikimedia Commons'),
          }));
        if (clean.length > 0) return clean;
      }
    }
  } catch {
    // Fallback direkt auf Wikimedia Commons
  }
  return searchWikimediaImagesBrowser(query, limit);
}

/** Löst KI-Bildwünsche (`imageRequests`) im Browser zu echten HTTPS-Webbildern auf. */
export async function resolveImageRequestsInBrowser(
  requests: AiImageRequest[],
): Promise<AiWebImage[]> {
  const results = await Promise.all(
    requests.slice(0, 5).map(async (req): Promise<AiWebImage | null> => {
      const hits = await searchWebImages(req.query, 2);
      const hit = hits[0];
      if (!hit) return null;
      return {
        id: req.id,
        url: hit.url,
        alt: req.alt || hit.title,
        query: req.query,
        credit: hit.credit,
        placement: req.placement,
        frame: req.frame ?? 'thin',
        borderColor: req.borderColor ?? 'rgba(255,255,255,0.45)',
        borderRadius: req.borderRadius ?? (req.frame === 'pixel' ? 0 : 12),
        opacity: req.opacity ?? (req.placement === 'background' ? 0.35 : 1),
        blur: req.blur ?? 0,
        grayscale: req.grayscale ?? 0,
        saturate: req.saturate ?? 100,
        contrast: req.contrast ?? 100,
        brightness: req.brightness ?? 100,
        objectFit: req.objectFit ?? 'cover',
        pixelated: req.pixelated ?? req.frame === 'pixel',
        shadow: req.shadow ?? (req.frame === 'pixel' ? 'hard-pixel' : 'soft'),
        overlayTint: req.overlayTint,
        rotation: req.rotation ?? 0,
        widthPercent: req.widthPercent ?? 100,
      };
    }),
  );
  return results.filter((x): x is AiWebImage => Boolean(x));
}
