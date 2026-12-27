/**
 * Zentrale TypeScript-Typen für den StilMixer.
 * Alle Design-Bausteine, Kategorien, Sticker-Sets und Favoriten sind strikt typisiert,
 * sodass sich der Katalog später leicht auf 300–500+ Einträge erweitern lässt.
 */

export type StyleCategoryId =
  | 'backgrounds'
  | 'effects'
  | 'styles'
  | 'colors'
  | 'shapes'
  | 'typography';

export type MoodTag =
  | 'ruhig'
  | 'verspielt'
  | 'futuristisch'
  | 'sportlich'
  | 'edel'
  | 'retro'
  | 'kreativ'
  | 'natur';

export type DemoTemplateId = 'profile' | 'club' | 'portfolio' | 'shop';

export type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export type ExperienceMode = 'simple' | 'medium' | 'advanced';

export type AppearanceMode = 'light' | 'dark';

export interface StyleSubgroup {
  id: string;
  label: string;
  description?: string;
}

export interface StyleCategory {
  id: StyleCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  subgroups: StyleSubgroup[];
}

export type InteractiveEffectId =
  | 'cursor-particles'
  | 'cursor-sparkles'
  | 'click-confetti'
  | 'click-ripple'
  | 'cursor-spotlight'
  | 'cursor-flashlight'
  | 'cursor-bubbles'
  | 'cursor-hearts'
  | 'cursor-snow'
  | 'cursor-fireflies'
  | 'cursor-comet'
  | 'cursor-aurora-orb'
  | 'cursor-electric'
  | 'cursor-matrix'
  | 'cursor-petals'
  | 'cursor-orbit'
  | 'card-3d-tilt'
  | 'card-magnetic'
  | 'scroll-progress'
  | 'click-shockwave';

export interface StyleBlock {
  /** Eindeutige ID, z. B. "sticker-trampoline" oder "fx-liquid-glass" */
  id: string;
  /** Kurzer, verständlicher Name auf Deutsch */
  name: string;
  /** Hauptkategorie */
  categoryId: StyleCategoryId;
  /** ID der Untergruppe innerhalb der Hauptkategorie */
  subgroupId: string;
  /** Kurze Beschreibung für die Karte & den Rezept-Export */
  description: string;
  /** Suchbegriffe (Synonyme, Stichwörter für die Live-Suche) */
  tags: string[];
  /** Stimmungen für die Quick-Filter */
  moods: MoodTag[];
  /** Optionales Sticker-Set für den Hintergrund */
  stickerSetId?: string;
  /** Optionaler interaktiver Maus-/Klick-/Scroll-Effekt */
  interactiveEffectId?: InteractiveEffectId;
  /** Optionale CSS-Klassen, die auf den Vorschau-Container (.sm-preview) gelegt werden */
  effectClasses?: string[];
  /** Optionale CSS-Variablen, die auf die Vorschau wirken */
  cssVars?: Record<string, string>;
  /** Kurzer Vorschau-CSS-String für die kleine Farbkachel in der Auswahl-UI */
  swatchStyle?: {
    background: string;
    border?: string;
    color?: string;
    label?: string;
    fontFamily?: string;
  };
  /** Optionaler Hinweis für die Gewichtung beim zufälligen Kombinieren */
  layer?:
    | 'pattern'
    | 'sticker'
    | 'light'
    | 'interactive'
    | 'surface'
    | 'era'
    | 'theme'
    | 'radius'
    | 'border'
    | 'shadow'
    | 'tilt'
    | 'font'
    | 'case'
    | 'spacing'
    | 'density'
    | 'layout'
    | 'motion'
    | 'weight';
  /** Markiert besonders ausdrucksstarke Bausteine für „Überrasch mich!" */
  featured?: boolean;
}

export interface BaseColorPreset {
  id: string;
  name: string;
  hex: string;
  /** Optionale Info für Schwarz/Weiß-Modus */
  isNeutral?: boolean;
}

