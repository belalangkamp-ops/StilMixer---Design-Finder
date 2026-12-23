import { StickerSet } from '../types/style';

/**
 * Datenbank aller Themen-Sticker-Sets.
 * Jedes Set enthält handgezeichnete SVG-Icon-Spezifikationen (siehe StickerLayer.tsx).
 *
 * So erweiterst du die Liste um neue Sticker-Sets:
 * 1. Neues Objekt in STICKER_SETS mit eindeutiger `id` ergänzen.
 * 2. Einen passenden Baustein in `src/data/blocks.ts` mit `stickerSetId` anlegen.
 */
export const STICKER_SETS: Record<string, StickerSet> = {
  trampoline: {
    id: 'trampoline',
    name: 'Trampolinturnen',
    items: [
      { kind: 'trampoline-jump', color: '#0EA5E9', accent: '#38BDF8', label: 'Salto' },
      { kind: 'trampoline-bed', color: '#10B981', accent: '#6EE7B7', label: 'Bounce' },
      { kind: 'spring-coil', color: '#6366F1', accent: '#A5B4FC' },
      { kind: 'star-burst', color: '#F59E0B', accent: '#FDE68A' },
    ],
  },
  gymnastics: {
    id: 'gymnastics',
    name: 'Bodenturnen & Gymnastik',
    items: [
      { kind: 'gym-ribbon', color: '#EC4899', accent: '#F9A8D4' },
      { kind: 'gym-rings', color: '#8B5CF6', accent: '#C4B5FD' },
      { kind: 'star-burst', color: '#F43F5E', accent: '#FECDD3' },
    ],
  },
  football: {
    id: 'football',
    name: 'Fußball',
    items: [
      { kind: 'football', color: '#16A34A', accent: '#111827' },
      { kind: 'stopwatch', color: '#0F172A', accent: '#38BDF8' },
      { kind: 'star-burst', color: '#EAB308', accent: '#FEF08A' },
    ],
  },
  basketball: {
    id: 'basketball',
    name: 'Basketball',
    items: [
      { kind: 'basketball', color: '#EA580C', accent: '#7C2D12' },
      { kind: 'track-shoe', color: '#1D4ED8', accent: '#93C5FD' },
      { kind: 'star-burst', color: '#F97316', accent: '#FED7AA' },
    ],
  },
  swimming: {
    id: 'swimming',
    name: 'Schwimmen',
    items: [
      { kind: 'swim-goggles', color: '#0284C7', accent: '#7DD3FC' },
      { kind: 'swim-wave', color: '#06B6D4', accent: '#A5F3FC' },
      { kind: 'stopwatch', color: '#0E7490', accent: '#67E8F9' },
    ],
  },
  athletics: {
    id: 'athletics',
    name: 'Leichtathletik',
    items: [
      { kind: 'track-shoe', color: '#DC2626', accent: '#FCA5A5' },
      { kind: 'stopwatch', color: '#1E293B', accent: '#F59E0B' },
      { kind: 'star-burst', color: '#F59E0B', accent: '#FDE68A' },
    ],
  },
  skating: {
    id: 'skating',
    name: 'Skaten',
    items: [
      { kind: 'skateboard', color: '#7C3AED', accent: '#FDE047' },
      { kind: 'star-burst', color: '#EC4899', accent: '#F9A8D4' },
      { kind: 'spring-coil', color: '#06B6D4', accent: '#A5F3FC' },
    ],
  },
  cycling: {
    id: 'cycling',
    name: 'Radfahren',
    items: [
      { kind: 'bicycle', color: '#0D9488', accent: '#99F6E4' },
      { kind: 'compass', color: '#1D4ED8', accent: '#BFDBFE' },
      { kind: 'stopwatch', color: '#334155', accent: '#34D399' },
    ],
  },
  climbing: {
    id: 'climbing',
    name: 'Klettern',
    items: [
      { kind: 'climbing-hold', color: '#D97706', accent: '#FCD34D' },
      { kind: 'carabiner', color: '#2563EB', accent: '#93C5FD' },
      { kind: 'compass', color: '#059669', accent: '#A7F3D0' },
    ],
  },
  martial: {
    id: 'martial',
    name: 'Kampfsport',
    items: [
      { kind: 'martial-belt', color: '#111827', accent: '#DC2626' },
      { kind: 'star-burst', color: '#B91C1C', accent: '#FCA5A5' },
      { kind: 'stopwatch', color: '#1F2937', accent: '#FBBF24' },
    ],
  },
  chess: {
    id: 'chess',
    name: 'Schach',
    items: [
      { kind: 'chess-knight', color: '#1E293B', accent: '#D4AF37' },
      { kind: 'chess-king', color: '#475569', accent: '#FDE68A' },
      { kind: 'star-burst', color: '#CA8A04', accent: '#FEF08A' },
    ],
  },
  gaming: {
    id: 'gaming',
    name: 'E-Sport & Gaming',
    items: [
      { kind: 'gamepad', color: '#6366F1', accent: '#22D3EE' },
      { kind: 'pixel-heart', color: '#EF4444', accent: '#FCA5A5' },
      { kind: 'microchip', color: '#10B981', accent: '#A7F3D0' },
    ],
  },
  music: {
    id: 'music',
    name: 'Musik & Kopfhörer',
    items: [
      { kind: 'headphones', color: '#8B5CF6', accent: '#F472B6' },
      { kind: 'music-note', color: '#EC4899', accent: '#FBCFE8' },
      { kind: 'star-burst', color: '#6366F1', accent: '#C7D2FE' },
    ],
  },
  art: {
    id: 'art',
    name: 'Zeichnen & Pinsel',
    items: [
      { kind: 'paintbrush', color: '#F97316', accent: '#FED7AA' },
      { kind: 'palette', color: '#EC4899', accent: '#FDE047' },
      { kind: 'star-burst', color: '#14B8A6', accent: '#99F6E4' },
    ],
  },
  books: {
    id: 'books',
    name: 'Bücher',
    items: [
      { kind: 'book', color: '#92400E', accent: '#FDE68A' },
      { kind: 'bookmark', color: '#BE123C', accent: '#FDA4AF' },
      { kind: 'star-burst', color: '#CA8A04', accent: '#FEF08A' },
    ],
  },
  photo: {
    id: 'photo',
    name: 'Fotografie & Kamera',
    items: [
      { kind: 'camera', color: '#334155', accent: '#38BDF8' },
      { kind: 'aperture', color: '#0EA5E9', accent: '#E0F2FE' },
      { kind: 'star-burst', color: '#F59E0B', accent: '#FEF3C7' },
    ],
  },
  cooking: {
    id: 'cooking',
    name: 'Kochen & Backen',
    items: [
      { kind: 'chef-hat', color: '#EA580C', accent: '#FFEDD5' },
      { kind: 'whisk', color: '#DC2626', accent: '#FECACA' },
      { kind: 'flower', color: '#F59E0B', accent: '#FEF08A' },
    ],
  },
  travel: {
    id: 'travel',
    name: 'Reisen & Weltkarte',
    items: [
      { kind: 'compass', color: '#0284C7', accent: '#FCD34D' },
      { kind: 'paper-plane', color: '#10B981', accent: '#A7F3D0' },
      { kind: 'planet', color: '#6366F1', accent: '#C7D2FE' },
    ],
  },
  science: {
    id: 'science',
    name: 'Wissenschaft & Labor',
    items: [
      { kind: 'flask', color: '#10B981', accent: '#A7F3D0' },
      { kind: 'atom', color: '#2563EB', accent: '#93C5FD' },
      { kind: 'microchip', color: '#7C3AED', accent: '#DDD6FE' },
    ],
  },
  space: {
    id: 'space',
    name: 'Weltall & Raketen',
    items: [
      { kind: 'rocket', color: '#EF4444', accent: '#FDE047' },
      { kind: 'planet', color: '#8B5CF6', accent: '#38BDF8' },
      { kind: 'star-burst', color: '#FBBF24', accent: '#FEF9C3' },
    ],
  },
  cats: {
    id: 'cats',
    name: 'Katzen',
    items: [
      { kind: 'cat', color: '#F97316', accent: '#FED7AA' },
      { kind: 'paw', color: '#EC4899', accent: '#FBCFE8' },
      { kind: 'star-burst', color: '#A855F7', accent: '#E9D5FF' },
    ],
  },
  dogs: {
    id: 'dogs',
    name: 'Hunde',
    items: [
      { kind: 'dog-face', color: '#B45309', accent: '#FDE68A' },
      { kind: 'dog-bone', color: '#0284C7', accent: '#BAE6FD' },
      { kind: 'paw', color: '#10B981', accent: '#A7F3D0' },
    ],
  },
  butterflies: {
    id: 'butterflies',
    name: 'Schmetterlinge',
    items: [
      { kind: 'butterfly', color: '#EC4899', accent: '#67E8F9' },
      { kind: 'flower', color: '#A855F7', accent: '#FDE047' },
      { kind: 'star-burst', color: '#38BDF8', accent: '#E0F2FE' },
    ],
  },
  dinos: {
    id: 'dinos',
    name: 'Dinos',
    items: [
      { kind: 'dino', color: '#16A34A', accent: '#86EFAC' },
      { kind: 'footprint', color: '#EA580C', accent: '#FDBA74' },
      { kind: 'monstera', color: '#059669', accent: '#A7F3D0' },
    ],
  },
  plants: {
    id: 'plants',
    name: 'Pflanzen & Blumen',
    items: [
      { kind: 'monstera', color: '#15803D', accent: '#86EFAC' },
      { kind: 'flower', color: '#F43F5E', accent: '#FDE047' },
      { kind: 'butterfly', color: '#14B8A6', accent: '#99F6E4' },
    ],
  },
  tech: {
    id: 'tech',
    name: 'Technik & Code',
    items: [
      { kind: 'code-brackets', color: '#2563EB', accent: '#38BDF8' },
      { kind: 'microchip', color: '#0F172A', accent: '#10B981' },
      { kind: 'atom', color: '#7C3AED', accent: '#C4B5FD' },
    ],
  },
};
