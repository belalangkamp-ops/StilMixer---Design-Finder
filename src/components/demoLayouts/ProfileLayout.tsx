import React from 'react';
import { ArrowUpRight, Bookmark, Calendar, Camera, Disc3, Mail, Sparkles } from 'lucide-react';
import { DemoFormFields, DemoLayoutProps } from './shared';

/**
 * Architektur: Persönliches Bento-Grid & linke Bio-Seitenleiste (Creator / Link-Hub).
 */
export const ProfileLayout: React.FC<DemoLayoutProps> = ({
  template,
  appearance,
  compact,
  isNarrow,
  isMedium,
  form,
}) => {
  const cardIcons = [Camera, Disc3, Calendar];
  const [featuredCard, ...secondaryCards] = template.cards;

  if (compact) {
    return (
      <div className="sm-preview-inner text-[11px] !p-3 !gap-2.5" data-layout="profile">
        <div className="grid grid-cols-[88px_1fr] gap-2.5">
          <aside className="sm-card !p-2.5 flex flex-col items-center text-center gap-1.5">
            <svg viewBox="0 0 64 64" className="w-10 h-10 shrink-0" aria-hidden="true">
              <rect width="64" height="64" rx="20" style={{ fill: 'var(--sm-accent)' }} />
              <circle cx="48" cy="18" r="10" style={{ fill: 'var(--fx-c2)', opacity: 0.7 }} />
              <text
                x="32"
                y="38"
                textAnchor="middle"
                fontSize="22"
                fontWeight="800"
                style={{ fill: 'var(--sm-accent-text)', fontFamily: 'var(--sm-font-display)' }}
              >
                MW
              </text>
            </svg>
            <div className="sm-brand !text-[11px] leading-tight">{template.brand}</div>
            <div className="text-[9px] sm-muted">24 Projekte</div>
          </aside>
          <div className="flex flex-col gap-2 min-w-0">
            <div className="sm-card !p-2.5">
              <div className="sm-badge !text-[9px] !py-0.5 !px-1.5 mb-1.5">Bento-Profil</div>
              <h2 className="sm-headline text-sm leading-tight">{template.headline}</h2>
            </div>
            <div className="sm-card-grid grid grid-cols-2 gap-2">
              {template.cards.slice(0, 2).map((card) => (
                <article key={card.title} className="sm-card !p-2">
                  <div className="sm-card-title font-bold text-[10px] truncate">{card.title}</div>
                  <div className="sm-muted text-[9px] truncate mt-0.5">{card.meta}</div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sm-preview-inner" data-layout="profile">
      {/* Kompakte Top-Leiste */}
      <nav className="sm-nav !py-2.5" aria-label="Demo-Navigation">
        <span className="sm-brand flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ background: 'var(--sm-accent)' }}
            aria-hidden="true"
          />
          {template.brand}
        </span>
        {!isNarrow && (
          <div className="hidden sm:flex items-center gap-4 text-xs font-medium sm-muted">
            {template.navLinks.map((link) => (
              <span key={link} className="whitespace-nowrap">
                {link}
              </span>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={form.resetForm}
          className="sm-btn-primary text-xs !py-1.5 !px-3 inline-flex items-center gap-1.5"
        >
          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
          {template.navCta}
        </button>
      </nav>

      {/* Zwei-Spalten Bento-Architektur: feste Bio-Spalte links + asymmetrisches Raster rechts */}
      <div
        className={`grid gap-4 items-start min-w-0 ${
          isNarrow
            ? 'grid-cols-1'
            : isMedium
              ? 'grid-cols-1 md:grid-cols-[210px_1fr]'
              : 'grid-cols-1 md:grid-cols-[260px_1fr]'
        }`}
      >
        {/* Linke Bio-Rail */}
        <aside className="sm-card flex flex-col gap-4 min-w-0" aria-label="Profil-Steckbrief">
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="mw-avatar-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--sm-accent)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--fx-c4)' }} />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="20" fill="url(#mw-avatar-grad)" />
              <circle cx="48" cy="16" r="11" style={{ fill: 'rgba(255,255,255,0.22)' }} />
              <circle cx="16" cy="50" r="8" style={{ fill: 'rgba(255,255,255,0.16)' }} />
              <text
                x="32"
                y="38"
                textAnchor="middle"
                fontSize="20"
                fontWeight="800"
                style={{ fill: 'var(--sm-accent-text)', fontFamily: 'var(--sm-font-display)' }}
              >
                MW
              </text>
            </svg>
            <div className="min-w-0">
              <p className="font-bold text-sm truncate" style={{ fontFamily: 'var(--sm-font-display)' }}>
                {template.brand}
              </p>
              <p className="sm-muted text-xs mt-0.5">Kreativ · Web · Alltag</p>
            </div>
          </div>

          <p className="sm-subline text-xs leading-relaxed">{template.subline}</p>

          {/* 2x2 kompakte Profil-Kennzahlen */}
          <div
            className="grid grid-cols-2 gap-2.5 pt-3 border-t"
            style={{ borderColor: 'var(--sm-border)' }}
          >
            {template.stats.map((stat) => (
              <div key={stat.label} className="min-w-0">
                <div className="sm-stat-value text-lg leading-tight">{stat.value}</div>
                <div className="sm-muted text-[11px] truncate">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Link-Hub Liste */}
          <ul
            className="flex flex-col gap-1.5 pt-3 border-t text-xs"
            style={{ borderColor: 'var(--sm-border)' }}
          >
            {template.navLinks.map((link) => (
              <li
                key={link}
                className="flex items-center justify-between py-1 px-2 rounded-lg transition-colors"
                style={{ background: 'var(--sm-accent-soft)' }}
              >
                <span className="font-medium">{link}</span>
                <ArrowUpRight className="w-3.5 h-3.5 sm-muted" aria-hidden="true" />
              </li>
            ))}
          </ul>

          <button type="button" className="sm-btn-secondary text-xs w-full">
            {template.secondaryBtn}
          </button>
        </aside>

        {/* Rechtes Bento-Grid */}
        <div className="flex flex-col gap-4 min-w-0">
          {/* Großer Hero-Bento-Block */}
          <section className="sm-card sm-hero flex flex-col justify-between gap-4 overflow-hidden">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="sm-badge">{template.badge}</span>
              <span className="sm-muted text-[11px] inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
                {template.infoTitle}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_0.6fr] gap-4 items-center min-w-0">
              <div className="space-y-2.5 min-w-0">
                <h2 className={`sm-headline break-words ${isNarrow ? 'text-2xl' : isMedium ? 'text-2xl' : 'text-3xl'}`}>
                  {template.headline}
                </h2>
                <p className="sm-muted text-xs sm:text-sm leading-relaxed">{template.infoBody}</p>
                <div className="sm-hero-actions flex flex-wrap items-center gap-2 pt-1">
                  <button type="button" className="sm-btn-primary text-xs sm:text-sm">
                    {template.primaryBtn}
                  </button>
                  <button type="button" className="sm-btn-secondary text-xs sm:text-sm inline-flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                    Merken
                  </button>
                </div>
              </div>

              {/* Dekorative Bento-Grafik (Kamera-/Journal-Collage) */}
              {!isNarrow && (
                <div
                  className="rounded-xl p-3 border flex items-center justify-center"
                  style={{
                    background: 'color-mix(in srgb, var(--sm-accent) 10%, var(--sm-bg))',
                    borderColor: 'var(--sm-border)',
                  }}
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 180 120" className="w-full h-24">
                    <rect x="10" y="12" width="102" height="96" rx="12" style={{ fill: 'var(--fx-c1)', opacity: 0.22 }} />
                    <circle cx="48" cy="48" r="18" style={{ fill: 'var(--sm-accent)', opacity: 0.8 }} />
                    <path d="M18 96 L48 64 L76 86 L92 70 L108 96 Z" style={{ fill: 'var(--fx-c4)', opacity: 0.65 }} />
                    <rect x="122" y="12" width="48" height="44" rx="10" style={{ fill: 'var(--fx-c3)', opacity: 0.35 }} />
                    <rect x="122" y="64" width="48" height="44" rx="10" style={{ fill: 'var(--fx-c2)', opacity: 0.35 }} />
                    <circle cx="146" cy="34" r="9" style={{ fill: 'var(--sm-surface-solid)' }} />
                    <rect x="134" y="78" width="24" height="5" rx="2.5" style={{ fill: 'var(--sm-text)', opacity: 0.55 }} />
                    <rect x="134" y="88" width="16" height="5" rx="2.5" style={{ fill: 'var(--sm-muted)', opacity: 0.55 }} />
                  </svg>
                </div>
              )}
            </div>
          </section>

          {/* Asymmetrisches Projekt-Bento */}
          <section
            className={`sm-card-grid grid gap-3.5 min-w-0 ${
              isNarrow ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {featuredCard && (
              <article
                className={`sm-card flex flex-col justify-between gap-3 min-w-0 ${
                  isNarrow ? '' : 'sm:col-span-2 lg:col-span-1 lg:row-span-2'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="sm-muted text-[11px] font-medium">{featuredCard.kicker}</span>
                    {React.createElement(cardIcons[0], {
                      className: 'w-4 h-4 shrink-0',
                      style: { color: 'var(--sm-accent)' },
                      'aria-hidden': true,
                    })}
                  </div>
                  <h3 className="sm-card-title font-bold text-lg leading-snug" style={{ fontFamily: 'var(--sm-font-display)' }}>
                    {featuredCard.title}
                  </h3>
                  <p className="sm-muted text-xs sm:text-sm leading-relaxed">{featuredCard.text}</p>
                </div>
                <div className="space-y-2.5">
                  <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                    <div className="h-9 rounded-lg" style={{ background: 'linear-gradient(135deg,var(--fx-c1),var(--fx-c2))', opacity: 0.72 }} />
                    <div className="h-9 rounded-lg" style={{ background: 'linear-gradient(135deg,var(--fx-c3),var(--fx-c4))', opacity: 0.72 }} />
                    <div className="h-9 rounded-lg" style={{ background: 'linear-gradient(135deg,var(--sm-accent),var(--fx-c1))', opacity: 0.6 }} />
                  </div>
                  <div className="sm-muted text-xs font-medium">{featuredCard.meta}</div>
                </div>
              </article>
            )}

            {secondaryCards.map((card, idx) => {
              const Icon = cardIcons[(idx + 1) % cardIcons.length];
              return (
                <article key={card.title} className="sm-card flex flex-col justify-between gap-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="sm-muted text-[11px] font-medium">{card.kicker}</span>
                      <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
                    </div>
                    <h3 className="sm-card-title font-bold text-base leading-snug" style={{ fontFamily: 'var(--sm-font-display)' }}>
                      {card.title}
                    </h3>
                    <p className="sm-muted text-xs leading-relaxed">{card.text}</p>
                  </div>
                  <div className="sm-muted text-[11px] font-medium pt-1">{card.meta}</div>
                </article>
              );
            })}
          </section>

          {/* Kompaktes Nachrichten-Modul */}
          <section className="sm-card">
            <div className="mb-3">
              <h3 className="font-bold text-sm" style={{ fontFamily: 'var(--sm-font-display)' }}>
                {template.formTitle}
              </h3>
              <p className="sm-muted text-xs mt-0.5">{template.formSubtitle}</p>
            </div>
            <DemoFormFields template={template} appearance={appearance} form={form} />
          </section>
        </div>
      </div>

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