export interface ColorFocusState {
  enabled: boolean;
  hex: string;
  /** Name des gewählten Farb-Presets oder "Eigene Farbe" */
  name: string;
  /** 0 bis 100 – steuert, wie stark die Grundfarbe Akzente & Regenbogen-Effekte einfärbt */
  strength: number;
}

export interface SavedMix {
  id: string;
  name: string;
  activeIds: string[];
  colorFocus: ColorFocusState;
  templateId: DemoTemplateId;
  appearance?: AppearanceMode;
  createdAt: number;
}

export interface ReferenceImage {
  id: string;
  name: string;
  dataUrl: string;
  width?: number;
  height?: number;
  createdAt: number;
}

export interface StickerIconSpec {
  /** SVG-Pfad-Elemente im 64×64 Koordinatensystem */
  kind:
    | 'trampoline-jump'
    | 'trampoline-bed'
    | 'gym-ribbon'
    | 'gym-rings'
    | 'football'
    | 'basketball'
    | 'swim-goggles'
    | 'swim-wave'
    | 'track-shoe'
    | 'stopwatch'
    | 'skateboard'
    | 'bicycle'
    | 'climbing-hold'
    | 'carabiner'
    | 'martial-belt'
    | 'chess-knight'
    | 'chess-king'
    | 'gamepad'
    | 'pixel-heart'
    | 'headphones'
    | 'music-note'
    | 'paintbrush'
    | 'palette'
    | 'book'
    | 'bookmark'
    | 'camera'
    | 'aperture'
    | 'chef-hat'
    | 'whisk'
    | 'compass'
    | 'paper-plane'
    | 'flask'
    | 'atom'
    | 'rocket'
    | 'planet'
    | 'cat'
    | 'paw'
    | 'dog-bone'
    | 'dog-face'
    | 'butterfly'
    | 'dino'
    | 'footprint'
    | 'monstera'
    | 'flower'
    | 'code-brackets'
    | 'microchip'
    | 'star-burst'
    | 'spring-coil';
  color: string;
  accent: string;
  label?: string;
}

export interface StickerSet {
  id: string;
  name: string;
  items: StickerIconSpec[];
}

export interface DemoTemplate {
  id: DemoTemplateId;
  label: string;
  brand: string;
  navLinks: string[];
  navCta: string;
  badge: string;
  headline: string;
  subline: string;
  primaryBtn: string;
  secondaryBtn: string;
  infoTitle: string;
  infoBody: string;
  cards: {
    kicker: string;
    title: string;
    text: string;
    meta: string;
  }[];
  stats: {
    value: string;
    label: string;
  }[];
  formTitle: string;
  formSubtitle: string;
  formFieldLabel: string;
  formPlaceholder: string;
  formEmailLabel: string;
  formSubmit: string;
  formSuccess: string;
  footerNote: string;
  footerLinks: string[];
}

export interface MissingBlockProposal {
  /** Kurzer, prägnanter Name auf Deutsch */
  name: string;
  /** Hauptkategorie (z. B. "effects" / "Licht, Glas & Spezialeffekte") */
  category: string;
  /** Untergruppe (z. B. "interactive-fx" / "Interaktiv & Maus-Effekte") */
  subgroup: string;
  /** Konkrete visuelle Wirkung des vorgeschlagenen Bausteins */
  description: string;
  /** Warum dieser Baustein fehlt bzw. wie er den Wunsch verbessert */
  reason: string;
}

export interface BacklogBlockItem extends MissingBlockProposal {
  id: string;
  /** Wie oft ein gleicher oder sehr ähnlicher Baustein gewünscht wurde */
  count: number;
  status: 'open' | 'done';
  lastPrompt?: string;
  firstSeenAt: number;
  lastSeenAt: number;
}

export interface AiMixSuggestion {
  reply: string;
  selectedIds: string[];
  droppedInvalidIds: string[];
  templateId?: DemoTemplateId;
  appearance?: AppearanceMode;
  colorFocus?: {
    enabled: boolean;
    hex: string;
    name: string;
    strength: number;
  };
  missingBlocks: MissingBlockProposal[];
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestion?: AiMixSuggestion;
  isError?: boolean;
  needsApiKey?: boolean;
  createdAt: number;
}

