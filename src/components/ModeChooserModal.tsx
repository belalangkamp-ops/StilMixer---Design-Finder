import React from 'react';
import { ArrowRight, Layers, SlidersHorizontal, Sparkles } from 'lucide-react';
import { STYLE_BLOCKS } from '../data/blocks';
import { MEDIUM_MODE_IDS } from '../data/mediumMode';
import { SIMPLE_MODE_IDS } from '../data/simpleMode';
import { ExperienceMode } from '../types/style';

interface ModeChooserModalProps {
  open: boolean;
  onSelect: (mode: ExperienceMode) => void;
}

/**
 * Klare Modus-Auswahl beim ersten Start:
 * „Einfach" (25 Grund-Optionen), „Mittel" (100 ausgewählte Bausteine) oder
 * „Erweitert" (alle Bausteine & Werkzeuge). Der Modus lässt sich jederzeit verlustfrei wechseln.
 */
export const ModeChooserModal: React.FC<ModeChooserModalProps> = ({ open, onSelect }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mode-chooser-title"
    >
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] w-full max-w-4xl max-h-[92vh] overflow-y-auto sm-scroll">
        <div className="px-6 pt-6 pb-4 text-center sm:text-left">
          <p className="text-xs font-bold tracking-wide sm-rgb-text inline-block">StilMixer</p>
          <h1
            id="mode-chooser-title"
            className="font-display-ui font-extrabold text-2xl sm:text-3xl text-[#0f172a] dark:text-[#f8fafc] mt-1 tracking-tight"
          >
            Wie möchtest du starten?
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#94a3b8] mt-1.5 leading-relaxed max-w-2xl">
            Du kannst jederzeit oben in der Leiste wechseln – alle ausgewählten Bausteine und deine Grundfarbe bleiben dabei erhalten.
          </p>
        </div>

        <div className="px-6 pb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Modus Einfach */}
          <button
            type="button"
            onClick={() => onSelect('simple')}
            className="group text-left p-5 rounded-2xl border border-slate-200/90 dark:border-white/15 bg-slate-50/80 dark:bg-slate-950/60 hover:border-cyan-500/70 dark:hover:border-cyan-400/70 hover:shadow-[0_0_24px_rgba(6,182,212,0.16)] transition-all flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div>
              <div className="w-10 h-10 rounded-xl sm-rgb-btn-primary flex items-center justify-center mb-3.5">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc]">Einfach</span>
                <span className="text-xs font-medium text-slate-500 dark:text-[#94a3b8] font-mono-ui whitespace-nowrap">
                  {SIMPLE_MODE_IDS.length} Optionen
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-2 leading-relaxed">
                Die wichtigsten Grundsachen für Farben, einfache Hintergründe &amp; Sticker, Formen sowie Licht &amp; Glas – ohne Fachbegriffe.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400 group-hover:translate-x-0.5 transition-transform">
              <span>Einfach starten</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Modus Mittel */}
          <button
            type="button"
            onClick={() => onSelect('medium')}
            className="group text-left p-5 rounded-2xl border border-slate-200/90 dark:border-white/15 bg-white/85 dark:bg-slate-950/65 hover:border-violet-500/70 dark:hover:border-violet-400/70 hover:shadow-[0_0_24px_rgba(139,92,246,0.18)] transition-all flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-600 dark:text-cyan-300 flex items-center justify-center mb-3.5">
                <Layers className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc]">Mittel</span>
                <span className="text-xs font-medium text-slate-500 dark:text-[#94a3b8] font-mono-ui whitespace-nowrap">
                  {MEDIUM_MODE_IDS.length} Optionen
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-2 leading-relaxed">
                Ausgewählte Favoriten aus allen 6 Kategorien: Muster, Sticker, interaktive Effekte, Stil-Epochen, Suche &amp; Geräte-Vorschau.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 group-hover:translate-x-0.5 transition-transform">
              <span>Mittel starten</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>

          {/* Modus Erweitert */}
          <button
            type="button"
            onClick={() => onSelect('advanced')}
            className="group text-left p-5 rounded-2xl border border-slate-200/90 dark:border-white/15 bg-white/80 dark:bg-slate-950/60 hover:border-pink-500/70 dark:hover:border-pink-400/70 hover:shadow-[0_0_24px_rgba(236,72,153,0.16)] transition-all flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-600 dark:text-violet-300 flex items-center justify-center mb-3.5">
                <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc]">Erweitert</span>
                <span className="text-xs font-medium text-slate-500 dark:text-[#94a3b8] font-mono-ui whitespace-nowrap">
                  {STYLE_BLOCKS.length} Optionen
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-2 leading-relaxed">
                Alle Kategorien, Sport- &amp; Hobby-Sticker, Stimmungsfilter, alle interaktiven Effekte, Favoriten-Vergleich und Rezept-Export.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-600 dark:text-pink-400 group-hover:translate-x-0.5 transition-transform">
              <span>Alles freischalten</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
