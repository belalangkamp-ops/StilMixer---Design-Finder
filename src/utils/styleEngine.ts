import {
  AiCreationsState,
  AiCustomBlock,
  AiCustomLayout,
  AiCustomTheme,
  AiFreeCanvas,
  AiLayoutSection,
  AiWebImage,
  AppearanceMode,
  ColorFocusState,
  DemoTemplateId,
  ExperienceMode,
  InteractiveEffectId,
  MoodTag,
  ReferenceImage,
  StickerIconSpec,
  StyleBlock,
  StyleCategoryId,
} from '../types/style';
import { STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { STYLE_CATEGORIES } from '../data/categories';
import { BASE_COLOR_PRESETS } from '../data/colors';
import { MEDIUM_MODE_ID_SET } from '../data/mediumMode';
import { SIMPLE_MODE_IDS } from '../data/simpleMode';
import { STICKER_SETS } from '../data/stickers';
import { DEMO_TEMPLATES } from '../data/templates';

const SIMPLE_MODE_ID_SET = new Set(SIMPLE_MODE_IDS);

export function resolveEffectivePromptMode(
  mode: ExperienceMode,
  activeIds: string[],
  hasAiExtensions = false,
): ExperienceMode {
  if (mode === 'advanced' || hasAiExtensions) return 'advanced';
  if (mode === 'simple' && activeIds.some((id) => !SIMPLE_MODE_ID_SET.has(id))) {
    return 'advanced';
  }
  if (mode === 'medium' && activeIds.some((id) => !MEDIUM_MODE_ID_SET.has(id))) {
    return 'advanced';
  }
  return mode;
}

const LIGHT_POLARITY_IDS = new Set(['col-light']);
const DARK_POLARITY_IDS = new Set(['col-dark', 'col-oled']);

/**
 * Synchronisiert das An-/Ausschalten einzelner Bausteine mit dem unabhängigen
 * Hell-/Dunkel-Schalter, damit sich z. B. „Dunkelmodus" und der Schalter nie widersprechen.
 */
export function toggleBlockWithAppearance(
  activeIds: string[],
  currentAppearance: AppearanceMode,
  blockId: string,
): { activeIds: string[]; appearance: AppearanceMode } {
  const isActive = activeIds.includes(blockId);

  if (DARK_POLARITY_IDS.has(blockId)) {
    if (isActive) {
      return {
        activeIds: activeIds.filter((id) => id !== blockId),
        appearance: currentAppearance,
      };
    }
    const cleaned = activeIds.filter((id) => !LIGHT_POLARITY_IDS.has(id) && !DARK_POLARITY_IDS.has(id));
    return {
      activeIds: [...cleaned, blockId],
      appearance: 'dark',
    };
  }

  if (LIGHT_POLARITY_IDS.has(blockId)) {
    if (isActive) {
      return {
        activeIds: activeIds.filter((id) => id !== blockId),
        appearance: currentAppearance,
      };
    }
    const cleaned = activeIds.filter((id) => !DARK_POLARITY_IDS.has(id) && !LIGHT_POLARITY_IDS.has(id));
    return {
      activeIds: [...cleaned, blockId],
      appearance: 'light',
    };
  }

  return {
    activeIds: isActive
      ? activeIds.filter((id) => id !== blockId)
      : [...activeIds, blockId],
    appearance: currentAppearance,
  };
}

/**
 * Schaltet den Hell-/Dunkel-Schalter um und entfernt widersprüchliche
 * Polaritäts-Bausteine (Hellmodus / Dunkelmodus / OLED), während alle anderen
 * Bausteine und die Grundfarbe vollständig erhalten bleiben.
 */
export function applyAppearanceSwitch(
  activeIds: string[],
  nextAppearance: AppearanceMode,
): string[] {
  if (nextAppearance === 'light') {
    return activeIds.filter((id) => !DARK_POLARITY_IDS.has(id));
  }
  return activeIds.filter((id) => !LIGHT_POLARITY_IDS.has(id));
}

export interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

/** Konvertiert #RRGGBB in HSL-Werte. */
export function hexToHsl(hex: string): HSL {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const intVal = Number.parseInt(full, 16);
  const r = Number.isNaN(intVal) ? 0.1 : ((intVal >> 16) & 255) / 255;
  const g = Number.isNaN(intVal) ? 0.5 : ((intVal >> 8) & 255) / 255;
  const b = Number.isNaN(intVal) ? 0.3 : (intVal & 255) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

/** Konvertiert HSL nach #RRGGBB. */
export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** Kürzester Winkel-Abstand zwischen zwei Farbtönen (-180..180). */
function shortestHueDelta(from: number, to: number): number {
  let d = ((to - from + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

/**
 * Berechnet die 4 Effekt-Farben (`--fx-c1`..`--fx-c4`) für RGB-Flow, Neon, Aurora & Hologramm.
 * - Wenn Farb-Fokus AUS (oder 0 %): volles Regenbogen-Spektrum.
 * - Wenn Farb-Fokus AN: verschiebt alle 4 Stopps anteilig in Richtung der Grundfarbe,
 *   sodass z. B. "Grün-RGB" bei 80 % aus Limette, Smaragd, Mint und Türkis besteht!
 */
export function computeEffectPalette(colorFocus: ColorFocusState): {
  c1: string;
  c2: string;
  c3: string;
  c4: string;
  accent: string;
  accentSoft: string;
  borderTint: string;
  bgTint: string;
  isFocused: boolean;
  isNeutral: boolean;
} {
  const defaultRainbow = ['#ff3b6b', '#facc15', '#10b981', '#3b82f6'];
  if (!colorFocus.enabled || colorFocus.strength <= 0) {
    return {
      c1: defaultRainbow[0],
      c2: defaultRainbow[1],
      c3: defaultRainbow[2],
      c4: defaultRainbow[3],
      accent: '#2563eb',
      accentSoft: 'rgba(37, 99, 235, 0.12)',
      borderTint: 'rgba(15, 23, 42, 0.12)',
      bgTint: 'rgba(37, 99, 235, 0.04)',
      isFocused: false,
      isNeutral: false,
    };
  }

  const strength = Math.max(0, Math.min(100, colorFocus.strength)) / 100;
  const base = hexToHsl(colorFocus.hex);
  const isNeutral = base.s < 10;

  if (isNeutral) {
    // Schwarz/Weiß-Fokus lenkt Effekte auf kühle Silber-/Graphit-Nuancen
    const satScale = Math.round((1 - strength) * 75);
    return {
      c1: hslToHex(220, satScale, 25),
      c2: hslToHex(220, satScale, 52),
      c3: hslToHex(220, satScale, 76),
      c4: hslToHex(220, satScale, 40),
      accent: '#18181b',
      accentSoft: 'rgba(24, 24, 27, 0.12)',
      borderTint: `rgba(24, 24, 27, ${(0.12 + strength * 0.45).toFixed(2)})`,
      bgTint: `rgba(24, 24, 27, ${(strength * 0.08).toFixed(2)})`,
      isFocused: true,
      isNeutral: true,
    };
  }

  // Nuancierte Bandbreite um die Grundfarbe (analoges Spektrum)
  const targetOffsets = [-28, -6, 18, 42];
  const targetLums = [58, 50, 62, 46];
  const targetSats = [Math.max(58, base.s), Math.max(68, base.s), Math.max(62, base.s), Math.max(55, base.s - 8)];

  const blended = defaultRainbow.map((rawHex, idx) => {
    const raw = hexToHsl(rawHex);
    const targetHue = base.h + targetOffsets[idx];
    const h = raw.h + shortestHueDelta(raw.h, targetHue) * strength;
    const s = raw.s + (targetSats[idx] - raw.s) * strength;
    const l = raw.l + (targetLums[idx] - raw.l) * strength;
    return hslToHex(h, s, l);
  });

  const accent = hslToHex(base.h, Math.max(52, base.s), Math.min(54, Math.max(36, base.l)));
  const accentSoftHue = hslToHex(base.h, Math.max(45, base.s - 10), 50);

  return {
    c1: blended[0],
    c2: blended[1],
    c3: blended[2],
    c4: blended[3],
    accent,
    accentSoft: `color-mix(in srgb, ${accentSoftHue} ${Math.round(12 + strength * 16)}%, transparent)`,
    borderTint: `color-mix(in srgb, ${accent} ${Math.round(18 + strength * 58)}%, transparent)`,
    bgTint: `color-mix(in srgb, ${accent} ${Math.round(strength * 14)}%, transparent)`,
    isFocused: true,
    isNeutral: false,
  };
}

export interface ComposedMix {
  classNames: string[];
  cssVars: Record<string, string>;
  stickerSetIds: string[];
  interactiveEffectIds: InteractiveEffectId[];
  activeBlocks: StyleBlock[];
  hasColorFocus: boolean;
  focusPalette: ReturnType<typeof computeEffectPalette>;
}

/**
 * Führt beliebig viele aktive Bausteine + optionale Grundfarbe konfliktarm zusammen.
 * Kontrastierende Stile (z. B. Trampolin-Sticker + Liquid Glass + RGB-Flow + Pixel)
 * bleiben alle gleichzeitig sichtbar.
 */
export function composeMixStyles(
  activeIds: string[],
  colorFocus: ColorFocusState,
  lookup: Record<string, StyleBlock> = STYLE_BLOCKS_BY_ID,
  appearance: AppearanceMode = 'light',
): ComposedMix {
  const activeBlocks = activeIds
    .map((id) => lookup[id])
    .filter((b): b is StyleBlock => Boolean(b));

  const classSet = new Set<string>([
    'sm-preview',
    appearance === 'dark' ? 'sm-appearance-dark' : 'sm-appearance-light',
  ]);
  const cssVars: Record<string, string> = {};
  const stickerSetIds: string[] = [];
  const interactiveEffectIds: InteractiveEffectId[] = [];

  for (const block of activeBlocks) {
    if (block.effectClasses) {
      for (const cls of block.effectClasses) {
        classSet.add(cls);
      }
    }
    if (block.cssVars) {
      Object.assign(cssVars, block.cssVars);
    }
    if (block.stickerSetId && !stickerSetIds.includes(block.stickerSetId)) {
      stickerSetIds.push(block.stickerSetId);
    }
    if (block.interactiveEffectId && !interactiveEffectIds.includes(block.interactiveEffectId)) {
      interactiveEffectIds.push(block.interactiveEffectId);
    }
  }

  const focusPalette = computeEffectPalette(colorFocus);
  cssVars['--fx-c1'] = focusPalette.c1;
  cssVars['--fx-c2'] = focusPalette.c2;
  cssVars['--fx-c3'] = focusPalette.c3;
  cssVars['--fx-c4'] = focusPalette.c4;

  if (focusPalette.isFocused) {
    classSet.add('sm-has-color-focus');
    cssVars['--sm-focus-color'] = colorFocus.hex;
    cssVars['--sm-focus-strength'] = `${Math.max(0, Math.min(100, colorFocus.strength))}%`;
    cssVars['--sm-focus-accent'] = focusPalette.accent;
    cssVars['--sm-focus-accent-soft'] = focusPalette.accentSoft;
    cssVars['--sm-focus-border'] = focusPalette.borderTint;
    cssVars['--sm-focus-bg-tint'] = focusPalette.bgTint;
    if (focusPalette.isNeutral) {
      classSet.add('sm-focus-neutral');
    }
  }

  return {
    classNames: Array.from(classSet),
    cssVars,
    stickerSetIds,
    interactiveEffectIds,
    activeBlocks,
    hasColorFocus: focusPalette.isFocused,
    focusPalette,
  };
}

export interface FilterOptions {
  categoryId?: StyleCategoryId | 'all';
  search?: string;
  mood?: MoodTag | null;
  onlyActive?: boolean;
  activeIds?: string[];
}

/**
 * Filtert den Baustein-Katalog nach Kategorie, Suchbegriff, Stimmung und „Nur aktive".
 */
export function filterBlocks(blocks: StyleBlock[], options: FilterOptions): StyleBlock[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const activeSet = new Set(options.activeIds ?? []);

  return blocks.filter((block) => {
    if (options.onlyActive && !activeSet.has(block.id)) return false;
    if (!options.onlyActive && options.categoryId && options.categoryId !== 'all' && !query && !options.mood) {
      if (block.categoryId !== options.categoryId) return false;
    }
    if (options.mood && !block.moods.includes(options.mood)) return false;
    if (query) {
      const haystack = [block.name, block.description, ...block.tags].join(' ').toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function pickRandom<T>(items: T[], rng: () => number): T | undefined {
  if (items.length === 0) return undefined;
  const idx = Math.floor(rng() * items.length);
  return items[Math.min(idx, items.length - 1)];
}

/**
 * Generiert einen zufälligen Mix:
 * - 'onePerCategory': Genau 1 zufälliger Baustein aus jeder der 6 Hauptkategorien
 * - 'wild': Wilde, überraschende Kombination aus 4–7 Bausteinen quer durch alle Ebenen
 * - 'balanced': Harmonische Kombination (Muster/Sticker + Oberfläche + Stil + Farbe + Form + Schrift + Bewegung)
 */
export function generateRandomMix(
  blocks: StyleBlock[],
  mode: 'wild' | 'balanced' | 'onePerCategory',
  rng: () => number = Math.random,
): string[] {
  if (mode === 'onePerCategory') {
    const picked: string[] = [];
    for (const cat of STYLE_CATEGORIES) {
      const pool = blocks.filter((b) => b.categoryId === cat.id);
      const choice = pickRandom(pool, rng);
      if (choice) picked.push(choice.id);
    }
    return picked;
  }

  if (mode === 'wild') {
    const targetCount = 4 + Math.floor(rng() * 4); // 4 bis 7
    const shuffled = [...blocks].sort(() => rng() - 0.5);
    const chosen: string[] = [];
    const seenIds = new Set<string>();
    // Sorge dafür, dass oft ein Sticker oder Licht-Effekt dabei ist
    const funPool = blocks.filter((b) => b.featured || b.layer === 'sticker' || b.layer === 'light');
    const first = pickRandom(funPool, rng);
    if (first) {
      chosen.push(first.id);
      seenIds.add(first.id);
    }
    for (const b of shuffled) {
      if (chosen.length >= targetCount) break;
      if (!seenIds.has(b.id)) {
        chosen.push(b.id);
        seenIds.add(b.id);
      }
    }
    return chosen;
  }

  // 'balanced' – dreht breit durch fast alle Ebenen inkl. interaktiver Effekte
  const byLayer = (layer: StyleBlock['layer']) => blocks.filter((b) => b.layer === layer);
  const picked: string[] = [];
  const maybeAdd = (arr: StyleBlock[], chance = 1) => {
    if (rng() <= chance) {
      const item = pickRandom(arr, rng);
      if (item && !picked.includes(item.id)) picked.push(item.id);
    }
  };
  maybeAdd(byLayer('sticker'), 0.6);
  maybeAdd(byLayer('pattern'), 0.7);
  maybeAdd(byLayer('light'), 0.65);
  maybeAdd(byLayer('interactive'), 0.7);
  maybeAdd(byLayer('surface'), 0.75);
  maybeAdd(byLayer('era'), 0.85);
  maybeAdd(byLayer('theme'), 0.85);
  maybeAdd(byLayer('radius'), 0.85);
  maybeAdd(byLayer('border'), 0.65);
  maybeAdd(byLayer('shadow'), 0.65);
  maybeAdd(byLayer('font'), 0.75);
  maybeAdd(byLayer('case'), 0.55);
  maybeAdd(byLayer('spacing'), 0.35);
  maybeAdd(byLayer('layout'), 0.55);
  maybeAdd(byLayer('density'), 0.45);
  maybeAdd(byLayer('motion'), 0.7);
  return picked;
}

const ALL_DEMO_TEMPLATE_IDS = Object.keys(DEMO_TEMPLATES) as DemoTemplateId[];

/**
 * Erzeugt eine zufällige Grundfarbe samt Fokus-Stärke.
 * - ~82 % aktiv mit Presets oder freier kräftiger Zufallsfarbe (damit man den Wechsel sofort sieht)
 * - ~18 % deaktiviert für volles freies Regenbogen-Spektrum
 * - Vermeidet möglichst denselben Hex-Wert direkt hintereinander.
 */
export function generateRandomColorFocus(
  current: ColorFocusState,
  rng: () => number = Math.random,
): ColorFocusState {
  const enabled = rng() >= 0.18;
  const useCustomHex = rng() < 0.22;

  let hex: string;
  let name: string;

  if (useCustomHex) {
    const hue = Math.floor(rng() * 360);
    const sat = 68 + Math.floor(rng() * 28); // 68–95 %
    const light = 40 + Math.floor(rng() * 18); // 40–57 %
    hex = hslToHex(hue, sat, light).toUpperCase();
    name = 'Eigene Farbe';
  } else {
    const currentHex = current.hex.toLowerCase();
    const candidates = BASE_COLOR_PRESETS.filter((p) => p.hex.toLowerCase() !== currentHex);
    const chosen = pickRandom(candidates.length > 0 ? candidates : BASE_COLOR_PRESETS, rng) ?? BASE_COLOR_PRESETS[0];
    hex = chosen.hex;
    name = chosen.name;
  }

  // Fokus-Stärke in sauberen 5-%-Schritten zwischen 20 % und 100 %
  const strength = 20 + Math.floor(rng() * 17) * 5;

  return {
    enabled,
    hex,
    name,
    strength,
  };
}

export interface SurpriseStateInput {
  blocks: StyleBlock[];
  currentTemplateId: DemoTemplateId;
  currentAppearance: AppearanceMode;
  currentColorFocus: ColorFocusState;
  mode: ExperienceMode;
  rng?: () => number;
}

export interface SurpriseStateResult {
  activeIds: string[];
  templateId: DemoTemplateId;
  appearance: AppearanceMode;
  colorFocus: ColorFocusState;
}

/**
 * „Überrasch mich“-Volldreh: Wechselt wirklich an ALLEM gleichzeitig –
 * andere Demo-Webseite, Hell/Dunkel-Modus, Grundfarbe & Fokus-Stärke
 * sowie eine komplett neue Baustein-Kombination (inkl. interaktiver Effekte).
 */
export function generateSurpriseState({
  blocks,
  currentTemplateId,
  currentColorFocus,
  mode,
  rng = Math.random,
}: SurpriseStateInput): SurpriseStateResult {
  // 1. Immer zu einer anderen Demo-Webseite springen
  const otherTemplates = ALL_DEMO_TEMPLATE_IDS.filter((id) => id !== currentTemplateId);
  const templateId = pickRandom(otherTemplates.length > 0 ? otherTemplates : ALL_DEMO_TEMPLATE_IDS, rng) ?? currentTemplateId;

  // 2. Bausteine breit neu auswürfeln
  let activeIds: string[];
  if (mode === 'simple') {
    const shuffled = [...blocks].sort(() => rng() - 0.5);
    const count = 3 + Math.floor(rng() * 4); // 3 bis 6
    activeIds = shuffled.slice(0, Math.min(count, shuffled.length)).map((b) => b.id);
  } else {
    const roll = rng();
    const strategy: 'balanced' | 'wild' | 'onePerCategory' =
      roll < 0.55 ? 'balanced' : roll < 0.85 ? 'wild' : 'onePerCategory';
    activeIds = generateRandomMix(blocks, strategy, rng);
    // Bei 'wild' oder 'onePerCategory' oft zusätzlich einen interaktiven Effekt dazumischen
    if (strategy !== 'balanced' && rng() < 0.65) {
      const interactivePool = blocks.filter((b) => b.layer === 'interactive' && !activeIds.includes(b.id));
      const bonusFx = pickRandom(interactivePool, rng);
      if (bonusFx) activeIds = [...activeIds, bonusFx.id];
    }
  }

  // 3. Hell/Dunkel zufällig drehen & mit ggf. gezogenen Polaritäts-Bausteinen synchron halten
  let appearance: AppearanceMode = rng() < 0.5 ? 'light' : 'dark';
  const hasDarkBlock = activeIds.some((id) => DARK_POLARITY_IDS.has(id));
  const hasLightBlock = activeIds.some((id) => LIGHT_POLARITY_IDS.has(id));
  if (hasDarkBlock && hasLightBlock) {
    activeIds = activeIds.filter((id) =>
      appearance === 'dark' ? !LIGHT_POLARITY_IDS.has(id) : !DARK_POLARITY_IDS.has(id),
    );
  } else if (hasDarkBlock) {
    appearance = 'dark';
  } else if (hasLightBlock) {
    appearance = 'light';
  }

  // 4. Grundfarbe & Fokus-Stärke ebenfalls zufällig neu würfeln
  const colorFocus = generateRandomColorFocus(currentColorFocus, rng);

  return {
    activeIds,
    templateId,
    appearance,
    colorFocus,
  };
}

/**
 * Erstellt eine menschlich lesbare Beschreibung (Rezept) für den Export.
 */
export function buildRecipeText(
  activeIds: string[],
  colorFocus: ColorFocusState,
  lookup: Record<string, StyleBlock> = STYLE_BLOCKS_BY_ID,
  appearance: AppearanceMode = 'light',
  aiCreations?: AiCreationsState,
): string {
  const blocks = activeIds.map((id) => lookup[id]).filter((b): b is StyleBlock => Boolean(b));
  const lines: string[] = ['StilMixer – Mein Design-Rezept', '=============================='];

  if (aiCreations?.topic?.trim()) {
    lines.push(`Thema: ${aiCreations.topic.trim()}`);
  }
  lines.push(`Darstellung: ${appearance === 'dark' ? 'Dunkel (Dark Mode)' : 'Hell (Light Mode)'}`);

  if (colorFocus.enabled) {
    lines.push(`Grundfarbe: ${colorFocus.name} (${colorFocus.hex}) · Fokus-Stärke: ${colorFocus.strength} %`);
  } else {
    lines.push('Grundfarbe: Aus (freies Farbspektrum / voller Regenbogen)');
  }

  lines.push(`Aktive Bausteine (${blocks.length}):`);
  if (blocks.length === 0) {
    lines.push('– Basis-Ansicht (noch keine Bausteine aktiviert)');
  } else {
    for (const cat of STYLE_CATEGORIES) {
      const catBlocks = blocks.filter((b) => b.categoryId === cat.id);
      if (catBlocks.length > 0) {
        lines.push(`• ${cat.shortLabel}: ${catBlocks.map((b) => b.name).join(', ')}`);
      }
    }
  }

  if (aiCreations) {
    const enabledCustomBlocks = aiCreations.customBlocks.filter((b) => b.enabled);
    if (aiCreations.themeEnabled && aiCreations.customTheme) {
      lines.push(`• Eigener Look: ${aiCreations.customTheme.name} – ${aiCreations.customTheme.summary}`);
    }
    if (enabledCustomBlocks.length > 0) {
      lines.push(`• Eigene KI-Bausteine (${enabledCustomBlocks.length}): ${enabledCustomBlocks.map((b) => b.name).join(', ')}`);
    }
    if (aiCreations.webImages.length > 0) {
      lines.push(`• Web-Bilder (${aiCreations.webImages.length}): ${aiCreations.webImages.map((img) => img.alt || img.query).join(', ')}`);
    }
  }

  return lines.join('\n');
}

/**
 * Generiert den wichtigsten kopierbaren CSS-Auszug für den aktuellen Mix.
 */
export function buildRecipeCss(
  activeIds: string[],
  colorFocus: ColorFocusState,
  lookup: Record<string, StyleBlock> = STYLE_BLOCKS_BY_ID,
  appearance: AppearanceMode = 'light',
): string {
  const composed = composeMixStyles(activeIds, colorFocus, lookup, appearance);
  const varsLines = Object.entries(composed.cssVars).map(([k, v]) => `  ${k}: ${v};`);
  const classSummary = composed.classNames.filter((c) => c !== 'sm-preview').join(' ');

  return [
    `/* Aktive StilMixer-Klassen: ${classSummary || 'basis'} */`,
    ':root {',
    ...varsLines,
    '}',
  ].join('\n');
}

const STICKER_KIND_LABELS: Record<StickerIconSpec['kind'], string> = {
  'trampoline-jump': 'Trampolinspringer im Salto',
  'trampoline-bed': 'Trampolin-Sprungtuch',
  'gym-ribbon': 'Gymnastikband',
  'gym-rings': 'Turnringe',
  football: 'Fußball',
  basketball: 'Basketball',
  'swim-goggles': 'Schwimmbrille',
  'swim-wave': 'Wasserwelle',
  'track-shoe': 'Laufschuh',
  stopwatch: 'Stoppuhr',
  skateboard: 'Skateboard',
  bicycle: 'Fahrrad',
  'climbing-hold': 'Klettergriff',
  carabiner: 'Karabiner',
  'martial-belt': 'Kampfsport-Gürtel',
  'chess-knight': 'Schach-Springer',
  'chess-king': 'Schach-König',
  gamepad: 'Gamepad-Controller',
  'pixel-heart': 'Pixel-Herz',
  headphones: 'Kopfhörer',
  'music-note': 'Musiknote',
  paintbrush: 'Pinsel',
  palette: 'Farbpalette',
  book: 'Buch',
  bookmark: 'Lesezeichen',
  camera: 'Kamera',
  aperture: 'Kamera-Blende',
  'chef-hat': 'Kochmütze',
  whisk: 'Schneebesen',
  compass: 'Kompass',
  'paper-plane': 'Papierflieger',
  flask: 'Labor-Kolben',
  atom: 'Atom-Symbol',
  rocket: 'Rakete',
  planet: 'Planet',
  cat: 'Katze',
  paw: 'Pfotenabdruck',
  'dog-bone': 'Knochen',
  'dog-face': 'Hundegesicht',
  butterfly: 'Schmetterling',
  dino: 'Dinosaurier',
  footprint: 'Dino-Fußabdruck',
  monstera: 'Monstera-Blatt',
  flower: 'Blume',
  'code-brackets': 'Code-Klammern',
  microchip: 'Mikrochip',
  'star-burst': 'Stern-Funkeln',
  'spring-coil': 'Sprungfeder',
};

const BORDER_STYLE_LABELS: Record<string, string> = {
  solid: 'durchgezogen',
  dashed: 'gestrichelt',
  dotted: 'gepunktet',
  double: 'doppelt',
};

const LAYER_ROLE_LABELS: Record<NonNullable<StyleBlock['layer']>, string> = {
  pattern: 'Seitenhintergrund-Muster',
  sticker: 'Dekorative Hintergrund-Sticker',
  light: 'Licht- und Farbeffekt',
  interactive: 'Interaktiver Effekt (reagiert auf Maus, Klick, Hover oder Scroll)',
  surface: 'Material & Oberfläche von Karten, Boxen und Navigation',
  era: 'Gesamt-Stilrichtung & Gestaltungssprache',
  theme: 'Stil-Charakter & Farbwirkung',
  radius: 'Eckenform von Karten, Buttons und Feldern',
  border: 'Rahmen- und Konturengestaltung',
  shadow: 'Schatten & räumliche Tiefe',
  tilt: 'Leichte, verspielte Karten-Neigung',
  font: 'Schriftart & Typografie',
  case: 'Groß-/Kleinschreibung in Überschriften und Labels',
  spacing: 'Text- und Element-Abstände',
  density: 'Seiten-Dichte & Luftigkeit',
  layout: 'Struktur & Aufbau der Inhalte',
  motion: 'Animation, Übergänge & Hover-Verhalten',
  weight: 'Schriftstärke von Überschriften',
};

function describeEffectDetails(
  block: StyleBlock,
  colorFocus: ColorFocusState,
  focusPalette: ReturnType<typeof computeEffectPalette>,
  appearance: AppearanceMode,
): string[] {
  const notes: string[] = [];
  const classes = new Set(block.effectClasses ?? []);
  const isDark = appearance === 'dark';
  const focusNote = colorFocus.enabled
    ? `in abgestimmten ${colorFocus.name}-Nuancen (${focusPalette.c1}, ${focusPalette.c2}, ${focusPalette.c3}, ${focusPalette.c4}) statt als wilder Voll-Regenbogen`
    : 'im vollen, lebendigen Farbspektrum (Regenbogen-Verlauf)';

  // Licht- & Leuchteffekte
  if (classes.has('sm-fx-rgb-flow')) {
    notes.push(`Fließender, sanft animierter Farbverlauf entlang von Rahmen und Akzentkanten – ${focusNote}.`);
  }
  if (classes.has('sm-fx-neon-glow')) {
    notes.push(`Leuchtende Außenkonturen und subtiler Lichtschein rund um aktive Karten, Buttons und Highlights – ${focusNote}.`);
  }
  if (classes.has('sm-fx-aurora')) {
    notes.push(`Weiche, großflächige Polarlicht-Farbschleier im Hintergrund hinter dem Inhalt – ${focusNote}.`);
  }
  if (classes.has('sm-fx-biolum')) {
    notes.push(`Schimmernde, tief leuchtende Lichtpunkte bzw. Glow-Felder (${isDark ? 'auf dunklem Grund besonders kontrastreich' : 'auf hellem Grund dezent lasierend'}) – ${focusNote}.`);
  }
  if (classes.has('sm-fx-duotone-glow')) {
    notes.push(`Zweifarbiges Lichtspiel zwischen zwei gegenüberliegenden Ecken bzw. Rändern – ${focusNote}.`);
  }
  if (classes.has('sm-fx-color-pulse')) {
    notes.push(`Sanftes, langsames Pulsieren von Akzentfarbe und Rand-Leuchten, ohne Hektik oder Flackern.`);
  }
  if (classes.has('sm-fx-rim-light')) {
    notes.push(`Helle, präzise Lichtkante entlang der oberen bzw. seitlichen Kartenränder für plastische Tiefe.`);
  }
  if (classes.has('sm-fx-laser-grid')) {
    notes.push(`Feines, leuchtendes Rasterlinien-Gitter im Hintergrund (${colorFocus.enabled ? `in ${colorFocus.name}-Tönen` : 'in kühlem Cyan/Neon'}).`);
  }
  if (classes.has('sm-fx-scanlines')) {
    notes.push('Sehr feine, halbtransparente horizontale Bildschirm-Linien (dezent, damit Text mühelos lesbar bleibt).');
  }
  if (classes.has('sm-fx-spotlight')) {
    notes.push(`Weicher Lichtkegel im oberen/mittleren Bereich, der den Blick auf den Haupttitel lenkt${colorFocus.enabled ? ` (sanft in ${colorFocus.name} eingefärbt)` : ''}.`);
  }

  // Glas- & Oberflächen-Effekte
  if (classes.has('sm-surf-liquid-glass')) {
    notes.push(
      `Stark durchscheinende „Liquid Glass“-Karten und -Navigationsleisten mit kräftiger Hintergrund-Unschärfe (Backdrop-Blur), weichen Glanzkanten und plastischer Lichtbrechung; ${
        isDark
          ? 'im Dunkelmodus mit ausreichend dunkler Tönung, damit weiße Schrift vor Stickern und Mustern perfekt lesbar bleibt.'
          : 'im Hellmodus mit klarer, milchig-heller Tönung und guter Textlesbarkeit.'
      }${colorFocus.enabled ? ` Glanz und Kante nehmen dezent ${colorFocus.name} auf.` : ''}`,
    );
  }
  if (classes.has('sm-surf-frosted-glass')) {
    notes.push(
      `Mattes Milchglas (Backdrop-Blur) für Karten und Leisten mit feiner Außenkante; ${
        isDark ? 'dunkel abgetönt für hohen Kontrast' : 'hell und luftig mit klarem Kontrast'
      }.`,
    );
  }
  if (classes.has('sm-surf-hologram')) {
    notes.push(`Schillernder Perlmutt-/Hologramm-Schimmer auf Oberflächen und Kartenrändern – ${focusNote}.`);
  }
  if (classes.has('sm-surf-chrome')) {
    notes.push('Glänzende Metall-/Chrom-Verläufe mit scharfen Lichtreflexen auf Rändern und Flächen.');
  }
  if (classes.has('sm-surf-neumorph')) {
    notes.push(`Weich geprägte Soft-UI-Optik: Karten scheinen durch abgestimmte helle und dunkle Schatten sanft aus der ${isDark ? 'dunklen' : 'hellen'} Grundfläche hervorzutreten.`);
  }
  if (classes.has('sm-surf-ice-crystal')) {
    notes.push(`Kühle, kristallin-klare Glasoptik mit hellen Reflexkanten${colorFocus.enabled ? ` und leichtem ${colorFocus.name}-Stich` : ''}.`);
  }
  if (classes.has('sm-surf-soap-bubble')) {
    notes.push(`Zarte, irisierende Seifenblasen-Schimmer auf Kartenkanten – ${focusNote}.`);
  }
  if (classes.has('sm-surf-velvet')) {
    notes.push(`Weiche, matte Samt-Anmutung mit gedämpften Kontrasten und sanfter Tiefenwirkung${colorFocus.enabled ? ` in ${colorFocus.name}-Tönung` : ''}.`);
  }
  if (classes.has('sm-surf-paper-cutout')) {
    notes.push('Geschichtete Papier-Optik mit klaren Schnittkanten und leicht abgesetzten Schlagschatten.');
  }
  if (classes.has('sm-surf-brushed-alu')) {
    notes.push('Dezent gebürstete Metallstruktur mit ruhigem, technischem Glanz.');
  }
  if (classes.has('sm-surf-ceramic')) {
    notes.push('Glatte, ruhig glänzende Keramik-Oberflächen mit weichen Schatten.');
  }
  if (classes.has('sm-surf-matte-rubber')) {
    notes.push('Ruhige, reflexfreie Matte-Optik mit klarer Haptik und satten Flächen.');
  }
  if (classes.has('sm-surf-specular')) {
    notes.push('Auffälliger Diagonal-Lichtglanz bzw. Spiegel-Highlight über Karten und Buttons.');
  }

  // Interaktive Maus-, Klick-, Hover- & Scroll-Effekte
  if (block.interactiveEffectId) {
    const interactiveMap: Record<InteractiveEffectId, string> = {
      'cursor-particles': `Kleine leuchtende Partikel folgen sanft der Mausbewegung (${focusNote}).`,
      'cursor-sparkles': `Funkelnde Vier-Zack-Sterne erscheinen beim Bewegen der Maus (${focusNote}).`,
      'click-confetti': `Bei jedem Klick sprüht ein kurzes Konfetti-Feuerwerk aus kleinen bunten Rechtecken (${focusNote}).`,
      'click-ripple': `Konzentrische Wasser-Wellenringe dehnen sich vom Klickpunkt aus (${focusNote}).`,
      'cursor-spotlight': `Ein weicher Lichtkegel folgt dem Mauszeiger über der Seite (${focusNote}).`,
      'cursor-flashlight': 'Eine dezente Abdunkelung wird rund um die Maus wie mit einer Taschenlampe aufgehellt.',
      'cursor-bubbles': 'Durchscheinende Seifenblasen steigen beim Bewegen der Maus leicht wackelnd nach oben.',
      'cursor-hearts': `Kleine schwebende Herzen begleiten die Mausspur (${focusNote}).`,
      'cursor-snow': 'Feine Schneeflocken rieseln herab und werden von der Maus sanft weggedrückt.',
      'cursor-fireflies': 'Warm leuchtende Glühwürmchen schweben locker in Richtung der Mausposition.',
      'cursor-comet': `Ein geschmeidiger, leuchtender Kometen-Schweif zieht hinter dem Cursor her (${focusNote}).`,
      'cursor-aurora-orb': `Eine weich verschwommene Farb-Aura folgt dem Cursor im Hintergrund (${focusNote}).`,
      'cursor-electric': `Kleine elektrische Blitz-Linien funkeln rund um den Cursor und verstärkt bei Klicks (${focusNote}).`,
      'cursor-matrix': `Kleine quadratische Pixel-Partikel rieseln bei Mausbewegung nach unten (${focusNote}).`,
      'cursor-petals': `Zarte, sich drehende Blütenblätter trudeln sanft aus der Mausspur (${focusNote}).`,
      'cursor-orbit': `Mehrere feine Lichtpunkte umkreisen ruhig die aktuelle Cursor-Position (${focusNote}).`,
      'card-3d-tilt': 'Karten kippen beim Überfahren mit der Maus dezent in 3D-Perspektive samt leichtem Glanzpunkt.',
      'card-magnetic': `Karten und Buttons ziehen beim Überfahren leicht zum Cursor hin und leuchten am Rand (${focusNote}).`,
      'scroll-progress': `Eine feine Fortschrittsleiste am oberen Rand wächst beim Scrollen flüssig mit (${focusNote}).`,
      'click-shockwave': `Beim Klick breitet sich eine kräftige Schockwelle mit kurzem Farb-Split-Impuls aus (${focusNote}).`,
    };
    notes.push(interactiveMap[block.interactiveEffectId]);
  }

  return notes;
}

function describeCssVarsReadable(cssVars?: Record<string, string>): string[] {
  if (!cssVars) return [];
  const hints: string[] = [];
  if (cssVars['--sm-font-display']) {
    hints.push(`Überschriften-Schrift: ${cssVars['--sm-font-display'].replace(/"/g, '')}`);
  }
  if (cssVars['--sm-font-body']) {
    hints.push(`Fließtext-Schrift: ${cssVars['--sm-font-body'].replace(/"/g, '')}`);
  }
  if (cssVars['--sm-radius']) {
    hints.push(`Karten-Eckenradius: ${cssVars['--sm-radius']}`);
  }
  if (cssVars['--sm-btn-radius']) {
    hints.push(`Button-Eckenradius: ${cssVars['--sm-btn-radius']}`);
  }
  if (cssVars['--sm-border-width']) {
    const styleLabel = cssVars['--sm-border-style']
      ? BORDER_STYLE_LABELS[cssVars['--sm-border-style']] ?? cssVars['--sm-border-style']
      : '';
    hints.push(`Rahmen: ${cssVars['--sm-border-width']}${styleLabel ? ` ${styleLabel}` : ''}`);
  } else if (cssVars['--sm-border-style']) {
    const styleLabel = BORDER_STYLE_LABELS[cssVars['--sm-border-style']] ?? cssVars['--sm-border-style'];
    hints.push(`Rahmenart: ${styleLabel}`);
  }
  return hints;
}

function describeBlockColorInteraction(
  block: StyleBlock,
  colorFocus: ColorFocusState,
  focusPalette: ReturnType<typeof computeEffectPalette>,
): string | null {
  if (!colorFocus.enabled) return null;
  const strength = Math.max(0, Math.min(100, colorFocus.strength));
  const cls = block.effectClasses ?? [];
  const alreadyExplainedSpectrum = cls.some((c) =>
    [
      'sm-fx-rgb-flow',
      'sm-fx-neon-glow',
      'sm-fx-aurora',
      'sm-fx-biolum',
      'sm-fx-duotone-glow',
      'sm-fx-laser-grid',
      'sm-fx-spotlight',
      'sm-surf-liquid-glass',
      'sm-surf-hologram',
      'sm-surf-ice-crystal',
      'sm-surf-soap-bubble',
      'sm-surf-velvet',
    ].includes(c),
  );
  if (alreadyExplainedSpectrum) return null;

  if (block.layer === 'pattern') {
    return `Das Muster dezent im Ton ${colorFocus.name} (${focusPalette.accent}, Stärke ${strength} %) einfärben.`;
  }
  if (block.layer === 'border') {
    return `Rahmen und Akzentlinien auf ${colorFocus.name} (${focusPalette.accent}) abstimmen.`;
  }
  if (block.layer === 'light') {
    return `Licht- und Akzentfarbe an ${colorFocus.name} (${focusPalette.c1} bis ${focusPalette.c4}) ausrichten.`;
  }
  if (block.layer === 'theme' || block.layer === 'era') {
    return `Diesen Stil so interpretieren, dass ${colorFocus.name} (${colorFocus.hex}) die Leit- und Akzentfarbe bildet.`;
  }
  return null;
}

export interface AiDesignPromptInput {
  activeIds: string[];
  colorFocus: ColorFocusState;
  appearance: AppearanceMode;
  mode: ExperienceMode;
  templateId?: DemoTemplateId;
  includePreviewImage?: boolean;
  includeBriefImage?: boolean;
  referenceImages?: Pick<ReferenceImage, 'name'>[];
  lookup?: Record<string, StyleBlock>;
  aiCreations?: AiCreationsState;
  useCustomLayout?: boolean;
  useFreeCanvas?: boolean;
  topicOverride?: string;
  includeFreeCanvasCode?: boolean;
}

const WINDOW_CHROME_LABELS: Record<AiCustomTheme['windowChrome'], string> = {
  default: 'Modernes Standard-Fenster',
  minecraft: 'Block- / Minecraft-Stil mit abgesetzten Pixelflächen und dicker Kante',
  'retro-os': 'Klassisches Retro-Betriebssystem-Fenster mit Titelleiste',
  terminal: 'Terminal- / Kommandozeilen-Rahmen',
  blueprint: 'Technischer Bauplan-Rahmen',
  comic: 'Comic-Rahmen mit klaren Konturen',
  'glass-hud': 'Halbtransparentes Sci-Fi-Glas-HUD',
  parchment: 'Pergament- / Buchseiten-Look',
  'neon-frame': 'Leuchtender Neon-Rahmen',
};

const BG_PATTERN_LABELS: Record<AiCustomTheme['bgPattern'], string> = {
  none: 'Ohne Zusatzmuster',
  grid: 'Feines Raster',
  'pixel-grass': 'Pixel-Gras-Muster',
  'pixel-stone': 'Pixel-Stein-Muster',
  dots: 'Punktraster',
  stripes: 'Streifenmuster',
  scanlines: 'Scanlines (Monitor-Linien)',
  stars: 'Sternenhimmel',
  'wood-grain': 'Holzmaserung',
  blueprint: 'Technisches Blaupausen-Raster',
  checker: 'Schachbrett-Muster',
};

const FONT_PRESET_LABELS: Record<AiCustomTheme['fontFamily'], string> = {
  sans: 'Moderne Sans-Serif',
  pixel: 'Pixel- / Block-Schrift',
  mono: 'Monospace / Code-Schrift',
  serif: 'Klassische Serifenschrift',
  rounded: 'Freundliche abgerundete Schrift',
  display: 'Ausdrucksstarke Display-Schrift',
  comic: 'Verspielte Comic-Schrift',
  handwriting: 'Handschriftlicher Charakter',
};

const BUTTON_STYLE_LABELS: Record<AiCustomTheme['buttonStyle'], string> = {
  default: 'Standard-Button',
  minecraft: 'Eckiger Block-Button mit 3D-Kante',
  'retro-bevel': 'Abgeschrägter Retro-Button',
  pill: 'Runder Pill-Button',
  outline: 'Schlichter Rahmen-Button',
  comic: 'Comic-Button mit kräftigem Schatten',
  neon: 'Leuchtender Neon-Button',
  glass: 'Halbtransparenter Glas-Button',
};

const NAV_STYLE_LABELS: Record<AiCustomTheme['navStyle'], string> = {
  default: 'Standard-Navigationsleiste',
  'minecraft-hotbar': 'Block-Hotbar-Navigation mit Slot-Optik',
  'retro-bar': 'Klassische Retro-Menüleiste',
  minimal: 'Minimalistische Navigation',
  floating: 'Schwebende Navigationsleiste',
  'terminal-bar': 'Terminal-Statusleiste',
};

const EXTRA_EFFECT_LABELS: Record<AiCustomTheme['extraEffect'], string> = {
  none: 'Keiner',
  scanlines: 'Feine CRT-Scanlines',
  vignette: 'Sanfte Rand-Vignette',
  'floating-pixels': 'Schwebende Pixel-Partikel',
  'crt-glow': 'Röhrenmonitor-Leuchten',
  sparkle: 'Dezentes Funkeln',
  'paper-grain': 'Feine Papier-Körnung',
};

const IMAGE_PLACEMENT_LABELS: Record<AiWebImage['placement'], string> = {
  background: 'Hintergrund',
  hero: 'Startbereich (Hero)',
  banner: 'Banner',
  card: 'Karte / Inhalt',
  floating: 'Frei platziertes Akzent-Bild',
};

const IMAGE_FRAME_LABELS: Record<AiWebImage['frame'], string> = {
  none: 'ohne Rahmen',
  thin: 'dünner Rahmen',
  thick: 'kräftiger Rahmen',
  pixel: 'eckiger Pixel-Rahmen',
  neon: 'leuchtender Neon-Rahmen',
  glass: 'Glas-Rahmen',
  double: 'Doppelrahmen',
  polaroid: 'Polaroid-Rahmen',
  dashed: 'gestrichelter Rahmen',
  wooden: 'Holz-Rahmen',
};

function describeAiLayoutSection(section: AiLayoutSection): string {
  switch (section.type) {
    case 'hero':
      return `Startbereich (Hero) „${section.title}“ – ${section.subtitle} (Button: „${section.primaryBtn}“${section.secondaryBtn ? `, zweiter Button: „${section.secondaryBtn}“` : ''}${section.badge ? `, Hinweis: „${section.badge}“` : ''}).`;
    case 'cards':
      return `Karten-Raster${section.heading ? ` „${section.heading}“` : ''} (${section.columns} Spalten, ${section.items.length} Karten: ${section.items.map((i) => i.title).join(', ')}).`;
    case 'inventory':
      return `Inventar- / Slot-Raster${section.heading ? ` „${section.heading}“` : ''} (${section.slots.length} Slots: ${section.slots.map((s) => s.label).join(', ')}).`;
    case 'gallery':
      return `Bildergalerie${section.heading ? ` „${section.heading}“` : ''} (${section.columns} Spalten, ${section.items.length} Bilder: ${section.items.map((i) => i.caption).join(', ')}).`;
    case 'banner':
      return `Highlight-Banner „${section.title}“ – ${section.text}.`;
    case 'stats':
      return `Kennzahlen-Leiste (${section.items.map((i) => `${i.value} ${i.label}`).join(' · ')}).`;
    case 'steps':
      return `Schritt-für-Schritt-Bereich${section.heading ? ` „${section.heading}“` : ''} (${section.items.map((i) => `${i.step} ${i.title}`).join(', ')}).`;
    case 'text-window':
      return `Textfenster „${section.title}“ – ${section.body}${section.bullets && section.bullets.length > 0 ? ` (Punkte: ${section.bullets.join('; ')})` : ''}.`;
    case 'ticker':
      return `Laufband mit Hinweisen (${section.items.join(' · ')}).`;
    case 'form':
      return `Formular „${section.title}“ – ${section.subtitle} (Button: „${section.submitLabel}“).`;
  }
}

function describeAiThemeSpecs(theme: AiCustomTheme): string[] {
  const details: string[] = [
    `Farben: Hintergrund ${theme.bg}, Flächen ${theme.surface} (Rahmen ${theme.surfaceBorder}, ${theme.surfaceBorderWidth}px ${theme.surfaceBorderStyle}), Schrift ${theme.text}, Sekundärtext ${theme.muted}, Akzente ${theme.accent} & ${theme.accent2}.`,
    `Fenster & Stil: ${WINDOW_CHROME_LABELS[theme.windowChrome]} · Hintergrundmuster: ${BG_PATTERN_LABELS[theme.bgPattern]} · Schriftart: ${FONT_PRESET_LABELS[theme.fontFamily]}.`,
    `Buttons & Navigation: ${BUTTON_STYLE_LABELS[theme.buttonStyle]} (Radius ${theme.buttonRadius}px) · ${NAV_STYLE_LABELS[theme.navStyle]} · Karten-Radius ${theme.cardRadius}px · Schatten: ${theme.cardShadow}.`,
  ];
  if (theme.pixelated) {
    details.push('Pixel-Darstellung: Aktiv (scharfe Kanten ohne weiche Glättung).');
  }
  if (theme.extraEffect !== 'none') {
    details.push(`Zusätzlicher Effekt: ${EXTRA_EFFECT_LABELS[theme.extraEffect]}.`);
  }
  return details;
}

function describeAiCustomBlockEffect(block: AiCustomBlock): string[] {
  const parts: string[] = [];
  if (!block.cssEffect) return parts;
  const e = block.cssEffect;
  if (e.windowChrome) parts.push(`Fenster: ${WINDOW_CHROME_LABELS[e.windowChrome]}`);
  if (e.bgPattern) parts.push(`Muster: ${BG_PATTERN_LABELS[e.bgPattern]}`);
  if (e.fontFamily) parts.push(`Schrift: ${FONT_PRESET_LABELS[e.fontFamily]}`);
  if (e.buttonStyle) parts.push(`Buttons: ${BUTTON_STYLE_LABELS[e.buttonStyle]}`);
  if (e.extraEffect && e.extraEffect !== 'none') parts.push(`Effekt: ${EXTRA_EFFECT_LABELS[e.extraEffect]}`);
  if (e.pixelated) parts.push('scharfe Pixel-Kanten');
  if (e.accent) parts.push(`Akzent ${e.accent}`);
  if (e.surfaceBorder) parts.push(`Rahmen ${e.surfaceBorder}`);
  return parts;
}

function describeAiWebImageSpecs(img: AiWebImage): string[] {
  const specs: string[] = [
    `Platzierung: ${IMAGE_PLACEMENT_LABELS[img.placement]}`,
    `Rahmen: ${IMAGE_FRAME_LABELS[img.frame]} (${img.borderColor}, Eckenradius ${img.borderRadius}px)`,
    `Deckkraft: ${Math.round(img.opacity * 100)} %`,
    `Breite: ${img.widthPercent} %`,
  ];
  if (img.pixelated) specs.push('Pixel-Optik aktiv');
  if (img.blur > 0) specs.push(`Weichzeichner ${img.blur}px`);
  if (img.grayscale > 0) specs.push(`Graustufen ${img.grayscale} %`);
  if (img.rotation !== 0) specs.push(`Drehung ${img.rotation}°`);
  if (img.shadow !== 'none') specs.push(`Schatten: ${img.shadow}`);
  if (img.overlayTint) specs.push(`Farb-Tönung: ${img.overlayTint}`);
  return specs;
}

function resolveAiCreationsForPrompt(input: AiDesignPromptInput): {
  topic: string;
  activeTheme: AiCustomTheme | null;
  activeLayout: AiCustomLayout | null;
  activeCanvas: AiFreeCanvas | null;
  enabledCustomBlocks: AiCustomBlock[];
  webImages: AiWebImage[];
} {
  const creations = input.aiCreations;
  const activeTheme = creations?.themeEnabled && creations.customTheme ? creations.customTheme : null;
  const activeCanvas =
    input.useFreeCanvas && creations && creations.freeCanvases.length > 0
      ? creations.freeCanvases.find((c) => c.id === creations.activeCanvasId) ?? creations.freeCanvases[0]
      : null;
  const activeLayout =
    !activeCanvas && input.useCustomLayout && creations && creations.customLayouts.length > 0
      ? creations.customLayouts.find((l) => l.id === creations.activeLayoutId) ?? creations.customLayouts[0]
      : null;
  const enabledCustomBlocks = creations ? creations.customBlocks.filter((b) => b.enabled) : [];
  const webImages = creations ? creations.webImages : [];

  const topic =
    input.topicOverride?.trim() ||
    creations?.topic?.trim() ||
    activeCanvas?.title ||
    activeLayout?.tabLabel ||
    activeTheme?.name ||
    '';

  return { topic, activeTheme, activeLayout, activeCanvas, enabledCustomBlocks, webImages };
}

/**
 * Erzeugt einen vollständig selbsterklärenden, kopierbaren KI-Design-Prompt auf Deutsch.
 * Setzt keinerlei Vorwissen über StyleMixer/StilMixer oder interne Kategorienamen voraus,
 * übersetzt jeden aktiven Baustein (inkl. Sticker-Motiven, Effekten und CSS-Hinweisen)
 * in konkrete visuelle Anweisungen, lenkt RGB-/Glow-Effekte sauber auf die Grundfarbe
 * und schützt bestehende Bilder und Stil-Vorgaben verbindlich.
 */
export function buildAiDesignPrompt(input: AiDesignPromptInput): string {
  const lookup = input.lookup ?? STYLE_BLOCKS_BY_ID;
  const blocks = input.activeIds
    .map((id) => lookup[id])
    .filter((b): b is StyleBlock => Boolean(b));

  const templateLabel = input.templateId
    ? DEMO_TEMPLATES[input.templateId]?.label ?? input.templateId
    : undefined;
  const focusPalette = computeEffectPalette(input.colorFocus);
  const isDark = input.appearance === 'dark';
  const aiResolved = resolveAiCreationsForPrompt(input);
  const hasAiExtensions = Boolean(
    aiResolved.activeTheme ||
      aiResolved.activeLayout ||
      aiResolved.activeCanvas ||
      aiResolved.enabledCustomBlocks.length > 0 ||
      aiResolved.webImages.length > 0,
  );

  const effectiveDetailMode = resolveEffectivePromptMode(
    input.mode,
    input.activeIds,
    hasAiExtensions,
  );

  const lines: string[] = [
    'Bitte gestalte bzw. aktualisiere meine Webseite nach der folgenden, vollständig beschriebenen Design-Vorgabe.',
    'Du brauchst kein Vorwissen über das Werkzeug, mit dem diese Auswahl zusammengestellt wurde – alle gewünschten Stile, Effekte und Farbregeln stehen direkt hier im Text' +
      (input.includePreviewImage ? ' und im beigefügten Beispielbild („design-beispiel-vorschau.png“).' : '.'),
    '',
    '1. Rahmenbedingungen & Darstellung',
    ...(aiResolved.topic
      ? [`- Thema / Projekt-Ausrichtung: ${aiResolved.topic} (alle Texte, Symbole, Stilelemente und die Gesamtatmosphäre konsequent darauf abstimmen).`]
      : []),
    effectiveDetailMode === 'simple'
      ? '- Detailgrad: Einfach (klare, reduzierte Umsetzung mit Fokus auf die unten genannten Kern-Merkmale – ruhig, aufgeräumt und nicht überladen).'
      : effectiveDetailMode === 'medium'
        ? '- Detailgrad: Mittel (ausgewogene, vielseitige Umsetzung mit den ausgewählten Kern-Stilen, Effekten und Details – charakterstark, aber gut strukturiert).'
        : '- Detailgrad: Erweitert (vollständige, detailreiche Umsetzung aller unten aufgeführten Stile, Effekte, Sticker und Feinabstimmungen).',
    `- Helligkeit / Modus: ${
      isDark
        ? 'Dunkel (Dark Mode) – dunkle Grundflächen mit heller, sehr gut lesbarer Schrift und sauberem Kontrast auf allen Karten, Buttons und Eingabefeldern.'
        : 'Hell (Light Mode) – helle, freundliche Grundflächen mit dunkler, sehr gut lesbarer Schrift und sauberem Kontrast auf allen Karten, Buttons und Eingabefeldern.'
    }`,
  ];

  if (aiResolved.activeCanvas) {
    lines.push(
      `- Aktive Seitenstruktur: Komplett frei gestalteter Entwurf „${aiResolved.activeCanvas.tabLabel}“ (siehe Abschnitt 4 für Details).`,
    );
  } else if (aiResolved.activeLayout) {
    lines.push(
      `- Aktive Seitenstruktur: Eigener Seitenaufbau „${aiResolved.activeLayout.tabLabel}“ (siehe Abschnitt 4 für alle Bereiche).`,
    );
  } else if (templateLabel) {
    lines.push(`- Orientierung für Seitenaufbau / Charakter: ${templateLabel} (nur als Stimmungs-Orientierung – meine eigenen Seiteninhalte bleiben erhalten).`);
  }

  lines.push('');
  lines.push('2. Grundfarbe & Steuerung von mehrfarbigen Effekten');
  if (input.colorFocus.enabled) {
    const strength = Math.max(0, Math.min(100, input.colorFocus.strength));
    lines.push(`- Aktive Grundfarbe: ${input.colorFocus.name} (${input.colorFocus.hex})`);
    lines.push(`- Fokus-Stärke: ${strength} % (bestimmt, wie deutlich ${input.colorFocus.name} Akzente, Buttons, Ränder, Hintergründe und Leuchteffekte prägt).`);
    if (focusPalette.isNeutral) {
      lines.push(
        `- Wirkung auf mehrfarbige Effekte: Effekte wie RGB-Flow, Neon-Glow, Aurora oder Hologramm werden bei dieser neutralen Grundfarbe entsättigt und in edlen Silber-, Grau- und Graphit-Nuancen (${focusPalette.c1}, ${focusPalette.c2}, ${focusPalette.c3}, ${focusPalette.c4}) gehalten statt bunt.`,
      );
    } else {
      lines.push(
        `- WICHTIG für mehrfarbige Effekte: Zeige RGB-Flow, Neon-Glow, Aurora, Hologramm und ähnliche Verläufe NICHT als wilden Voll-Regenbogen, sondern lenke sie spürbar in Richtung ${input.colorFocus.name}. Nutze dafür das abgestimmte Farbspektrum: ${focusPalette.c1}, ${focusPalette.c2}, ${focusPalette.c3}, ${focusPalette.c4}.`,
      );
    }
  } else {
    lines.push('- Aktive Grundfarbe: Keine (aus) – die Farben dürfen sich frei entfalten.');
    lines.push('- Wirkung auf mehrfarbige Effekte: RGB-Flow, Neon-Glow, Aurora, Hologramm und ähnliche Effekte dürfen ihr volles, lebendiges Farbspektrum (Regenbogen-Wirkung) zeigen, solange Texte klar lesbar bleiben.');
  }

  lines.push('');
  lines.push(`3. Gewünschte Design-Bausteine im Detail (${blocks.length} aktiv)`);
  if (blocks.length === 0) {
    lines.push(
      `- Aktuell sind keine speziellen Effekt-Bausteine aktiviert. Setze ein klares, modernes Grunddesign im gewählten ${
        isDark ? 'Dunkelmodus' : 'Hellmodus'
      } mit guter Lesbarkeit und ausgewogenen Abständen um.`,
    );
  } else {
    const appendBlockLines = (block: StyleBlock) => {
      const roleLabel = block.layer ? LAYER_ROLE_LABELS[block.layer] : 'Visuelles Gestaltungselement';
      lines.push(`  • ${block.name}`);
      lines.push(`    – Beschreibung: ${block.description}`);
      lines.push(`    – Bereich / Wirkung: ${roleLabel}.`);

      if (block.stickerSetId && STICKER_SETS[block.stickerSetId]) {
        const stickerSet = STICKER_SETS[block.stickerSetId];
        const motifs = stickerSet.items
          .map((item) => STICKER_KIND_LABELS[item.kind] ?? item.kind)
          .join(', ');
        lines.push(
          `    – Sticker-Motive & Platzierung: Frei verstreute, leicht gedrehte Die-Cut-Sticker (${motifs}) mit weißem Außenrand und weichem Schatten. Locker in Randbereichen und hinter bzw. seitlich an Karten platzieren, sodass Überschriften und Fließtext niemals verdeckt werden.`,
        );
      }

      const effectDetails = describeEffectDetails(block, input.colorFocus, focusPalette, input.appearance);
      for (const note of effectDetails) {
        lines.push(`    – Umsetzungshinweis: ${note}`);
      }

      const colorNote = describeBlockColorInteraction(block, input.colorFocus, focusPalette);
      if (colorNote) {
        lines.push(`    – Zusammenspiel mit Grundfarbe: ${colorNote}`);
      }

      const cssHints = describeCssVarsReadable(block.cssVars);
      if (cssHints.length > 0) {
        lines.push(`    – Konkrete Richtwerte: ${cssHints.join(' · ')}`);
      }
    };

    for (const cat of STYLE_CATEGORIES) {
      const catBlocks = blocks.filter((b) => b.categoryId === cat.id);
      if (catBlocks.length === 0) continue;
      lines.push(`▸ ${cat.label} (${cat.description})`);
      for (const sub of cat.subgroups) {
        const subBlocks = catBlocks.filter((b) => b.subgroupId === sub.id);
        if (subBlocks.length === 0) continue;
        lines.push(`  Gruppe „${sub.label}“:`);
        for (const block of subBlocks) {
          appendBlockLines(block);
        }
      }
      const knownSubs = new Set(cat.subgroups.map((s) => s.id));
      const extraBlocks = catBlocks.filter((b) => !knownSubs.has(b.subgroupId));
      for (const block of extraBlocks) {
        appendBlockLines(block);
      }
    }
  }

  if (hasAiExtensions) {
    lines.push('');
    lines.push('4. Zusätzliche eigene Gestaltung, Aufbau & Sonder-Bausteine');

    if (aiResolved.activeTheme) {
      lines.push(`▸ Eigener Gesamt-Look: „${aiResolved.activeTheme.name}“`);
      lines.push(`  – Erklärung: ${aiResolved.activeTheme.summary}`);
      for (const spec of describeAiThemeSpecs(aiResolved.activeTheme)) {
        lines.push(`  – ${spec}`);
      }
    }

    if (aiResolved.activeLayout) {
      const layout = aiResolved.activeLayout;
      lines.push(`▸ Eigener Seitenaufbau: „${layout.tabLabel}“ (Marke/Titel: „${layout.brand}“)`);
      if (layout.summary) {
        lines.push(`  – Erklärung: ${layout.summary}`);
      }
      lines.push(`  – Navigation: ${layout.navLinks.join(' | ')} · Haupt-Button: „${layout.navCta}“`);
      layout.sections.forEach((section, idx) => {
        lines.push(`  ${idx + 1}. ${describeAiLayoutSection(section)}`);
      });
    }

    if (aiResolved.activeCanvas) {
      const canvas = aiResolved.activeCanvas;
      lines.push(`▸ Frei gestalteter Seitenentwurf: „${canvas.title}“ (Tab: „${canvas.tabLabel}“)`);
      lines.push(`  – Erklärung: ${canvas.summary}`);
      if (canvas.features.length > 0) {
        lines.push(`  – Merkmale: ${canvas.features.join(', ')}`);
      }
      if (canvas.googleFonts && canvas.googleFonts.length > 0) {
        lines.push(`  – Schriften: ${canvas.googleFonts.join(', ')}`);
      }
      if (input.includeFreeCanvasCode) {
        lines.push('  – HTML-Struktur:');
        lines.push('```html');
        lines.push(canvas.html);
        lines.push('```');
        if (canvas.css) {
          lines.push('  – CSS-Gestaltung:');
          lines.push('```css');
          lines.push(canvas.css);
          lines.push('```');
        }
        if (canvas.js) {
          lines.push('  – Interaktives JavaScript:');
          lines.push('```js');
          lines.push(canvas.js);
          lines.push('```');
        }
      }
    }

    if (aiResolved.enabledCustomBlocks.length > 0) {
      lines.push(`▸ Eigene Zusatz-Bausteine (${aiResolved.enabledCustomBlocks.length} aktiv):`);
      for (const block of aiResolved.enabledCustomBlocks) {
        lines.push(`  • ${block.name} (${block.category})`);
        lines.push(`    – Erklärung: ${block.description}`);
        if (block.replaces) {
          lines.push(`    – Ersetzt / ergänzt: ${block.replaces}`);
        }
        const effectSpecs = describeAiCustomBlockEffect(block);
        if (effectSpecs.length > 0) {
          lines.push(`    – Visuelle Umsetzung: ${effectSpecs.join(' · ')}`);
        }
      }
    }

    if (aiResolved.webImages.length > 0) {
      lines.push(`▸ Eingefügte Bilder & Stil-Einstellungen (${aiResolved.webImages.length}):`);
      for (const img of aiResolved.webImages) {
        lines.push(`  • ${img.alt || img.query} (Suchmotiv: „${img.query}“)`);
        lines.push(`    – Gestaltung: ${describeAiWebImageSpecs(img).join(' · ')}`);
        lines.push(`    – Bild-Quelle: ${img.url}`);
      }
    }
  }

  const refImages = input.referenceImages ?? [];
  const attachedFiles: string[] = [];
  if (input.includePreviewImage) {
    attachedFiles.push(
      'design-beispiel-vorschau.png – Visuelle Hauptreferenz (zeigt das gewünschte Zusammenspiel von Farben, Glas-/Licht-Effekten, Stickern, Rahmen und Kontrast).',
    );
  }
  if (input.includeBriefImage) {
    attachedFiles.push(
      'design-steckbrief.png – Kompakte Übersichtskarte mit Grundfarbe, Farbspektrum und allen aktiven Design-Elementen.',
    );
  }
  for (const img of refImages) {
    attachedFiles.push(
      `${img.name} – Bereits vorhandenes eigenes Referenzbild / Asset (erhalten und in Stil/Farbgebung berücksichtigen).`,
    );
  }

  const imagesSectionNo = hasAiExtensions ? 5 : 4;
  const protectionSectionNo = hasAiExtensions ? 6 : 5;

  lines.push('');
  lines.push(`${imagesSectionNo}. Beigefügte Beispielbilder & visuelle Referenzen`);
  if (attachedFiles.length > 0) {
    lines.push('Diese Bilder sind als visuelle Referenz beigefügt (bitte aktiv mit auswerten):');
    for (const entry of attachedFiles) {
      lines.push(`- ${entry}`);
    }
    lines.push(
      'Orientiere dich bei Farbwirkung, Transparenz/Glas, Glow-Stärke, Kontrast und Platzierung von Stickern/Mustern eng an den beigefügten Bildern.',
    );
  } else {
    lines.push(
      '- Aktuell ist kein separates Beispielbild beigefügt. Setze den Stil präzise anhand der obigen Beschreibungen und Farbwerte um.',
    );
  }

  lines.push('');
  lines.push(`${protectionSectionNo}. Verbindlicher Schutz bestehender Inhalte & Bilder (Strikt einhalten!)`);
  lines.push(
    '- Behalte ALLE bereits vorhandenen Bilder, Fotos, Logos, Referenz-Assets und bisherigen Stil-Vorgaben der Ziel-Webseite unbedingt bei.',
  );
  lines.push(
    '- Lösche, überschreibe oder ersetze KEINE bestehenden Bilder durch Platzhalter, Emojis oder generische Grafiken.',
  );
  lines.push(
    '- Sorge überall für saubere Lesbarkeit und starken Kontrast (besonders bei Glas-, Glow-, RGB- und Sticker-Kombinationen), ohne bestehende Inhalte zu verdecken oder zu verlieren.',
  );
  lines.push(
    '- Übertrage nur das gewünschte Design, die Farben und die beschriebenen Effekte auf die bestehende Struktur der Ziel-Webseite.',
  );

  return lines.join('\n');
}
