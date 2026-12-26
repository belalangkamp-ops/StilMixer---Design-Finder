import React, { useEffect } from 'react';
import { ExternalLink, Moon, Settings, Sun, X } from 'lucide-react';
import { STYLE_BLOCKS } from '../data/blocks';
import { MEDIUM_MODE_IDS } from '../data/mediumMode';
import { SIMPLE_MODE_IDS } from '../data/simpleMode';
import { AppearanceMode, ExperienceMode } from '../types/style';

export const DEPLOY_WORKFLOW_URL =
  'https://github.com/belalangkamp-ops/StilMixer---Design-Finder/actions/workflows/deploy.yml';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  appearance: AppearanceMode;
  onChangeAppearance: (next: AppearanceMode) => void;
  previewAppearance: AppearanceMode;
  onChangePreviewAppearance: (next: AppearanceMode) => void;
  mode: ExperienceMode;
  onSelectMode: (next: ExperienceMode) => void;
}

/**
 * Einstellungs-Dialog im RGB-Cockpit-Look:
 * - App-Oberfläche (Seitenleiste & Rahmen) + Demo-Webseite (Vorschau) getrennt
 * - Ansichtsmodus (Einfach / Mittel / Erweitert)
 * - Updates & Deploy-Status mit Live-Workflow-Nummer und direktem GitHub-Actions-Link
 */
export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  appearance,
  onChangeAppearance,
  previewAppearance,
  onChangePreviewAppearance,
  mode,
  onSelectMode,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isDark = appearance === 'dark';
  const isPreviewDark = previewAppearance === 'dark';
  const appVersionLabel = `Version: #${import.meta.env.VITE_APP_VERSION || 'lokal'}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Einstellungen"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Kopfzeile */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shrink-0"
              aria-hidden="true"
            >
              <Settings className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc] leading-tight">
                Einstellungen
              </h2>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5">
                Darstellung, Arbeitsmodus und Deploy-Status im Überblick.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Einstellungen schließen"
            className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Einstellungszeilen */}
        <div className="flex-1 overflow-y-auto p-5 divide-y divide-slate-200/80 dark:divide-white/10 sm-scroll">
          {/* Darstellung App-Oberfläche */}
          <div className="pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                App-Oberfläche (Seitenleiste)
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5">
                Schaltet nur Seitenleiste und App-Rahmen um – bleibt beim Würfeln unverändert.
              </p>
            </div>
            <div
              className="inline-flex items-center self-start sm:self-center bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/80 dark:border-white/10 shrink-0"
              role="group"
              aria-label="App-Oberfläche in Einstellungen"
            >
              <button
                type="button"
                onClick={() => onChangeAppearance('light')}
                aria-pressed={!isDark}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  !isDark
                    ? 'bg-white text-[#0f172a] shadow-xs ring-1 ring-slate-200/80'
                    : 'text-[#94a3b8] hover:text-[#f8fafc]'
                }`}
              >
                <Sun className={`w-3.5 h-3.5 ${!isDark ? 'text-amber-500' : ''}`} aria-hidden="true" />
                Hell
              </button>
              <button
                type="button"
                onClick={() => onChangeAppearance('dark')}
                aria-pressed={isDark}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  isDark
                    ? 'bg-slate-950/90 text-[#f8fafc] shadow-[0_0_12px_rgba(6,182,212,0.28)] ring-1 ring-white/15'
                    : 'text-slate-600 hover:text-[#0f172a]'
                }`}
              >
                <Moon className={`w-3.5 h-3.5 ${isDark ? 'text-cyan-400' : ''}`} aria-hidden="true" />
                Dunkel
              </button>
            </div>
          </div>

          {/* Darstellung Demo-Webseite */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                Demo-Webseite (Vorschau)
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5">
                Schaltet nur die erzeugte Beispiel-Webseite um – wird bei „Überrasch mich“ mitgewürfelt.
              </p>
            </div>
            <div
              className="inline-flex items-center self-start sm:self-center bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/80 dark:border-white/10 shrink-0"
              role="group"
              aria-label="Demo-Webseite in Einstellungen"
            >
              <button
                type="button"
                onClick={() => onChangePreviewAppearance('light')}
                aria-pressed={!isPreviewDark}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  !isPreviewDark
                    ? 'bg-white text-[#0f172a] shadow-xs ring-1 ring-slate-200/80'
                    : 'text-[#94a3b8] hover:text-[#f8fafc]'
                }`}
              >
                <Sun className={`w-3.5 h-3.5 ${!isPreviewDark ? 'text-amber-500' : ''}`} aria-hidden="true" />
                Hell
              </button>
              <button
                type="button"
                onClick={() => onChangePreviewAppearance('dark')}
                aria-pressed={isPreviewDark}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  isPreviewDark
                    ? 'bg-slate-950/90 text-[#f8fafc] shadow-[0_0_12px_rgba(6,182,212,0.28)] ring-1 ring-white/15'
                    : 'text-slate-600 hover:text-[#0f172a]'
                }`}
              >
                <Moon className={`w-3.5 h-3.5 ${isPreviewDark ? 'text-cyan-400' : ''}`} aria-hidden="true" />
                Dunkel
              </button>
            </div>
          </div>

          {/* Ansichtsmodus */}
          <div className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                Arbeitsmodus
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5">
                Einfach ({SIMPLE_MODE_IDS.length}), Mittel ({MEDIUM_MODE_IDS.length}) oder alle {STYLE_BLOCKS.length} Bausteine.
              </p>
            </div>
            <div
              className="inline-flex items-center self-start sm:self-center bg-slate-100/90 dark:bg-slate-800/75 p-0.5 rounded-xl border border-slate-200/80 dark:border-white/10 shrink-0"
              role="group"
              aria-label="Arbeitsmodus in Einstellungen"
            >
              {(
                [
                  { id: 'simple', label: 'Einfach' },
                  { id: 'medium', label: 'Mittel' },
                  { id: 'advanced', label: 'Erweitert' },
                ] as { id: ExperienceMode; label: string }[]
              ).map(({ id, label }) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectMode(id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'sm-rgb-btn-primary'
                        : 'text-slate-600 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Updates & Deploy-Status */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0 sm:max-w-[68%]">
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                Updates &amp; Deploy-Status
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5 leading-relaxed">
                Zeigt auf GitHub Actions, wann das letzte Update lief und ob die neueste Version erfolgreich bereitgestellt wurde
              </p>
            </div>
            <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
              <a
                href={DEPLOY_WORKFLOW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="sm-rgb-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
              >
                <span>Status prüfen</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <span className="font-mono-ui text-[11px] text-slate-500 dark:text-[#94a3b8] bg-slate-100/90 dark:bg-slate-800/75 border border-slate-200/80 dark:border-white/10 rounded-md px-2 py-0.5">
                {appVersionLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Fußzeile */}
        <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/45 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-200/70 dark:hover:bg-white/10 rounded-xl cursor-pointer transition-colors"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
};
