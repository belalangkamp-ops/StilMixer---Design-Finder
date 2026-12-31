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
  /** Mitgespeicherter KI-Chat-Verlauf, um später direkt weiterzuarbeiten */
  chatMessages?: AssistantMessage[];
  /** Verknüpfte Chat-Session-ID im lokalen KI-Chat-Verlauf */
  chatSessionId?: string;
  /** Aktuelles Thema / Projekt-Ausrichtung */
  topic?: string;
  /** Optionale KI-Kreationen zum gespeicherten Favoriten */
  aiCreations?: AiCreationsState;
  useCustomLayout?: boolean;
  useFreeCanvas?: boolean;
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

export interface AiFreedomSettings {
  /** Erlaubt der KI komplette Freiheit mit freiem HTML, CSS, SVG, Animationen und interaktivem JS in einer sicheren Sandbox */
  allowFullCanvas: boolean;
  /** Erlaubt der KI einen komplett eigenen Look (Farben, Fenster-Design, Schriften) und eigenen Seitenaufbau */
  allowCustomLook: boolean;
  /** Erlaubt der KI echte Bilder aus dem Netz einzufügen (Rahmen, Transparenz, Filter usw.) */
  allowWebImages: boolean;
  /** Erlaubt der KI fehlende Bausteine durch eigene KI-Bausteine zu ersetzen */
  allowCustomBlocks: boolean;
  /** Speichert KI-Aufbauten, KI-Leinwände, KI-Bausteine, KI-Looks und KI-Bilder lokal im Browser */
  persistLocally: boolean;
}

export type AiImagePlacement = 'background' | 'hero' | 'banner' | 'card' | 'floating';
export type AiImageFrame =
  | 'none'
  | 'thin'
  | 'thick'
  | 'pixel'
  | 'neon'
  | 'glass'
  | 'double'
  | 'polaroid'
  | 'dashed'
  | 'wooden';
export type AiImageShadow = 'none' | 'soft' | 'hard-pixel' | 'glow';
export type AiImageFit = 'cover' | 'contain' | 'fill';

export interface AiImageRequest {
  id: string;
  query: string;
  alt: string;
  placement: AiImagePlacement;
  frame?: AiImageFrame;
  borderColor?: string;
  borderRadius?: number;
  opacity?: number;
  blur?: number;
  grayscale?: number;
  saturate?: number;
  contrast?: number;
  brightness?: number;
  objectFit?: AiImageFit;
  pixelated?: boolean;
  shadow?: AiImageShadow;
  overlayTint?: string;
  rotation?: number;
  widthPercent?: number;
}

export interface AiWebImage {
  id: string;
  url: string;
  alt: string;
  query: string;
  credit?: string;
  placement: AiImagePlacement;
  frame: AiImageFrame;
  borderColor: string;
  borderRadius: number;
  opacity: number;
  blur: number;
  grayscale: number;
  saturate: number;
  contrast: number;
  brightness: number;
  objectFit: AiImageFit;
  pixelated: boolean;
  shadow: AiImageShadow;
  overlayTint?: string;
  rotation: number;
  widthPercent: number;
}

export type AiWindowChrome =
  | 'default'
  | 'minecraft'
  | 'retro-os'
  | 'terminal'
  | 'blueprint'
  | 'comic'
  | 'glass-hud'
  | 'parchment'
  | 'neon-frame';

export type AiBgPattern =
  | 'none'
  | 'grid'
  | 'pixel-grass'
  | 'pixel-stone'
  | 'dots'
  | 'stripes'
  | 'scanlines'
  | 'stars'
  | 'wood-grain'
  | 'blueprint'
  | 'checker';

export type AiFontPreset =
  | 'sans'
  | 'pixel'
  | 'mono'
  | 'serif'
  | 'rounded'
  | 'display'
  | 'comic'
  | 'handwriting';

export type AiButtonStyle =
  | 'default'
  | 'minecraft'
  | 'retro-bevel'
  | 'pill'
  | 'outline'
  | 'comic'
  | 'neon'
  | 'glass';

export type AiNavStyle =
  | 'default'
  | 'minecraft-hotbar'
  | 'retro-bar'
  | 'minimal'
  | 'floating'
  | 'terminal-bar';

export type AiExtraEffect =
  | 'none'
  | 'scanlines'
  | 'vignette'
  | 'floating-pixels'
  | 'crt-glow'
  | 'sparkle'
  | 'paper-grain';

export interface AiCustomTheme {
  name: string;
  summary: string;
  bg: string;
  bgPattern: AiBgPattern;
  bgPatternColor: string;
  bgSize: number;
  surface: string;
  surfaceAlt: string;
  surfaceBorder: string;
  surfaceBorderWidth: number;
  surfaceBorderStyle: 'solid' | 'dashed' | 'dotted' | 'double' | 'ridge' | 'groove' | 'outset' | 'inset';
  windowChrome: AiWindowChrome;
  cardShadow: 'none' | 'soft' | 'pixel-hard' | 'minecraft-bevel' | 'neon' | 'comic';
  cardRadius: number;
  buttonRadius: number;
  buttonStyle: AiButtonStyle;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  accentText: string;
  fontFamily: AiFontPreset;
  headingTransform: 'none' | 'uppercase' | 'lowercase';
  pixelated: boolean;
  letterSpacing: number;
  navStyle: AiNavStyle;
  extraEffect: AiExtraEffect;
}

