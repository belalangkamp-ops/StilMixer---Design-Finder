import React from 'react';
import { Palette, X } from 'lucide-react';
import { BASE_COLOR_PRESETS } from '../data/colors';
import { ColorFocusState } from '../types/style';
import { computeEffectPalette } from '../utils/styleEngine';

interface ColorFocusPanelProps {
  colorFocus: ColorFocusState;
  onChange: (next: ColorFocusState) => void;
}

/**
 * Steuerung für die optionale Grundfarbe (Farb-Fokus).
 * Standardmäßig aus, damit RGB- & Regenbogen-Effekte ihr volles Spektrum zeigen.
 * Ist eine Farbe aktiv, lenkt der Regler (0–100 %) sowohl Akzente als auch
 * mehrfarbige Effekte in Richtung dieser Grundfarbe.
 */
export const ColorFocusPanel: React.FC<ColorFocusPanelProps> = ({ colorFocus, onChange }) => {
  const palette = computeEffectPalette(colorFocus);
  const gradientBar = `linear-gradient(90deg, ${palette.c1}, ${palette.c2}, ${palette.c3}, ${palette.c4})`;

  return (
    <div className="border-b border-[#F3D1E2] dark:border-[#DB2777]/25 bg-[#FDF7FA] dark:bg-[#120919] px-4 py-3 transition-colors">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Palette className="w-4 h-4 text-[#4B5563] dark:text-[#94A3B8] shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap">
            Grundfarbe (optional)
          </span>
        </div>
        {colorFocus.enabled ? (
          <button
            type="button"
            onClick={() => onChange({ ...colorFocus, enabled: false })}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-[#F1F5F9] whitespace-nowrap cursor-pointer"
          >
            <X className="w-3 h-3" aria-hidden="true" />
            Ausschalten
          </button>
        ) : (
          <span className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] whitespace-nowrap">Aus · freies Spektrum</span>
        )}
      </div>

      {/* Farbwahl-Kreise */}
      <div className="flex flex-wrap items-center gap-1.5">
        {BASE_COLOR_PRESETS.map((preset) => {
          const isSelected = colorFocus.enabled && colorFocus.hex.toLowerCase() === preset.hex.toLowerCase();
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                onChange({
                  ...colorFocus,
                  enabled: !isSelected,
                  hex: preset.hex,
                  name: preset.name,
                })
              }
              title={`Grundfarbe: ${preset.name}`}
              aria-label={`Grundfarbe ${preset.name}`}
              aria-pressed={isSelected}
              className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                isSelected
                  ? 'ring-2 ring-offset-2 ring-[#111827] dark:ring-[#F1F5F9] dark:ring-offset-[#0F172A] border-white scale-105'
                  : 'border-black/15 dark:border-white/25'
              }`}
              style={{
                background: preset.isNeutral
                  ? 'linear-gradient(135deg, #18181b 50%, #f4f4f5 50%)'
                  : preset.hex,
              }}
            />
          );
        })}

        {/* Eigener Farbwähler */}
        <label
          className="relative w-6 h-6 rounded-full border border-dashed border-[#6B7280] dark:border-[#94A3B8] flex items-center justify-center text-[11px] font-semibold text-[#374151] dark:text-[#F1F5F9] cursor-pointer hover:border-[#111827] dark:hover:border-[#F1F5F9] bg-white dark:bg-[#1E293B] overflow-hidden"
          title="Eigene Grundfarbe wählen"
        >
          <span aria-hidden="true">+</span>
          <input
            type="color"
            aria-label="Eigene Grundfarbe wählen"
            value={colorFocus.hex}
            onChange={(e) =>
              onChange({
                ...colorFocus,
                enabled: true,
                hex: e.target.value,
                name: 'Eigene Farbe',
              })
            }
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </label>
      </div>

      {/* Fokus-Stärke-Regler & Live-Effektspektrum */}
      <div className="mt-2.5 space-y-1.5">
        <div className="h-1.5 w-full rounded-full transition-all duration-200" style={{ background: gradientBar }} />
        {colorFocus.enabled && (
          <div className="flex items-center gap-2.5 pt-0.5">
            <label htmlFor="color-focus-slider" className="text-[11px] font-medium text-[#374151] dark:text-[#CBD5E1] whitespace-nowrap">
              Fokus {colorFocus.name}
            </label>
            <input
              id="color-focus-slider"
              type="range"
              min={0}
              max={100}
              value={colorFocus.strength}
              onChange={(e) => onChange({ ...colorFocus, strength: Number(e.target.value) })}
              className="flex-1 h-1.5 cursor-pointer"
              style={{ accentColor: colorFocus.hex }}
            />
            <span className="text-[11px] font-mono-ui text-[#111827] dark:text-[#F1F5F9] w-9 text-right">
              {colorFocus.strength} %
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
