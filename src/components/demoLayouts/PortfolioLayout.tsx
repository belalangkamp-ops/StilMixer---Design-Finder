import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { DemoFormFields, DemoLayoutProps } from './shared';

const CaseStudyArt: React.FC<{ index: number }> = ({ index }) => {
  if (index === 0) {
    // Kaffeehaus Nordlicht — geometrisches Tassen-/Plakatmotiv
    return (
      <svg viewBox="0 0 260 150" className="w-full h-36 sm:h-40 rounded-lg" aria-hidden="true">
        <rect width="260" height="150" style={{ fill: 'color-mix(in srgb, var(--fx-c1) 18%, var(--sm-bg))' }} />
        <circle cx="88" cy="76" r="46" style={{ fill: 'var(--sm-accent)', opacity: 0.85 }} />
        <rect x="132" y="34" width="90" height="84" rx="8" style={{ fill: 'var(--sm-surface-solid)', stroke: 'var(--sm-border)', strokeWidth: 2 }} />
        <circle cx="177" cy="68" r="18" style={{ fill: 'var(--fx-c2)', opacity: 0.78 }} />
        <path d="M150 100 H204" strokeWidth="4" strokeLinecap="round" style={{ stroke: 'var(--sm-text)', opacity: 0.75 }} />
        <text x="24" y="132" fontSize="11" fontWeight="700" letterSpacing="2" style={{ fill: 'var(--sm-text)', opacity: 0.7 }}>
          NORDLICHT · 01
        </text>
      </svg>
    );
  }
  if (index === 1) {
    // Festival Klangraum — dynamische Schallwellen-/Plakat-Balken
    return (
      <svg viewBox="0 0 260 150" className="w-full h-36 sm:h-40 rounded-lg" aria-hidden="true">
        <rect width="260" height="150" style={{ fill: 'color-mix(in srgb, var(--fx-c4) 20%, var(--sm-bg))' }} />
        {[0, 1, 2, 3, 4, 5, 6].map((b) => {
          const heights = [42, 86, 62, 108, 76, 94, 48];
          const h = heights[b];
          return (
            <rect
              key={b}
              x={36 + b * 28}
              y={75 - h / 2}
              width="16"
              height={h}
              rx="8"
              style={{ fill: b % 2 === 0 ? 'var(--sm-accent)' : 'var(--fx-c3)', opacity: 0.85 }}
            />
          );
        })}
        <text x="24" y="136" fontSize="11" fontWeight="700" letterSpacing="2" style={{ fill: 'var(--sm-text)', opacity: 0.7 }}>
          KLANGRAUM · 02
        </text>
      </svg>
    );
  }
  // Jahresband Architektur — isometrisches Raster
  return (
    <svg viewBox="0 0 260 150" className="w-full h-36 sm:h-40 rounded-lg" aria-hidden="true">
      <rect width="260" height="150" style={{ fill: 'color-mix(in srgb, var(--fx-c3) 16%, var(--sm-bg))' }} />
      <rect x="44" y="28" width="66" height="92" style={{ fill: 'var(--sm-surface-solid)', stroke: 'var(--sm-text)', strokeWidth: 2 }} />
      <rect x="64" y="46" width="90" height="74" style={{ fill: 'var(--sm-accent)', opacity: 0.25 }} />
      <rect x="130" y="22" width="84" height="98" style={{ fill: 'var(--sm-surface-solid)', stroke: 'var(--sm-text)', strokeWidth: 2 }} />
      <line x1="130" y1="54" x2="214" y2="54" strokeWidth="2" style={{ stroke: 'var(--sm-text)', opacity: 0.4 }} />
      <line x1="130" y1="86" x2="214" y2="86" strokeWidth="2" style={{ stroke: 'var(--sm-text)', opacity: 0.4 }} />
      <circle cx="80" cy="70" r="14" style={{ fill: 'var(--fx-c1)', opacity: 0.82 }} />
      <text x="24" y="138" fontSize="11" fontWeight="700" letterSpacing="2" style={{ fill: 'var(--sm-text)', opacity: 0.7 }}>
        ARCHITEKTUR · 03
      </text>
    </svg>
  );
};

/**
 * Architektur: Editorial Design-Agentur mit großem Split-Kopf & nummerierten Case-Studies (01–03).
 */
