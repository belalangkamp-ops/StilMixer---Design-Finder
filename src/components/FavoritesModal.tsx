import React, { useState } from 'react';
import { Columns2, Heart, Trash2, Upload, X } from 'lucide-react';
import { STYLE_BLOCKS_BY_ID } from '../data/blocks';
import { AppearanceMode, ColorFocusState, DemoTemplateId, SavedMix } from '../types/style';
import { DemoPreview } from './DemoPreview';

interface FavoritesModalProps {
  open: boolean;
  onClose: () => void;
  favorites: SavedMix[];
  currentActiveIds: string[];
  currentColorFocus: ColorFocusState;
  currentTemplateId: DemoTemplateId;
  currentAppearance: AppearanceMode;
  onSaveFavorite: (name: string) => void;
  onLoadFavorite: (mix: SavedMix) => void;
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
  onSaveFavorite,
  onLoadFavorite,
  onDeleteFavorite,
  allowCompare = true,
}) => {
  const [nameInput, setNameInput] = useState('');
  const [errorText, setErrorText] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setErrorText('Bitte gib deinem Mix einen kurzen Namen.');
      return;
    }
    setErrorText('');
    onSaveFavorite(trimmed);
    setNameInput('');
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
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Favoriten und Vergleich"
    >
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#E5E7EB] dark:border-[#1F2937] shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Kopfzeile */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E5E7EB] dark:border-[#1F2937]">
          <div>
            <h2 className="font-display-ui font-bold text-lg text-[#111827] dark:text-[#F1F5F9]">
              {showCompare ? 'Favoriten im Vergleich' : 'Gespeicherte Favoriten'}
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-0.5">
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  showCompare
                    ? 'bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] border-[#111827] dark:border-[#F1F5F9]'
                    : 'bg-white dark:bg-[#1E293B] text-[#111827] dark:text-[#F1F5F9] border-[#D1D5DB] dark:border-[#334155] hover:bg-[#F9FAFB] dark:hover:bg-[#334155]'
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
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9] hover:bg-[#F3F4F6] dark:hover:bg-[#1F2937] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Aktuellen Mix speichern */}
        {!showCompare && (
          <form onSubmit={handleSave} className="px-5 py-3.5 border-b border-[#E5E7EB] dark:border-[#1F2937] bg-[#FAFAFB] dark:bg-[#0F172A]">
            <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
              <div className="flex-1">
                <label htmlFor="favorite-name-input" className="sr-only">
                  Name für den aktuellen Mix
                </label>
                <input
                  id="favorite-name-input"
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (errorText) setErrorText('');
                  }}
                  placeholder="z. B. Trampolin-Liquid-Glass oder Clean Dark"
                  className="w-full h-9 px-3 text-sm rounded-lg border border-[#D1D5DB] dark:border-[#374151] bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#9CA3AF] dark:placeholder:text-[#64748B] focus:border-[#111827] dark:focus:border-[#60A5FA] outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:bg-[#1F2937] dark:hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                Aktuellen Mix speichern ({currentActiveIds.length})
              </button>
            </div>
            {errorText && <p className="text-xs text-rose-600 dark:text-rose-400 mt-1.5 font-medium">{errorText}</p>}
            <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] mt-1.5">
              Darstellung: {currentAppearance === 'dark' ? 'Dunkel' : 'Hell'}
              {currentColorFocus.enabled
                ? ` · Grundfarbe: ${currentColorFocus.name} (${currentColorFocus.strength} % Fokus)`
                : ''}
            </p>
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
                  <div key={slot} className="border border-[#E5E7EB] dark:border-[#1F2937] rounded-xl overflow-hidden bg-[#F9FAFB] dark:bg-[#0F172A] flex flex-col">
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-[#1F2937]">
                      <select
                        aria-label={`Vergleich ${slot === 0 ? 'links' : 'rechts'}`}
                        value={mix.id}
                        onChange={(e) => {
                          const next = [...compareIds];
                          next[slot] = e.target.value;
                          setCompareIds(next);
                        }}
                        className="text-xs font-semibold text-[#111827] dark:text-[#F1F5F9] bg-transparent outline-none cursor-pointer"
                      >
                        {favorites.map((fav) => (
                          <option key={fav.id} value={fav.id} className="bg-white dark:bg-[#111827] text-[#111827] dark:text-[#F1F5F9]">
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
                        className="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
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
                    <div className="px-3 pb-3 text-[11px] text-[#4B5563] dark:text-[#CBD5E1] space-y-1">
                      <div>
                        <span className="font-semibold">Darstellung:</span>{' '}
                        {mix.appearance === 'dark' ? 'Dunkel' : 'Hell'}
                      </div>
                      <div>
                        <span className="font-semibold">Grundfarbe:</span>{' '}
                        {mix.colorFocus.enabled
                          ? `${mix.colorFocus.name} (${mix.colorFocus.strength} %)`
                          : 'Aus (freies Spektrum)'}
                      </div>
                      <div>
                        <span className="font-semibold">Bausteine ({mix.activeIds.length}):</span>{' '}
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
              <p className="text-sm font-semibold text-[#111827] dark:text-[#F1F5F9]">Noch keine Favoriten gespeichert</p>
              <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1 max-w-sm mx-auto">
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
                    className={`border rounded-xl overflow-hidden bg-[#FAFAFB] dark:bg-[#0F172A] transition-colors ${
                      isSelectedForCompare ? 'border-[#2563EB] dark:border-[#60A5FA]' : 'border-[#E5E7EB] dark:border-[#1F2937]'
                    }`}
                  >
                    <div className="p-3 pb-0">
                      <DemoPreview
                        activeIds={mix.activeIds}
                        colorFocus={mix.colorFocus}
                        templateId={mix.templateId}
                        appearance={mix.appearance ?? 'light'}
                        compact
                      />
                    </div>
                    <div className="p-3.5 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-sm text-[#111827] dark:text-[#F1F5F9] truncate">{mix.name}</h3>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#94A3B8] mt-0.5">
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
                          className="p-1.5 text-[#6B7280] dark:text-[#94A3B8] hover:text-rose-600 dark:hover:text-rose-400 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadFavorite(mix);
                            onClose();
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold rounded-lg bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] hover:bg-[#1F2937] dark:hover:bg-white cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          Laden
                        </button>
                        {allowCompare && favorites.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => toggleCompare(mix.id)}
                            aria-pressed={isSelectedForCompare}
                            className={`py-1.5 px-3 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap ${
                              isSelectedForCompare
                                ? 'border-[#2563EB] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 text-[#1D4ED8] dark:text-[#BFDBFE]'
                                : 'border-[#D1D5DB] dark:border-[#334155] bg-white dark:bg-[#111827] text-[#374151] dark:text-[#CBD5E1] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B]'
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
