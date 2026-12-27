import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  Settings,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { STYLE_BLOCKS } from '../data/blocks';
import { MEDIUM_MODE_IDS } from '../data/mediumMode';
import { SIMPLE_MODE_IDS } from '../data/simpleMode';
import { AppearanceMode, ExperienceMode } from '../types/style';
import { maskApiKeyPreview } from '../utils/aiRecommend';

export const DEPLOY_WORKFLOW_URL =
  'https://github.com/belalangkamp-ops/StilMixer---Design-Finder/actions/workflows/deploy.yml';

const GOOGLE_AI_STUDIO_KEY_URL = 'https://aistudio.google.com/apikey';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  appearance: AppearanceMode;
  onChangeAppearance: (next: AppearanceMode) => void;
  previewAppearance: AppearanceMode;
  onChangePreviewAppearance: (next: AppearanceMode) => void;
  mode: ExperienceMode;
  onSelectMode: (next: ExperienceMode) => void;
  userApiKey: string;
  onSaveUserApiKey: (nextKey: string) => void;
  onClearUserApiKey: () => void;
  hasServerKey: boolean;
  focusSection?: 'api-key' | null;
}

/**
 * Einstellungs-Dialog im RGB-Cockpit-Look:
 * - App-Oberfläche (Seitenleiste & Rahmen) + Demo-Webseite (Vorschau) getrennt
 * - Ansichtsmodus (Einfach / Mittel / Erweitert)
 * - Eigener Gemini API-Key (lokal im Browser gespeichert, damit der KI-Assistent auch auf GitHub Pages läuft)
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
  userApiKey,
  onSaveUserApiKey,
  onClearUserApiKey,
  hasServerKey,
  focusSection = null,
}) => {
  const [keyDraft, setKeyDraft] = useState(userApiKey);
  const [showKey, setShowKey] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [highlightApiKey, setHighlightApiKey] = useState(false);
  const apiKeyRowRef = useRef<HTMLDivElement | null>(null);
  const apiKeyInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setKeyDraft(userApiKey);
      setShowKey(false);
      setJustSaved(false);
    }
  }, [open, userApiKey]);

  useEffect(() => {
    if (!open || focusSection !== 'api-key') return;
    setHighlightApiKey(true);
    const scrollTimer = window.setTimeout(() => {
      apiKeyRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      apiKeyInputRef.current?.focus();
    }, 60);
    const clearTimer = window.setTimeout(() => setHighlightApiKey(false), 2400);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [open, focusSection]);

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
  const trimmedDraft = keyDraft.trim();
  const hasUserKey = userApiKey.trim().length > 0;
  const isDraftUnchanged = trimmedDraft === userApiKey.trim();

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUserApiKey(trimmedDraft);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2200);
  };

  const handleDeleteKey = () => {
    onClearUserApiKey();
    setKeyDraft('');
    setShowKey(false);
    setJustSaved(false);
  };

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
                Darstellung, Arbeitsmodus, API-Key und Deploy-Status im Überblick.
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

          {/* Eigener Gemini API-Key (für GitHub Pages & eigene Nutzung) */}
          <div
            ref={apiKeyRowRef}
            data-testid="settings-api-key-section"
            className={`py-4 -mx-2 px-2 rounded-xl transition-all ${
              highlightApiKey
                ? 'bg-cyan-500/10 ring-2 ring-cyan-500/60 dark:ring-cyan-400/60'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <KeyRound className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                    Eigener Gemini API-Key
                  </h3>
                  {hasUserKey ? (
                    <span
                      data-testid="api-key-status-badge"
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 whitespace-nowrap"
                    >
                      Eigener Key aktiv ({maskApiKeyPreview(userApiKey)})
                    </span>
                  ) : hasServerKey ? (
                    <span
                      data-testid="api-key-status-badge"
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25 whitespace-nowrap"
                    >
                      Server-Key aktiv
                    </span>
                  ) : (
                    <span
                      data-testid="api-key-status-badge"
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25 whitespace-nowrap"
                    >
                      Kein Key hinterlegt
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-1 leading-relaxed">
                  Damit der KI-Assistent auch auf GitHub Pages (ohne eigenen Server) funktioniert, kannst du hier deinen eigenen Gemini API-Key eintragen. Er wird ausschließlich lokal in diesem Browser gespeichert.
                </p>
              </div>
              <a
                href={GOOGLE_AI_STUDIO_KEY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0 mt-0.5"
              >
                Key erstellen
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>

            <form onSubmit={handleSaveKey} className="mt-3 flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <input
                  ref={apiKeyInputRef}
                  type={showKey ? 'text' : 'password'}
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  placeholder="Gemini API-Key einfügen …"
                  aria-label="Eigener Gemini API-Key"
                  autoComplete="off"
                  spellCheck={false}
                  data-testid="settings-api-key-input"
                  className="w-full h-9 pl-3 pr-9 text-xs font-mono-ui rounded-xl border border-slate-200/90 dark:border-white/15 bg-white/90 dark:bg-slate-950/80 text-[#0f172a] dark:text-[#f8fafc] placeholder:text-slate-400 dark:placeholder:text-[#94a3b8] focus:border-cyan-500 dark:focus:border-cyan-400 outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? 'API-Key verbergen' : 'API-Key anzeigen'}
                  title={showKey ? 'Verbergen' : 'Anzeigen'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  {showKey ? (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="submit"
                  disabled={!trimmedDraft || (isDraftUnchanged && !justSaved)}
                  data-testid="settings-api-key-save-btn"
                  className="sm-rgb-btn-primary h-9 px-3.5 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
                >
                  {justSaved ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Gespeichert!
                    </>
                  ) : (
                    'Key speichern'
                  )}
                </button>

                {hasUserKey && (
                  <button
                    type="button"
                    onClick={handleDeleteKey}
                    aria-label="Gespeicherten API-Key entfernen"
                    title="API-Key entfernen"
                    data-testid="settings-api-key-delete-btn"
                    className="h-9 px-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Löschen</span>
                  </button>
                )}
              </div>
            </form>

            <p className="text-[10.5px] text-slate-500 dark:text-[#94a3b8] mt-2 leading-relaxed">
              Hinweis: Nutze im Browser am besten einen eingeschränkten API-Key (z. B. mit Domain-Beschränkung auf deine GitHub-Pages-URL in Google AI Studio).
            </p>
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