export const PortfolioLayout: React.FC<DemoLayoutProps> = ({
  template,
  appearance,
  compact,
  isNarrow,
  isMedium,
  form,
}) => {
  if (compact) {
    return (
      <div className="sm-preview-inner text-[11px] !p-3 !gap-2" data-layout="portfolio">
        <div className="flex items-center justify-between pb-1.5 border-b" style={{ borderColor: 'var(--sm-border)' }}>
          <span className="sm-brand !text-xs tracking-tight">{template.brand}</span>
          <span className="sm-muted text-[9px]">Index 2026</span>
        </div>
        <h2 className="sm-headline text-sm leading-tight">{template.headline}</h2>
        <div className="flex flex-col gap-1.5">
          {template.cards.slice(0, 2).map((card, i) => (
            <div key={card.title} className="sm-card !p-2 grid grid-cols-[26px_1fr_42px] items-center gap-2">
              <span className="sm-stat-value text-xs" style={{ color: 'var(--sm-accent)' }}>
                0{i + 1}
              </span>
              <span className="font-bold text-[10px] truncate">{card.title}</span>
              <div
                className="h-6 rounded"
                style={{ background: i === 0 ? 'var(--fx-c1)' : 'var(--fx-c4)', opacity: 0.65 }}
                aria-hidden="true"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="sm-preview-inner" data-layout="portfolio">
      {/* Minimalistische Editorial-Leiste */}
      <nav
        className="sm-nav !shadow-none !bg-transparent border-0 border-b !rounded-none !px-0"
        style={{ borderColor: 'var(--sm-border)' }}
        aria-label="Demo-Navigation"
      >
        <span className="sm-brand text-lg tracking-tight">{template.brand}</span>
        {!isNarrow && (
          <div className="hidden sm:flex items-center gap-6 text-xs font-medium sm-muted">
            {template.navLinks.map((link) => (
              <span key={link} className="whitespace-nowrap">
                {link}
              </span>
            ))}
          </div>
        )}
        <button type="button" onClick={form.resetForm} className="sm-btn-secondary text-xs !py-1.5 !px-3.5">
          {template.navCta} ↗
        </button>
      </nav>

      {/* Asymmetrischer Editorial Split-Hero */}
      <section className={`sm-hero grid gap-5 py-3 items-end min-w-0 ${isNarrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[1.45fr_0.75fr]'}`}>
        <div className="space-y-3 min-w-0">
          <span className="sm-badge">{template.badge}</span>
          <h2 className={`sm-headline leading-[1.04] break-words ${isNarrow ? 'text-2xl' : isMedium ? 'text-4xl' : 'text-5xl'}`}>
            {template.headline}
          </h2>
        </div>
        <div className="space-y-3 md:pb-1">
          <p className="sm-subline text-xs sm:text-sm leading-relaxed">{template.subline}</p>
          <p className="text-xs font-medium" style={{ color: 'var(--sm-accent)' }}>
            {template.infoTitle}: <span className="sm-muted font-normal">{template.infoBody}</span>
          </p>
          <div className="sm-hero-actions flex flex-wrap items-center gap-2 pt-1">
            <button type="button" className="sm-btn-primary text-xs sm:text-sm">
              {template.primaryBtn}
            </button>
            <button type="button" className="sm-btn-secondary text-xs sm:text-sm">
              {template.secondaryBtn}
            </button>
          </div>
        </div>
      </section>

      {/* Nummerierte Großformat Case-Studies (alternierend links/rechts) */}
      <section className="sm-card-grid flex flex-col gap-4">
        {template.cards.map((card, idx) => {
          const reversed = idx % 2 === 1 && !isNarrow;
          return (
            <article
              key={card.title}
              className={`sm-card grid gap-5 items-center min-w-0 ${
                isNarrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
              }`}
            >
              <div className={`min-w-0 ${isNarrow ? '' : reversed ? 'md:col-span-5 md:order-2' : 'md:col-span-5 md:order-1'}`}>
                <CaseStudyArt index={idx} />
              </div>
              <div
                className={`flex flex-col justify-between gap-3 min-w-0 ${
                  isNarrow ? '' : reversed ? 'md:col-span-7 md:order-1' : 'md:col-span-7 md:order-2'
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="sm-stat-value text-3xl sm:text-4xl leading-none" style={{ color: 'var(--sm-accent)' }}>
                    0{idx + 1}
                  </span>
                  <span className="sm-muted text-[11px] font-medium uppercase tracking-wider">
                    {card.kicker} · {card.meta}
                  </span>
                </div>
                <div>
                  <h3 className="sm-card-title font-bold text-xl sm:text-2xl leading-tight" style={{ fontFamily: 'var(--sm-font-display)' }}>
                    {card.title}
                  </h3>
                  <p className="sm-muted text-xs sm:text-sm mt-2 leading-relaxed">{card.text}</p>
                </div>
                <div className="pt-2 border-t flex items-center justify-between text-xs font-semibold" style={{ borderColor: 'var(--sm-border)' }}>
                  <span>Fallstudie ansehen</span>
                  <ArrowUpRight className="w-4 h-4" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Unterer Studio-Index: Kennzahlen + Projektanfrage */}
      <section className="grid gap-4 pt-2 border-t" style={{ borderColor: 'var(--sm-border)' }}>
        <div className={`sm-stats-bar grid gap-3 ${isNarrow ? 'grid-cols-2' : 'grid-cols-4'}`}>
          {template.stats.map((stat) => (
            <div key={stat.label} className="flex flex-col">
              <span className="sm-stat-value text-xl sm:text-2xl">{stat.value}</span>
              <span className="sm-muted text-[11px]">{stat.label}</span>
            </div>
          ))}
        </div>

        <div className="sm-card">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-bold text-base" style={{ fontFamily: 'var(--sm-font-display)' }}>
              {template.formTitle}
            </h3>
            <p className="sm-muted text-xs">{template.formSubtitle}</p>
          </div>
          <DemoFormFields template={template} appearance={appearance} form={form} />
        </div>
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
