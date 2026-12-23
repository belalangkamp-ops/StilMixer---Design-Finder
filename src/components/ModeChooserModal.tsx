import React from 'react';
import { ArrowRight, SlidersHorizontal, Sparkles } from 'lucide-react';
import { STYLE_BLOCKS } from '../data/blocks';
import { SIMPLE_MODE_IDS } from '../data/simpleMode';
import { ExperienceMode } from '../types/style';

interface ModeChooserModalProps {
  open: boolean;
  onSelect: (mode: ExperienceMode) => void;
}

/**
 * Klare Modus-Auswahl beim ersten Start:
 * „Einfach" (Grundsachen ohne Ballast) oder „Erweitert" (alle 161+ Bausteine & Werkzeuge).
 * Der Modus lässt sich danach jederzeit oben in der Leiste verlustfrei wechseln.
 */
export const ModeChooserModal: React.FC<ModeChooserModalProps> = ({ open, onSelect }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mode-chooser-title"
    >
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="px-6 pt-6 pb-4 text-center sm:text-left">
          <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] tracking-wide">StilMixer</p>
          <h1
            id="mode-chooser-title"
            className="font-display-ui font-extrabold text-2xl sm:text-3xl text-[#111827] dark:text-[#F1F5F9] mt-1 tracking-tight"
          >
            Wie möchtest du starten?
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#94A3B8] mt-1.5 leading-relaxed max-w-xl">
            Du kannst jederzeit oben in der Leiste wechseln – alle ausgewählten Bausteine und deine Grundfarbe bleiben dabei erhalten.
          </p>
        </div>

        <div className="px-6 pb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Modus Einfach */}
          <button
            type="button"
            onClick={() => onSelect('simple')}
            className="group text-left p-5 rounded-xl border-2 border-[#111827] dark:border-[#F1F5F9] bg-[#F9FAFB] dark:bg-[#0F172A] hover:bg-white dark:hover:bg-[#1E293B] transition-all flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] flex items-center justify-center mb-3.5">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display-ui font-bold text-lg text-[#111827] dark:text-[#F1F5F9]">Einfach</span>
                <span className="text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] font-mono-ui">
                  {SIMPLE_MODE_IDS.length} Optionen
                </span>
              </div>
              <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] mt-2 leading-relaxed">
                Die wichtigsten Grundsachen für Farben, einfache Hintergründe & Sticker, Formen sowie Licht & Glas – ohne Fachbegriffe und Untermenüs.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#F1F5F9] group-hover:translate-x-0.5 transition-transform">
              <span>Einfach starten</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Modus Erweitert */}
          <button
            type="button"
            onClick={() => onSelect('advanced')}
            className="group text-left p-5 rounded-xl border-2 border-[#E5E7EB] dark:border-[#334155] bg-white dark:bg-[#0F172A] hover:border-[#2563EB] dark:hover:border-[#60A5FA] transition-all flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center mb-3.5">
                <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display-ui font-bold text-lg text-[#111827] dark:text-[#F1F5F9]">Erweitert</span>
                <span className="text-xs font-medium text-[#6B7280] dark:text-[#94A3B8] font-mono-ui">
                  {STYLE_BLOCKS.length} Optionen
                </span>
              </div>
              <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] mt-2 leading-relaxed">
                Alle Kategorien, Sport- & Hobby-Sticker, Suche, Stimmungsfilter, Geräte-Vorschau, Favoriten-Vergleich und Rezept-Export.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] group-hover:translate-x-0.5 transition-transform">
              <span>Alles freischalten</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
