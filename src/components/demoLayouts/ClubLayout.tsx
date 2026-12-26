import React from 'react';
import { CalendarDays, Clock, MapPin, Trophy, Users } from 'lucide-react';
import { DemoFormFields, DemoLayoutProps } from './shared';

/**
 * Architektur: Sportverein / Event-Banner + Kennzahlen-Leiste + tabellarischer Trainingsplan.
 */
export const ClubLayout: React.FC<DemoLayoutProps> = ({
  template,
  appearance,
  compact,
  isNarrow,
  isMedium,
  form,
}) => {
  const dayBadges = ['DI · DO', 'MO · MI · FR', 'MI ABEND'];
  const hallLabels = ['Halle A · Feld 1–2', 'Halle A · Gerätebahn', 'Halle B · Offen'];

  if (compact) {
    return (
      <div className="sm-preview-inner text-[11px] !p-3 !gap-2" data-layout="club">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b" style={{ borderColor: 'var(--sm-border)' }}>
          <span className="sm-brand !text-xs flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
            {template.brand}
          </span>
          <span className="sm-badge !text-[9px] !py-0.5 !px-1.5">SA 10:00</span>
        </div>
        <h2 className="sm-headline text-sm leading-tight">{template.headline}</h2>
        <div className="grid grid-cols-4 gap-1 py-1.5 border-y text-center" style={{ borderColor: 'var(--sm-border)' }}>
          {template.stats.map((s) => (
            <div key={s.label}>
              <div className="sm-stat-value text-xs">{s.value}</div>
              <div className="sm-muted text-[8px] truncate">{s.label}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          {template.cards.slice(0, 2).map((card, i) => (
            <div key={card.title} className="sm-card !p-1.5 flex items-center justify-between gap-2">
              <span className="font-bold text-[10px] truncate">{card.title}</span>
              <span className="sm-muted text-[9px] whitespace-nowrap font-mono-ui">{dayBadges[i]}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="sm-preview-inner" data-layout="club">
      {/* Sportliche Navigation mit Vereins-Wappen */}
      <nav className="sm-nav" aria-label="Demo-Navigation">
        <span className="sm-brand flex items-center gap-2">
          <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
            <path
              d="M18 2 L32 8 V19 C32 26.5 25.5 31.8 18 34 C10.5 31.8 4 26.5 4 19 V8 Z"
              style={{ fill: 'var(--sm-accent)' }}
            />
            <path
              d="M11 22 L18 11 L25 22 M14 22 H22"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              style={{ stroke: 'var(--sm-accent-text)' }}
            />
          </svg>
          {template.brand}
        </span>
        {!isNarrow && (
          <div className="hidden sm:flex items-center gap-5 text-xs font-semibold uppercase tracking-wider sm-muted">
            {template.navLinks.map((link) => (
              <span key={link} className="whitespace-nowrap">
                {link}
              </span>
            ))}
          </div>
        )}
        <button type="button" onClick={form.resetForm} className="sm-btn-primary text-xs !py-1.5 !px-3.5">
          {template.navCta}
        </button>
      </nav>

      {/* Split-Hero mit großem Event-Ticket rechts */}
      <section className={`grid gap-4 items-stretch min-w-0 ${isNarrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[1.35fr_0.85fr]'}`}>
        <div className="sm-hero flex flex-col justify-center gap-3 py-2 min-w-0">
          <span className="sm-badge">{template.badge}</span>
          <h2 className={`sm-headline break-words ${isNarrow ? 'text-2xl' : isMedium ? 'text-3xl' : 'text-4xl'}`}>
            {template.headline}
          </h2>
          <p className="sm-subline text-sm max-w-xl">{template.subline}</p>
          <div className="sm-hero-actions flex flex-wrap items-center gap-2.5 pt-1">
            <button type="button" className="sm-btn-primary text-sm">
              {template.primaryBtn}
            </button>
            <button type="button" className="sm-btn-secondary text-sm">
              {template.secondaryBtn}
            </button>
          </div>
        </div>

        {/* Termin-/Vereinstag-Ticketkarte */}
        <aside className="sm-card flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--sm-accent)' }}>
                {template.infoTitle}
              </div>
              <div className="sm-stat-value text-2xl sm:text-3xl mt-1 leading-none">SA · 10:00</div>
              <div className="sm-muted text-xs mt-1">Tag der offenen Halle</div>
            </div>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--sm-accent-soft)', color: 'var(--sm-accent)' }}
              aria-hidden="true"
            >
              <CalendarDays className="w-5 h-5" />
            </div>
          </div>
          <p className="sm-muted text-xs leading-relaxed">{template.infoBody}</p>
          <div
            className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 border-t text-xs font-medium"
            style={{ borderColor: 'var(--sm-border)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
              Sporthalle Nord
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
              Alle Altersklassen
            </span>
          </div>
        </aside>
      </section>

      {/* Horizontales Kennzahlen-Band mit feinen Trennlinien */}
      <section
        className={`sm-stats-bar grid gap-4 py-4 border-y ${
          isNarrow ? 'grid-cols-2' : 'grid-cols-4'
        }`}
        style={{ borderColor: 'var(--sm-border)' }}
      >
        {template.stats.map((stat, idx) => (
          <div
            key={stat.label}
            className={`flex flex-col ${
              !isNarrow && idx > 0 ? 'sm:border-l sm:pl-4' : ''
            }`}
            style={{ borderColor: 'var(--sm-border)' }}
          >
            <span className="sm-stat-value text-2xl sm:text-3xl leading-none">{stat.value}</span>
            <span className="sm-muted text-xs mt-1">{stat.label}</span>
          </div>
        ))}
      </section>

      {/* Strukturierter Trainingsplan als Zeilen-Liste (keine 3-Spalten-Karten!) */}
      <section className="space-y-2.5">
        <div className="flex items-end justify-between gap-2 flex-wrap px-0.5">
          <div>
            <h3 className="font-bold text-lg" style={{ fontFamily: 'var(--sm-font-display)' }}>
              Wöchentlicher Trainingsplan
            </h3>
            <p className="sm-muted text-xs">Feste Zeiten · Einstieg nach kurzer Anmeldung jederzeit möglich</p>
          </div>
          <span className="text-xs font-semibold inline-flex items-center gap-1" style={{ color: 'var(--sm-accent)' }}>
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            Saison 2026
          </span>
        </div>

        <div className="sm-card-grid flex flex-col gap-2.5">
          {template.cards.map((card, idx) => (
            <article
              key={card.title}
              className={`sm-card grid gap-3 items-center min-w-0 ${
                isNarrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[135px_1fr_auto]'
              }`}
            >
              <div className="flex flex-col">
                <span className="font-bold text-xs uppercase tracking-wider font-mono-ui" style={{ color: 'var(--sm-accent)' }}>
                  {dayBadges[idx] ?? card.kicker}
                </span>
                <span className="sm-muted text-xs mt-0.5 font-mono-ui">{card.meta}</span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <h4 className="sm-card-title font-bold text-base" style={{ fontFamily: 'var(--sm-font-display)' }}>
                    {card.title}
                  </h4>
                  <span className="sm-muted text-[11px]">· {card.kicker}</span>
                </div>
                <p className="sm-muted text-xs sm:text-sm mt-0.5 leading-relaxed">{card.text}</p>
              </div>
              <div className={`flex ${isNarrow ? 'justify-between items-center pt-1 border-t' : 'flex-col items-end gap-1'}`} style={{ borderColor: 'var(--sm-border)' }}>
                <span className="sm-muted text-[11px] whitespace-nowrap">{hallLabels[idx]}</span>
                <span className="text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--sm-accent)' }}>
                  Plätze frei →
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Probetraining Split-Anmeldung */}
      <section className={`sm-card grid gap-4 items-center min-w-0 ${isNarrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[1fr_1.45fr]'}`}>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--sm-accent)' }}>
            Mitmachen
          </span>
          <h3 className="font-bold text-lg mt-0.5" style={{ fontFamily: 'var(--sm-font-display)' }}>
            {template.formTitle}
          </h3>
          <p className="sm-muted text-xs mt-1 leading-relaxed">{template.formSubtitle}</p>
        </div>
        <DemoFormFields template={template} appearance={appearance} form={form} />
      </section>

      <footer className="sm-footer flex flex-wrap items-center justify-between gap-2 text-xs">
        <span>{template.footerNote}</span>
        <div className="flex items-center gap-4">
          {template.footerLinks.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </footer>
    </div>
  );
};
