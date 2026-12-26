import { MoodTag, StyleCategory } from '../types/style';

/**
 * Stimmungs-/Quick-Filter für die schnelle Entdeckung passender Bausteine.
 */
export const MOOD_OPTIONS: { id: MoodTag; label: string }[] = [
  { id: 'ruhig', label: 'Ruhig' },
  { id: 'verspielt', label: 'Verspielt' },
  { id: 'futuristisch', label: 'Futuristisch' },
  { id: 'sportlich', label: 'Sportlich' },
  { id: 'edel', label: 'Edel' },
  { id: 'retro', label: 'Retro' },
  { id: 'kreativ', label: 'Kreativ' },
  { id: 'natur', label: 'Natur' },
];

/**
 * Die 6 Hauptkategorien mit aufklappbaren Untergruppen (Akkordeons).
 * Zum Erweitern einfach neue Untergruppen oder Kategorien ergänzen.
 */
export const STYLE_CATEGORIES: StyleCategory[] = [
  {
    id: 'backgrounds',
    label: 'Hintergründe & Themen-Sticker',
    shortLabel: 'Hintergrund',
    description: 'Frei verstreute Sport-, Hobby- und Kreativ-Sticker sowie geometrische Muster und Papierstrukturen.',
    subgroups: [
      { id: 'sport-stickers', label: 'Sport-Sticker', description: 'Leicht gedrehte Sticker mit weißem Rand & Schatten' },
      { id: 'hobby-stickers', label: 'Hobby- & Kreativ-Sticker', description: 'Tiere, Technik, Musik, Kunst, Natur & mehr' },
      { id: 'patterns', label: 'Deko- & Muster-Hintergründe', description: 'Raster, Linien, Wolken, Texturen & Mosaike' },
    ],
  },
  {
    id: 'effects',
    label: 'Licht, Glas & Spezialeffekte',
    shortLabel: 'Effekte',
    description: 'Animierte Licht-Effekte, Liquid Glass, Metall, Hologramme und fühlbare Oberflächen.',
    subgroups: [
      { id: 'light-fx', label: 'Leuchteffekte', description: 'RGB-Flow, Neon, Aurora & dynamisches Licht' },
      { id: 'interactive-fx', label: 'Interaktiv & Maus-Effekte', description: 'Partikel, Lichtkegel, 3D-Tilt & Reaktionen auf Maus und Klick' },
      { id: 'glass-surfaces', label: 'Glas & Oberflächen', description: 'Liquid Glass, Frost, Chrom, Soft UI & Papier' },
    ],
  },
  {
    id: 'styles',
    label: 'Stilrichtungen, Epochen & Vibes',
    shortLabel: 'Stil & Vibe',
    description: 'Von minimalistisch-skandinavisch über Y2K und 8-Bit bis Brutalismus und Cottagecore.',
    subgroups: [
      { id: 'modern-clean', label: 'Modern & Clean' },
      { id: 'retro-pop', label: 'Retro & Popkultur' },
      { id: 'warm-nature', label: 'Warm, Verspielt & Natur' },
    ],
  },
  {
    id: 'colors',
    label: 'Farbstimmung & Kontrast',
    shortLabel: 'Farben',
    description: 'Licht- und Kontrastwelten von Hellmodus und OLED-Schwarz bis Bonbon-Bunt und Duoton.',
    subgroups: [
      { id: 'polarity', label: 'Grundhelligkeit & Kontrast' },
      { id: 'color-worlds', label: 'Farbpaletten & Verläufe' },
    ],
  },
  {
    id: 'shapes',
    label: 'Formen, Rahmen & Ecken',
    shortLabel: 'Formen',
    description: 'Eckenradien, Konturen, harte Brutalist-Schatten, schwebende Tiefe und verspieltes Karten-Chaos.',
    subgroups: [
      { id: 'corners', label: 'Ecken & Silhouetten' },
      { id: 'borders', label: 'Rahmen & Linien' },
      { id: 'depth', label: 'Schatten, Tiefe & Dynamik' },
    ],
  },
  {
    id: 'typography',
    label: 'Typografie, Layout & Bewegung',
    shortLabel: 'Schrift & Flow',
    description: 'Schriftfamilien, Laufweite, Seiten-Dichte, Komposition und sanfte bis lebhafte Animationen.',
    subgroups: [
      { id: 'fonts', label: 'Schriften & Auszeichnung' },
      { id: 'layout-density', label: 'Layout-Dichte & Aufbau' },
      { id: 'motion', label: 'Bewegung & Interaktion' },
    ],
  },
];
