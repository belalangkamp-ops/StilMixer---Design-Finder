import { STYLE_BLOCKS_BY_ID } from './blocks';
import { StyleBlock } from '../types/style';

export interface SimpleModeItem {
  blockId: string;
  /** Alltagstauglicher Name ohne Fachbegriffe */
  label: string;
  /** Kurzer Hinweis (1 Zeile) */
  hint: string;
}

export interface SimpleModeGroup {
  id: string;
  title: string;
  items: SimpleModeItem[];
}

/**
 * Kuratierte Auswahl für den Modus „Einfach" (26 sofort verständliche Grund-Bausteine).
 * Alle IDs verweisen direkt auf echte Einträge in `STYLE_BLOCKS`, sodass beim Wechsel
 * nach „Erweitert" oder zurück kein einziger aktiver Baustein verloren geht.
 */
export const SIMPLE_MODE_GROUPS: SimpleModeGroup[] = [
  {
    id: 'simple-mood',
    title: 'Farbe & Stimmung',
    items: [
      { blockId: 'col-light', label: 'Hell & Klar', hint: 'Weißer Hintergrund' },
      { blockId: 'col-dark', label: 'Dunkel', hint: 'Angenehmes Anthrazit' },
      { blockId: 'col-cream', label: 'Warm & Creme', hint: 'Sanftes Elfenbein' },
      { blockId: 'era-pastel-dream', label: 'Pastell', hint: 'Weiche Traumfarben' },
      { blockId: 'col-candy', label: 'Bunt & Fröhlich', hint: 'Lebhafte Farben' },
      { blockId: 'era-minimal', label: 'Schlicht', hint: 'Ruhe & klare Linien' },
    ],
  },
  {
    id: 'simple-bg',
    title: 'Hintergrund & Sticker',
    items: [
      { blockId: 'pat-dot-grid', label: 'Punktraster', hint: 'Feine Punkte' },
      { blockId: 'pat-checkered', label: 'Karopapier', hint: 'Wie im Heft' },
      { blockId: 'pat-stars', label: 'Sternenhimmel', hint: 'Kleine Lichtpunkte' },
      { blockId: 'pat-clouds', label: 'Wolken', hint: 'Weicher Himmel' },
      { blockId: 'sticker-trampoline', label: 'Trampolin-Sticker', hint: 'Sport & Sprung' },
      { blockId: 'sticker-gaming', label: 'Gaming-Sticker', hint: 'Controller & Herzen' },
      { blockId: 'sticker-cats', label: 'Katzen-Sticker', hint: 'Niedlich & locker' },
      { blockId: 'sticker-plants', label: 'Pflanzen-Sticker', hint: 'Blätter & Blumen' },
    ],
  },
  {
    id: 'simple-fx',
    title: 'Licht & Glas',
    items: [
      { blockId: 'surf-liquid-glass', label: 'Liquid Glass', hint: 'Fließendes Glas' },
      { blockId: 'fx-rgb-flow', label: 'RGB-Flow', hint: 'Leuchtender Farbverlauf' },
      { blockId: 'fx-neon-glow', label: 'Neon-Leuchten', hint: 'Glühende Kanten' },
    ],
  },
  {
    id: 'simple-shape-font',
    title: 'Form & Schrift',
    items: [
      { blockId: 'shp-sharp', label: 'Eckig', hint: 'Klare Kanten' },
      { blockId: 'shp-rounded-sm', label: 'Leicht rund', hint: 'Ausgewogene Ecken' },
      { blockId: 'shp-rounded-xl', label: 'Sehr rund', hint: 'Weiche Karten' },
      { blockId: 'shp-pill', label: 'Voll-Rund', hint: 'Runde Buttons' },
      { blockId: 'brd-thick', label: 'Dicke Rahmen', hint: 'Kräftige Linien' },
      { blockId: 'dpt-float', label: 'Weiche Schatten', hint: 'Schwebende Optik' },
      { blockId: 'typ-modern-sans', label: 'Moderne Schrift', hint: 'Leicht lesbar' },
      { blockId: 'typ-mono', label: 'Schreibmaschine', hint: 'Technischer Look' },
      { blockId: 'typ-handwriting', label: 'Handschrift', hint: 'Persönlich & locker' },
    ],
  },
];

export const SIMPLE_MODE_IDS: string[] = SIMPLE_MODE_GROUPS.flatMap((g) =>
  g.items.map((item) => item.blockId),
);

export function getSimpleModeBlocks(): StyleBlock[] {
  return SIMPLE_MODE_IDS.map((id) => STYLE_BLOCKS_BY_ID[id]).filter(
    (b): b is StyleBlock => Boolean(b),
  );
}
