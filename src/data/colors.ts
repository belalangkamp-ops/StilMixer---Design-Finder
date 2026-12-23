import { BaseColorPreset, ColorFocusState } from '../types/style';

/**
 * Optionale Grundfarben für den Farb-Fokus.
 * Standardmäßig ist der Farb-Fokus deaktiviert, damit Effekte wie RGB-Flow
 * ihr volles Regenbogenspektrum zeigen können.
 */
export const BASE_COLOR_PRESETS: BaseColorPreset[] = [
  { id: 'green', name: 'Grün', hex: '#16A34A' },
  { id: 'blue', name: 'Blau', hex: '#2563EB' },
  { id: 'red', name: 'Rot', hex: '#DC2626' },
  { id: 'pink', name: 'Pink', hex: '#DB2777' },
  { id: 'purple', name: 'Lila', hex: '#7C3AED' },
  { id: 'orange', name: 'Orange', hex: '#EA580C' },
  { id: 'gold', name: 'Gold', hex: '#CA8A04' },
  { id: 'teal', name: 'Türkis', hex: '#0D9488' },
  { id: 'mint', name: 'Mint', hex: '#10B981' },
  { id: 'mono', name: 'Schwarz/Weiß', hex: '#18181B', isNeutral: true },
];

export const DEFAULT_COLOR_FOCUS: ColorFocusState = {
  enabled: false,
  hex: '#16A34A',
  name: 'Grün',
  strength: 75,
};