export interface AiCustomBlock {
  id: string;
  name: string;
  description: string;
  category: string;
  replaces?: string;
  enabled: boolean;
  accentColor: string;
  /** Optionale sichere Theme-Anpassung beim Ein-/Ausschalten */
  cssEffect?: Partial<
    Pick<
      AiCustomTheme,
      | 'bgPattern'
      | 'windowChrome'
      | 'extraEffect'
      | 'fontFamily'
      | 'pixelated'
      | 'buttonStyle'
      | 'cardShadow'
      | 'accent'
      | 'surfaceBorder'
    >
  >;
}

export type AiLayoutSection =
  | {
      type: 'hero';
      badge?: string;
      title: string;
      subtitle: string;
      primaryBtn: string;
      secondaryBtn?: string;
      imageId?: string;
    }
  | {
      type: 'cards';
      heading?: string;
      columns: 1 | 2 | 3 | 4;
      items: {
        kicker?: string;
        title: string;
        text: string;
        meta?: string;
        badge?: string;
        icon?: string;
        imageId?: string;
      }[];
    }
  | {
      type: 'inventory';
      heading?: string;
      slots: {
        icon: string;
        label: string;
        value?: string;
        count?: number;
        active?: boolean;
        rarity?: 'common' | 'rare' | 'epic' | 'legendary';
      }[];
    }
  | {
      type: 'gallery';
      heading?: string;
      columns: 2 | 3;
      items: {
        imageId?: string;
        caption: string;
        tag?: string;
      }[];
    }
  | {
      type: 'banner';
      title: string;
      text: string;
      accentLabel?: string;
      icon?: string;
    }
  | {
      type: 'stats';
      items: { value: string; label: string }[];
    }
  | {
      type: 'steps';
      heading?: string;
      items: { step: string; title: string; text: string }[];
    }
  | {
      type: 'text-window';
      title: string;
      body: string;
      bullets?: string[];
      buttonLabel?: string;
    }
  | {
      type: 'ticker';
      items: string[];
    }
  | {
      type: 'form';
      title: string;
      subtitle: string;
      fieldLabel: string;
      placeholder: string;
      emailLabel: string;
      submitLabel: string;
      successText: string;
    };

export interface AiCustomLayout {
  id: string;
  /** Kurze Überschrift für den Tab bei den Aufbauarten, z. B. "Minecraft-Welt" */
  tabLabel: string;
  /** Automatische Erklärung auf Deutsch für den KI-Prompt (Aufbau & Wirkung) */
  summary?: string;
  brand: string;
  badge?: string;
  navLinks: string[];
  navCta: string;
  footerNote: string;
  sections: AiLayoutSection[];
  createdAt: number;
}

export interface AiFreeCanvasVariant {
  /** Komplett angepasstes CSS für diesen Hell-/Dunkel-Modus */
  css: string;
  /** Optional angepasstes HTML (falls Inline-Farben/Klassen umgestellt wurden) */
  html?: string;
  /** Optional angepasstes JS (falls Canvas/Zeichenfarben umgestellt wurden) */
  js?: string;
  createdAt: number;
}

export interface AiFreeCanvas {
  id: string;
  /** Kurze Überschrift für den Tab bei den Aufbauarten, z. B. "Minecraft-Welt" */
  tabLabel: string;
  /** Vollständiger Titel des freien KI-Entwurfs */
  title: string;
  /** Kurze Zusammenfassung der Gestaltung & Funktionen */
  summary: string;
  /** Kompakte Feature-Badges (z. B. ["HTML+CSS", "Interaktiv", "SVG", "Animation"]) */
  features: string[];
  /** Komplett freies HTML-Body-Fragment für die isolierte Sandbox */
  html: string;
  /** Komplett freies CSS (inkl. Keyframes, Variablen, Media Queries) */
  css: string;
  /** Optionales interaktives Vanilla-JavaScript für die isolierte Sandbox */
  js?: string;
  /** Optionale Google Fonts (z. B. ["Silkscreen", "Orbitron"]) */
  googleFonts?: string[];
  /** Ursprünglicher Modus, in dem der Entwurf zuerst erstellt wurde */
  sourceAppearance?: AppearanceMode;
  /** Gespeicherte Varianten für Hell- und Dunkelmodus */
  appearanceVariants?: Partial<Record<AppearanceMode, AiFreeCanvasVariant>>;
  createdAt: number;
}

export interface AiCreationsState {
  /** Aktuelles Thema / Projekt-Motto aus dem KI-Assistenten (z. B. "Minecraft-Server") für den KI-Prompt */
  topic?: string;
  /** Ob der eigene KI-Look (Theme) aktuell auf der Demo-Webseite aktiv ist */
  themeEnabled: boolean;
  customTheme: AiCustomTheme | null;
  customLayouts: AiCustomLayout[];
  activeLayoutId: string | null;
  freeCanvases: AiFreeCanvas[];
  activeCanvasId: string | null;
  customBlocks: AiCustomBlock[];
  webImages: AiWebImage[];
  updatedAt: number;
}

