import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';
import { DEMO_TEMPLATES } from '../data/templates';
import { AppearanceMode, ColorFocusState, DemoTemplateId, DeviceMode } from '../types/style';
import { composeMixStyles } from '../utils/styleEngine';
import { StickerLayer } from './StickerLayer';

interface DemoPreviewProps {
  activeIds: string[];
  colorFocus: ColorFocusState;
  templateId: DemoTemplateId;
  deviceMode?: DeviceMode;
  appearance?: AppearanceMode;
  compact?: boolean;
}

/**
 * Realistische, interaktive Live-Demo-Webseite.
 * Reagiert sofort auf jeden einzelnen Baustein, die Grundfarbe und die Gerätegröße.
 */
export const DemoPreview: React.FC<DemoPreviewProps> = ({
  activeIds,
  colorFocus,
  templateId,
  deviceMode = 'desktop',
  appearance = 'light',
  compact = false,
}) => {
  const template = DEMO_TEMPLATES[templateId];
  const composed = composeMixStyles(activeIds, colorFocus, undefined, appearance);

  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !emailInput.trim()) {
      setFormError('Bitte Name und E-Mail-Adresse ausfüllen.');
      return;
    }
    setFormError('');
    setSubmitted(true);
  };

  const frameWidthClass = compact
    ? 'w-full'
    : deviceMode === 'mobile'
      ? 'max-w-[390px] mx-auto'
      : deviceMode === 'tablet'
        ? 'max-w-[768px] mx-auto'
        : 'w-full';

  const isNarrow = compact || deviceMode === 'mobile';
  const isMedium = deviceMode === 'tablet';

  return (
    <div
      className={`${frameWidthClass} transition-all duration-300`}
      data-testid={compact ? 'demo-preview-compact' : 'demo-preview-frame'}
      data-device={deviceMode}
    >
      <div
        className={`${composed.classNames.join(' ')} rounded-2xl border border-black/10 dark:border-white/15 shadow-sm`}
        style={composed.cssVars as React.CSSProperties}
        data-testid={compact ? undefined : 'demo-preview-canvas'}
        data-appearance={appearance}
        data-active-count={activeIds.length}
        data-color-focus={colorFocus.enabled ? `${colorFocus.name}:${colorFocus.strength}` : 'off'}
      >
        {/* Ebene 0: Muster & Licht-Atmosphären */}
        <div className="sm-bg-layer" aria-hidden="true" />
        <div className="sm-fx-layer" aria-hidden="true" />

        {/* Ebene 1: Frei verstreute Themen-Sticker */}
        <StickerLayer stickerSetIds={composed.stickerSetIds} compact={compact} />

        {/* Ebene 2: Demo-Webseite */}
        <div className={`sm-preview-inner ${compact ? 'text-[11px] !p-3.5 !gap-3' : ''}`}>
          {/* Navigation */}
          <nav className="sm-nav" aria-label="Demo-Navigation">
            <span className={`sm-brand ${compact ? '!text-xs' : ''}`}>{template.brand}</span>
            {!isNarrow && (
              <div className="hidden sm:flex items-center gap-5 text-xs font-medium sm-muted">
                {template.navLinks.map((link) => (
                  <span key={link} className="whitespace-nowrap">
                    {link}
                  </span>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className={`sm-btn-primary ${compact ? '!text-[10px] !py-1 !px-2.5' : 'text-xs !py-1.5 !px-3.5'}`}
            >
              {template.navCta}
            </button>
          </nav>

          {/* Hero-Bereich */}
          <section className="sm-hero flex flex-col gap-3 py-2">
            <span className={`sm-badge ${compact ? '!text-[10px] !py-0.5 !px-2' : ''}`}>{template.badge}</span>
            <h2
              className={`sm-headline max-w-2xl ${
                compact ? 'text-base' : isNarrow ? 'text-2xl' : isMedium ? 'text-3xl' : 'text-4xl'
              }`}
            >
              {template.headline}
            </h2>
            <p className={`sm-subline max-w-xl ${compact ? 'text-[11px] line-clamp-2' : 'text-sm sm:text-base'}`}>
              {template.subline}
            </p>
            <div className="sm-hero-actions flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                className={`sm-btn-primary ${compact ? '!text-[10px] !py-1.5 !px-3' : 'text-sm'}`}
              >
                {template.primaryBtn}
              </button>
              <button
                type="button"
                className={`sm-btn-secondary ${compact ? '!text-[10px] !py-1.5 !px-3' : 'text-sm'}`}
              >
                {template.secondaryBtn}
              </button>
            </div>
          </section>

          {/* Info-Box */}
          {!compact && (
            <div className="sm-card flex items-start gap-3">
              <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold text-sm">{template.infoTitle}</p>
                <p className="sm-muted text-xs sm:text-sm mt-0.5 leading-relaxed">{template.infoBody}</p>
              </div>
            </div>
          )}

          {/* Karten-Grid */}
          <section
            className={`sm-card-grid grid gap-3.5 ${
              isNarrow ? 'grid-cols-1' : isMedium ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {(compact ? template.cards.slice(0, 2) : template.cards).map((card) => (
              <article key={card.title} className="sm-card flex flex-col justify-between gap-2.5">
                <div className="space-y-1.5">
                  <div className={`sm-muted font-medium ${compact ? 'text-[9px]' : 'text-[11px]'}`}>
                    {card.kicker}
                  </div>
                  <h3
                    className={`sm-card-title font-bold leading-snug ${compact ? 'text-xs' : 'text-base'}`}
                    style={{ fontFamily: 'var(--sm-font-display)' }}
                  >
                    {card.title}
                  </h3>
                  <p className={`sm-muted leading-relaxed ${compact ? 'text-[10px] line-clamp-2' : 'text-xs sm:text-sm'}`}>
                    {card.text}
                  </p>
                </div>
                <div className={`sm-muted font-medium pt-1 ${compact ? 'text-[9px]' : 'text-xs'}`}>
                  {card.meta}
                </div>
              </article>
            ))}
          </section>

          {/* Statistik- / Fakten-Leiste */}
          <section
            className={`sm-stats-bar sm-card grid gap-3 ${
              isNarrow ? 'grid-cols-2' : 'grid-cols-4'
            }`}
          >
            {template.stats.map((stat) => (
              <div key={stat.label} className="flex flex-col">
                <span className={`sm-stat-value ${compact ? 'text-sm' : 'text-xl sm:text-2xl'}`}>
                  {stat.value}
                </span>
                <span className={`sm-muted ${compact ? 'text-[9px]' : 'text-xs'}`}>{stat.label}</span>
              </div>
            ))}
          </section>

          {/* Kleines Demo-Formular */}
          {!compact && (
            <section className="sm-card">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                <div className="md:col-span-2">
                  <h3
                    className="font-bold text-base"
                    style={{ fontFamily: 'var(--sm-font-display)' }}
                  >
                    {template.formTitle}
                  </h3>
                  <p className="sm-muted text-xs mt-1 leading-relaxed">{template.formSubtitle}</p>
                </div>
                {submitted ? (
                  <div className="md:col-span-3 flex items-center gap-2 text-xs sm:text-sm font-medium p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10">
                    <Check
                      className={`w-4 h-4 shrink-0 ${appearance === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}
                      aria-hidden="true"
                    />
                    <span>{template.formSuccess}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setNameInput('');
                        setEmailInput('');
                      }}
                      className="ml-auto underline text-xs whitespace-nowrap"
                    >
                      Neu
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end" noValidate>
                    <div>
                      <label htmlFor={`demo-name-${template.id}`} className="block text-[11px] font-medium mb-1">
                        {template.formFieldLabel}
                      </label>
                      <input
                        id={`demo-name-${template.id}`}
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder={template.formPlaceholder}
                        className="sm-input"
                      />
                    </div>
                    <div>
                      <label htmlFor={`demo-email-${template.id}`} className="block text-[11px] font-medium mb-1">
                        {template.formEmailLabel}
                      </label>
                      <input
                        id={`demo-email-${template.id}`}
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="name@beispiel.de"
                        className="sm-input"
                      />
                    </div>
                    <button type="submit" className="sm-btn-primary text-xs sm:text-sm h-[38px]">
                      {template.formSubmit}
                    </button>
                    {formError && (
                      <p className={`sm:col-span-3 text-xs font-medium ${appearance === 'dark' ? 'text-rose-400' : 'text-rose-600'}`}>
                        {formError}
                      </p>
                    )}
                  </form>
                )}
              </div>
            </section>
          )}

          {/* Footer */}
          <footer className="sm-footer flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>{template.footerNote}</span>
            {!compact && (
              <div className="flex items-center gap-4">
                {template.footerLinks.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
};
