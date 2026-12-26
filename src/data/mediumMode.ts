import { STYLE_BLOCKS_BY_ID } from './blocks';
import { SIMPLE_MODE_IDS } from './simpleMode';
import { StyleBlock } from '../types/style';

/**
 * Zusätzliche 75 ausgewählte Favoriten für den Modus „Mittel".
 * Zusammen mit den 25 Grund-Optionen aus „Einfach" ergibt das exakt 100 vielseitige
 * Bausteine über alle 6 Hauptkategorien (inkl. Muster, Sticker, interaktive Effekte,
 * Oberflächen, Stil-Epochen, Farbwelten, Formen, Schriften, Layouts & Bewegungen).
 */
const MEDIUM_EXTRA_IDS: string[] = [
  // Hintergründe (+15 -> 23 gesamt)
  'sticker-football',
  'sticker-basketball',
  'sticker-skating',
  'sticker-music',
  'sticker-space',
  'sticker-art',
  'pat-millimeter',
  'pat-waves',
  'pat-confetti',
  'pat-topo',
  'pat-hexagon',
  'pat-terrazzo',
  'pat-seigaiha',
  'pat-mesh-gradient',
  'pat-constellation',

  // Effekte & Oberflächen (+20 -> 23 gesamt)
  'fx-aurora',
  'fx-laser-grid',
  'fx-vignette-cinema',
  'fx-sunset-horizon',
  'fx-nebula-cosmos',
  'fx-golden-hour',
  'fx-cursor-particles',
  'fx-cursor-sparkles',
  'fx-click-confetti',
  'fx-click-ripple',
  'fx-cursor-spotlight',
  'fx-cursor-fireflies',
  'fx-card-3d-tilt',
  'fx-scroll-progress',
  'surf-frosted-glass',
  'surf-hologram',
  'surf-chrome',
  'surf-clay-3d',
  'surf-gold-foil',
  'surf-smoked-glass',

  // Stil-Epochen (+14 -> 16 gesamt)
  'era-apple-clean',
  'era-editorial',
  'era-bento',
  'era-swiss-grid',
  'era-linear-dark',
  'era-y2k',
  'era-synthwave',
  'era-frutiger-aero',
  'era-win95',
  'era-solarpunk',
  'era-cozy',
  'era-matcha-cafe',
  'era-dark-academia',
  'era-bauhaus',

  // Farben (+9 -> 13 gesamt)
  'col-oled',
  'col-high-contrast',
  'col-pastel-wash',
  'col-tokyo-night',
  'col-sakura',
  'col-forest',
  'col-sunset',
  'col-nordic-ice',
  'col-miami-vice',

  // Formen, Rahmen & Tiefe (+7 -> 12 gesamt)
  'shp-rounded-sm',
  'shp-cyber-cut',
  'brd-hairline',
  'brd-dashed',
  'dpt-brutalist',
  'dpt-tilt',
  'dpt-colored-glow',

  // Schrift, Layout & Bewegung (+10 -> 13 gesamt)
  'typ-serif',
  'typ-display',
  'typ-pixel',
  'typ-rounded-friendly',
  'lay-compact',
  'lay-airy',
  'lay-centered',
  'mot-hover-lift',
  'mot-bounce',
  'mot-float-stickers',
];

/**
 * Kuratierte Auswahl für den Modus „Mittel" (exakt 100 eindeutige Bausteine).
 * Alle IDs verweisen direkt auf echte Einträge in `STYLE_BLOCKS`, sodass beim
 * Wechsel zwischen „Einfach", „Mittel" und „Erweitert" kein aktiver Baustein verloren geht.
 */
export const MEDIUM_MODE_IDS: string[] = [...SIMPLE_MODE_IDS, ...MEDIUM_EXTRA_IDS];

export const MEDIUM_MODE_ID_SET = new Set<string>(MEDIUM_MODE_IDS);

export function getMediumModeBlocks(): StyleBlock[] {
  return MEDIUM_MODE_IDS.map((id) => STYLE_BLOCKS_BY_ID[id]).filter(
    (b): b is StyleBlock => Boolean(b),
  );
}