export type AiAppAction =
  | { type: 'set_mode'; mode: ExperienceMode }
  | { type: 'set_device'; deviceMode: DeviceMode }
  | { type: 'set_fullscreen'; enabled: boolean }
  | { type: 'set_template'; templateId: DemoTemplateId }
  | { type: 'select_free_canvas'; canvasId?: string; query?: string }
  | { type: 'select_custom_layout'; layoutId?: string; query?: string }
  | { type: 'toggle_ai_theme'; enabled: boolean }
  | { type: 'set_topic'; topic: string }
  | { type: 'surprise_mix' }
  | { type: 'one_per_category' }
  | { type: 'reset_mix' }
  | { type: 'save_favorite'; name?: string }
  | { type: 'load_favorite'; favoriteId?: string; favoriteName?: string }
  | { type: 'rename_favorite'; favoriteId?: string; oldName?: string; newName: string }
  | { type: 'delete_favorite'; favoriteId?: string; favoriteName?: string }
  | { type: 'set_freedom_settings'; settings: Partial<AiFreedomSettings> }
  | { type: 'set_auto_save_chat'; enabled: boolean }
  | { type: 'clear_ai_creations' }
  | { type: 'open_dialog'; dialog: 'favorites' | 'export' | 'backlog' | 'settings' | 'promo' }
  | { type: 'new_chat' }
  | { type: 'favorite_current_chat'; enabled?: boolean };

export type AiApprovalKind = 'enable_freedom' | 'favorites_access' | 'confirm_actions';

export interface AiApprovalRequest {
  id: string;
  kind: AiApprovalKind;
  title: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  proposedSettings?: Partial<AiFreedomSettings>;
  actions?: AiAppAction[];
  resumePrompt?: string;
}

export interface AiFavoriteSummary {
  id: string;
  name: string;
  templateId: DemoTemplateId;
  appearance: AppearanceMode;
  topic?: string;
}

/**
 * Sicherer Website-Kontext für den KI-Assistenten.
 * Enthält BEWUSST niemals API-Keys, Key-Vorschauen oder Key-Status.
 */
export interface AiWebsiteContext {
  mode: ExperienceMode;
  deviceMode: DeviceMode;
  previewFullscreen: boolean;
  shellAppearance: AppearanceMode;
  previewAppearance: AppearanceMode;
  templateId: DemoTemplateId;
  useFreeCanvas: boolean;
  useCustomLayout: boolean;
  themeEnabled: boolean;
  topic?: string;
  autoSaveInChat: boolean;
  freedomSettings: AiFreedomSettings;
  favoritesCount: number;
  favoritesAccessGranted: boolean;
  /** Wird ausschließlich befüllt, wenn `favoritesAccessGranted === true`. */
  favoritesSummary?: AiFavoriteSummary[];
  freeCanvases: { id: string; tabLabel: string; title: string }[];
  customLayouts: { id: string; tabLabel: string }[];
}

export interface AiMixSuggestion {
  reply: string;
  /** Erkanntes kurzes Thema / Projekt-Motto (z. B. "Minecraft-Server") für den KI-Prompt */
  topic?: string;
  selectedIds: string[];
  droppedInvalidIds: string[];
  templateId?: DemoTemplateId;
  appearance?: AppearanceMode;
  /** Optionaler Hell-/Dunkel-Modus für die StyleMixer-App-Oberfläche/Seitenleiste */
  shellAppearance?: AppearanceMode;
  colorFocus?: {
    enabled: boolean;
    hex: string;
    name: string;
    strength: number;
  };
  missingBlocks: MissingBlockProposal[];
  customTheme?: AiCustomTheme | null;
  customLayout?: AiCustomLayout | null;
  freeCanvas?: AiFreeCanvas | null;
  customBlocks?: AiCustomBlock[];
  imageRequests?: AiImageRequest[];
  webImages?: AiWebImage[];
  useCustomLayout?: boolean;
  useFreeCanvas?: boolean;
  actions?: AiAppAction[];
  approvalRequest?: AiApprovalRequest | null;
}

export type PreviewSnapshotMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface PreviewSnapshotPayload {
  mimeType: PreviewSnapshotMimeType;
  /** Reines Base64 ohne data:-URL-Präfix */
  data: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestion?: AiMixSuggestion;
  approvalRequest?: AiApprovalRequest;
  executedActions?: string[];
  autoSavedFavoriteName?: string;
  isError?: boolean;
  needsApiKey?: boolean;
  usedPreviewImage?: boolean;
  refinedWithPreview?: boolean;
  createdAt: number;
}

export interface AiChatSession {
  id: string;
  title: string;
  topic?: string;
  messages: AssistantMessage[];
  isFavorite: boolean;
  favoriteMixId?: string;
  createdAt: number;
  updatedAt: number;
}

