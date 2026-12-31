import React, { useEffect, useState } from 'react';
import { Columns2, Heart, MessageSquare, Trash2, Upload, X } from 'lucide-react';
import { STYLE_BLOCKS_BY_ID } from '../data/blocks';
import {
  AiCreationsState,
  AppearanceMode,
  AssistantMessage,
  ColorFocusState,
  DemoTemplateId,
  SavedMix,
} from '../types/style';
import { buildLocalMixNameSuggestion } from '../utils/chatHistory';
import { DemoPreview } from './DemoPreview';

interface FavoritesModalProps {
  open: boolean;
  onClose: () => void;
  favorites: SavedMix[];
  currentActiveIds: string[];
  currentColorFocus: ColorFocusState;
  currentTemplateId: DemoTemplateId;
  currentAppearance: AppearanceMode;
  currentChatMessages?: AssistantMessage[];
  currentAiCreations?: AiCreationsState;
  currentUseCustomLayout?: boolean;
  currentUseFreeCanvas?: boolean;
  onSaveFavorite: (name: string) => void;
  onLoadFavorite: (mix: SavedMix) => void;
  onContinueChat?: (mix: SavedMix) => void;
  onDeleteFavorite: (id: string) => void;
  allowCompare?: boolean;
}

/**
 * Favoriten-Verwaltung & Nebeneinander-Vergleich (2 Favoriten live im Split-View).
 * Alle Einträge werden lokal im Browser (localStorage) gespeichert.
 */
export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  open,
  onClose,
  favorites,
  currentActiveIds,
  currentColorFocus,
  currentTemplateId,
  currentAppearance,
  currentChatMessages = [],
  currentAiCreations,
  currentUseCustomLayout = false,
  currentUseFreeCanvas = false,
  onSaveFavorite,
  onLoadFavorite,
  onContinueChat,
  onDeleteFavorite,
  allowCompare = true,
}) => {
  const [nameInput, setNameInput] = useState('');
  const [errorText, setErrorText] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [nameSourceNote, setNameSourceNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorText('');
    const localSuggestion = buildLocalMixNameSuggestion({
      activeIds: currentActiveIds,
      colorFocus: currentColorFocus,
      templateId: currentTemplateId,
      appearance: currentAppearance,
      messages: currentChatMessages,
      aiCreations: currentAiCreations,
    });
    setNameInput(localSuggestion);
    setNameSourceNote(
      currentAiCreations?.topic || currentChatMessages.length > 0
        ? 'Name aus dem KI-Gespräch vorgeschlagen'
        : 'Automatischer Namensvorschlag',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName = buildLocalMixNameSuggestion({
      activeIds: currentActiveIds,
      colorFocus: currentColorFocus,
      templateId: currentTemplateId,
      appearance: currentAppearance,
      messages: currentChatMessages,
      aiCreations: currentAiCreations,
    });
    const finalName = nameInput.trim() || fallbackName;
    if (!finalName) {
      setErrorText('Bitte gib deinem Mix einen kurzen Namen.');
      return;
    }
    setErrorText('');
    onSaveFavorite(finalName);
    setNameInput(finalName);
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const leftMix = favorites.find((f) => f.id === compareIds[0]);
  const rightMix = favorites.find((f) => f.id === compareIds[1]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Favoriten und Vergleich"
    >
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-[0_24px_60px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.65)] w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Kopfzeile */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200/80 dark:border-white/10">
          <div>
            <h2 className="font-display-ui font-bold text-lg text-[#0f172a] dark:text-[#f8fafc]">
              {showCompare ? 'Favoriten im Vergleich' : 'Gespeicherte Favoriten'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-0.5">
              Speichere beliebig viele Mixes lokal im Browser und vergleiche zwei direkt nebeneinander.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {allowCompare && favorites.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  if (!showCompare && compareIds.length < 2) {
                    setCompareIds([favorites[0].id, favorites[1].id]);
                  }
                  setShowCompare((s) => !s);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                  showCompare
                    ? 'sm-rgb-btn-primary border-transparent'
                    : 'bg-white/80 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] border-slate-200/80 dark:border-white/15 hover:border-cyan-500/60 dark:hover:border-cyan-400/60'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                {showCompare ? 'Zur Liste' : '2 vergleichen'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Dialog schließen"
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 dark:text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Aktuellen Mix speichern */}
        {!showCompare && (
          <form onSubmit={handleSave} className="px-5 py-3.5 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-slate-950/45">
            <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
              <div className="flex-1 flex items-center gap-1.5">
                <label htmlFor="favorite-name-input" className="sr-only">
                  Name für den aktuellen Mix
                </label>
                <input
                  id="favorite-name-input"
                  data-testid="favorite-name-input"
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (errorText) setErrorText('');
                  }}
                  placeholder="z. B. Trampolin-Liquid-Glass oder Clean Dark"
                  className="w-full h-9 px-3 text-sm rounded-xl border border-slate-200/90 dark:border-white/15 bg-white dark:bg-slate-900/90 text-[#0f172a] dark:text-[#f8fafc] placeholder:text-slate-400 dark:placeholder:text-[#94a3b8] focus:border-cyan-500 dark:focus:border-cyan-400 outline-none"
                />
              </div>
              <button
                type="submit"
                data-testid="save-favorite-submit-btn"
                className="sm-rgb-btn-primary inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
              >
                <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                Aktuellen Mix speichern ({currentActiveIds.length})
              </button>
            </div>
            {errorText && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1.5 font-medium">{errorText}</p>}
            <p className="text-[11px] text-slate-600 dark:text-[#94a3b8] mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                Darstellung: {currentAppearance === 'dark' ? 'Dunkel' : 'Hell'}
                {currentColorFocus.enabled
                  ? ` · Grundfarbe: ${currentColorFocus.name} (${currentColorFocus.strength} % Fokus)`
                  : ''}
              </span>
              {currentChatMessages.length > 0 && (
                <span className="text-violet-700 dark:text-violet-300 font-medium">
                  · KI-Chat ({currentChatMessages.length}) wird mitgespeichert
                </span>
              )}
              {nameSourceNote && (
                <span className="text-slate-500 dark:text-slate-400">· {nameSourceNote}</span>
              )}
            </p>
            {(currentUseFreeCanvas || currentUseCustomLayout) && (
              <p className="text-[10.5px] text-fuchsia-700 dark:text-fuchsia-300 mt-0.5">
                {currentUseFreeCanvas
                  ? 'Aktive freie KI-Leinwand wird ebenfalls im Favoriten gesichert.'
                  : 'Aktiver KI-Aufbau wird ebenfalls im Favoriten gesichert.'}
              </p>
            )}
          </form>
        )}

        {/* Inhalt */}
        <div className="flex-1 overflow-y-auto p-5 sm-scroll">
          {allowCompare && showCompare && leftMix && rightMix ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { mix: leftMix, slot: 0 },
                  { mix: rightMix, slot: 1 },
                ].map(({ mix, slot }) => (
                  <div key={slot} className="border border-slate-200/80 dark:border-white/10 rounded-2xl overflow-hidden bg-slate-50/75 dark:bg-slate-950/50 flex flex-col">
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-white/80 dark:bg-slate-900/75 border-b border-slate-200/80 dark:border-white/10">
                      <select
                        aria-label={`Vergleich ${slot === 0 ? 'links' : 'rechts'}`}
                        value={mix.id}
                        onChange={(e) => {
                          const next = [...compareIds];
                          next[slot] = e.target.value;
                          setCompareIds(next);
                        }}
                        className="text-xs font-semibold text-[#0f172a] dark:text-[#f8fafc] bg-transparent outline-none cursor-pointer"
                      >
                        {favorites.map((fav) => (
                          <option key={fav.id} value={fav.id} className="bg-white dark:bg-slate-900 text-[#0f172a] dark:text-[#f8fafc]">
                            {fav.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          onLoadFavorite(mix);
                          onClose();
                        }}
                        className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Übernehmen
                      </button>
                    </div>
                    <div className="p-3">
                      <DemoPreview
                        activeIds={mix.activeIds}
                        colorFocus={mix.colorFocus}
                        templateId={currentTemplateId}
                        appearance={mix.appearance ?? 'light'}
                        compact
                      />
                    </div>
                    <div className="px-3 pb-3 text-[11px] text-slate-600 dark:text-[#94a3b8] space-y-1">
                      <div>
                        <span className="font-semibold text-[#0f172a] dark:text-[#f8fafc]">Darstellung:</span>{' '}
                        {mix.appearance === 'dark' ? 'Dunkel' : 'Hell'}
                      </div>
                      <div>
                        <span className="font-semibold text-[#0f172a] dark:text-[#f8fafc]">Grundfarbe:</span>{' '}
                        {mix.colorFocus.enabled
                          ? `${mix.colorFocus.name} (${mix.colorFocus.strength} %)`
                          : 'Aus (freies Spektrum)'}
                      </div>
                      <div>
                        <span className="font-semibold text-[#0f172a] dark:text-[#f8fafc]">Bausteine ({mix.activeIds.length}):</span>{' '}
                        {mix.activeIds
                          .map((id) => STYLE_BLOCKS_BY_ID[id]?.name)
                          .filter(Boolean)
                          .join(' · ') || 'Basis-Ansicht'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : favorites.length === 0 ? (
            <div className="text-center py-14 px-4">
              <p className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">Noch keine Favoriten gespeichert</p>
              <p className="text-xs text-slate-600 dark:text-[#94a3b8] mt-1 max-w-sm mx-auto">
                Gib oben einen Namen ein und speichere deinen ersten Mix – so kannst du später verschiedene Ideen direkt vergleichen.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {favorites.map((mix) => {
                const isSelectedForCompare = compareIds.includes(mix.id);
                return (
                  <div
                    key={mix.id}
                    className={`border rounded-2xl overflow-hidden bg-slate-50/75 dark:bg-slate-950/50 transition-all ${
                      isSelectedForCompare ? 'sm-cockpit-card-active' : 'border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    <div className="p-3 pb-0">
                      <DemoPreview
                        activeIds={mix.activeIds}
                        colorFocus={mix.colorFocus}
                        templateId={mix.templateId}
                        appearance={mix.appearance ?? 'light'}
                        aiCreations={mix.aiCreations}
                        useCustomLayout={mix.useCustomLayout}
                        useFreeCanvas={mix.useFreeCanvas}
                        compact
                      />
                    </div>
                    <div className="p-3.5 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="font-semibold text-sm text-[#0f172a] dark:text-[#f8fafc] truncate">{mix.name}</h3>
                            {mix.chatMessages && mix.chatMessages.length > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/30 text-[10px] font-semibold text-violet-700 dark:text-violet-300 shrink-0">
                                <MessageSquare className="w-2.5 h-2.5" aria-hidden="true" />
                                {mix.chatMessages.length}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-[#94a3b8] mt-0.5">
                            {mix.appearance === 'dark' ? 'Dunkel' : 'Hell'} · {mix.activeIds.length} Bausteine ·{' '}
                            {mix.colorFocus.enabled
                              ? `${mix.colorFocus.name} ${mix.colorFocus.strength} %`
                              : 'Freies Farbspektrum'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteFavorite(mix.id)}
                          aria-label={`Favorit ${mix.name} löschen`}
                          className="p-1.5 text-slate-500 dark:text-[#94a3b8] hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadFavorite(mix);
                            onClose();
                          }}
                          className="sm-rgb-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          Laden
                        </button>
                        {mix.chatMessages && mix.chatMessages.length > 0 && onContinueChat && (
                          <button
                            type="button"
                            onClick={() => {
                              onContinueChat(mix);
                              onClose();
                            }}
                            data-testid="favorite-continue-chat-btn"
                            className="inline-flex items-center gap-1 py-1.5 px-3 text-xs font-semibold rounded-xl border border-violet-500/35 bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 cursor-pointer whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            Chat fortsetzen
                          </button>
                        )}
                        {allowCompare && favorites.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => toggleCompare(mix.id)}
                            aria-pressed={isSelectedForCompare}
                            className={`py-1.5 px-3 text-xs font-medium rounded-xl border cursor-pointer whitespace-nowrap transition-all ${
                              isSelectedForCompare
                                ? 'border-cyan-500/70 dark:border-cyan-400/70 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                                : 'border-slate-200/80 dark:border-white/15 bg-white/80 dark:bg-slate-800/75 text-[#0f172a] dark:text-[#f8fafc] hover:border-cyan-500/50 dark:hover:border-cyan-400/50'
                            }`}
                          >
                            {isSelectedForCompare ? 'Ausgewählt' : 'Zum Vergleich'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
