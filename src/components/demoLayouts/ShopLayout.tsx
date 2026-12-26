import React, { useState } from 'react';
import { Check, ShieldCheck, ShoppingBag, Truck, RotateCcw } from 'lucide-react';
import { DemoFormFields, DemoLayoutProps } from './shared';

const PRODUCT_PRICES = [89.0, 19.5, 34.0];

const formatEuro = (val: number) =>
  `${val.toFixed(2).replace('.', ',')} €`;

const ProductSvg: React.FC<{ index: number; large?: boolean }> = ({ index, large = false }) => {
  const heightClass = large ? 'h-48 sm:h-52' : 'h-32';
  if (index === 0) {
    // Tischlampe Opal 02
    return (
      <svg viewBox="0 0 200 150" className={`w-full ${heightClass}`} aria-hidden="true">
        <defs>
          <radialGradient id="lamp-glow" cx="50%" cy="38%" r="45%">
            <stop offset="0%" style={{ stopColor: 'var(--fx-c2)', stopOpacity: 0.45 }} />
            <stop offset="100%" style={{ stopColor: 'var(--fx-c2)', stopOpacity: 0 }} />
          </radialGradient>
        </defs>
        <rect width="200" height="150" rx="12" style={{ fill: 'color-mix(in srgb, var(--sm-accent) 8%, var(--sm-bg))' }} />
        <circle cx="100" cy="58" r="56" fill="url(#lamp-glow)" />
        <ellipse cx="100" cy="126" rx="34" ry="8" style={{ fill: 'var(--sm-text)', opacity: 0.14 }} />
        <rect x="78" y="106" width="44" height="20" rx="6" style={{ fill: '#b07d52' }} />
        <rect x="97" y="84" width="6" height="24" style={{ fill: '#7f5c43' }} />
        <circle cx="100" cy="58" r="30" style={{ fill: '#fef9ef', stroke: 'rgba(15,23,42,0.14)', strokeWidth: 2 }} />
        <ellipse cx="90" cy="48" rx="9" ry="5" transform="rotate(-25 90 48)" fill="#ffffff" opacity="0.85" />
      </svg>
    );
  }
  if (index === 1) {
    // Notizbuch Punktraster
    return (
      <svg viewBox="0 0 200 150" className={`w-full ${heightClass}`} aria-hidden="true">
        <rect width="200" height="150" rx="12" style={{ fill: 'color-mix(in srgb, var(--fx-c4) 10%, var(--sm-bg))' }} />
        <rect x="58" y="22" width="84" height="106" rx="6" style={{ fill: 'var(--sm-text)', opacity: 0.12 }} transform="translate(5 5)" />
        <rect x="58" y="22" width="84" height="106" rx="6" style={{ fill: 'var(--sm-accent)' }} />
        <rect x="66" y="22" width="6" height="106" fill="rgba(0,0,0,0.14)" />
        <rect x="80" y="38" width="46" height="24" rx="4" style={{ fill: 'var(--sm-surface-solid)' }} />
        <rect x="86" y="45" width="34" height="3.5" rx="1.5" style={{ fill: 'var(--sm-text)', opacity: 0.55 }} />
        <rect x="86" y="52" width="22" height="3" rx="1.5" style={{ fill: 'var(--sm-muted)', opacity: 0.5 }} />
        <line x1="128" y1="22" x2="128" y2="128" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
      </svg>
    );
  }
  // Keramik-Becher Duo
  return (
    <svg viewBox="0 0 200 150" className={`w-full ${heightClass}`} aria-hidden="true">
      <rect width="200" height="150" rx="12" style={{ fill: 'color-mix(in srgb, var(--fx-c3) 10%, var(--sm-bg))' }} />
      <ellipse cx="100" cy="118" rx="58" ry="10" style={{ fill: 'var(--sm-text)', opacity: 0.12 }} />
      <path d="M52 54 H96 V102 C96 112 88 118 74 118 C60 118 52 112 52 102 Z" style={{ fill: '#f5efe6', stroke: 'rgba(15,23,42,0.18)', strokeWidth: 2 }} />
      <path d="M96 66 C108 66 108 94 96 94" fill="none" stroke="#d6c5b3" strokeWidth="6" strokeLinecap="round" />
      <path d="M108 46 H152 V98 C152 108 144 114 130 114 C116 114 108 108 108 98 Z" style={{ fill: 'var(--sm-accent)', opacity: 0.88 }} />
      <path d="M152 60 C164 60 164 88 152 88" fill="none" style={{ stroke: 'var(--sm-accent)' }} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Architektur: Moderner Online-Shop mit Aktions-Leiste, Produkt-Hero,
 * 3-Spalten Produktregal, echten Demo-Warenkorb-Buttons & Gutschein-Box.
 */
export const ShopLayout: React.FC<DemoLayoutProps> = ({
  template,
  appearance,
  compact,
  isNarrow,
  isMedium,
  form,
}) => {
  const [cart, setCart] = useState<Record<number, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  const totalItems = Object.values(cart).reduce((sum, q) => sum + q, 0);
  const totalPrice = Object.entries(cart).reduce(
    (sum, [idx, q]) => sum + (PRODUCT_PRICES[Number(idx)] ?? 0) * q,
    0,
  );

  const addToCart = (idx: number) => {
    setCart((prev) => ({ ...prev, [idx]: (prev[idx] ?? 0) + 1 }));
  };

  if (compact) {
    return (
      <div className="sm-preview-inner text-[11px] !p-3 !gap-2" data-layout="shop">
        <div
          className="text-center text-[8px] font-semibold py-0.5 rounded"
          style={{ background: 'var(--sm-accent)', color: 'var(--sm-accent-text)' }}
        >
          Versandfrei ab 49 € · 30 Tage Rückgabe
        </div>
        <div className="flex items-center justify-between">
          <span className="sm-brand !text-xs">{template.brand}</span>
          <span className="text-[9px] font-semibold inline-flex items-center gap-1">
            <ShoppingBag className="w-3 h-3" aria-hidden="true" />
            Warenkorb ({totalItems})
          </span>
        </div>
        <div className="sm-card-grid grid grid-cols-3 gap-1.5">
          {template.cards.map((card, i) => (
            <div key={card.title} className="sm-card !p-1.5 text-center">
              <div className="h-8 rounded mb-1" style={{ background: `var(--fx-c${i + 1})`, opacity: 0.3 }} aria-hidden="true" />
              <div className="font-bold text-[9px] truncate">{card.title}</div>
              <div className="font-mono-ui text-[8px] sm-muted">{formatEuro(PRODUCT_PRICES[i])}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const featured = template.cards[0];

  return (
    <div className="sm-preview-inner" data-layout="shop">
      {/* Obere Storefront-Serviceleiste */}
      <div
        className="rounded-lg px-3 py-1.5 text-[11px] font-semibold text-center"
        style={{ background: 'var(--sm-accent)', color: 'var(--sm-accent-text)' }}
      >
        Kostenloser Versand ab 49 € · 30 Tage Rückgabe · Plastikfreie Verpackung
      </div>

      {/* Shop-Navigation mit echtem Demo-Warenkorb-Zähler */}
      <nav className="sm-nav" aria-label="Demo-Navigation">
        <span className="sm-brand">{template.brand}</span>
        {!isNarrow && (
          <div className="hidden sm:flex items-center gap-5 text-xs font-medium sm-muted">
            {template.navLinks.slice(0, 3).map((link) => (
              <span key={link} className="whitespace-nowrap">
                {link}
              </span>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setCartOpen((prev) => !prev)}
          data-testid="shop-cart-toggle"
          className="sm-btn-primary text-xs !py-1.5 !px-3 inline-flex items-center gap-1.5 font-mono-ui"
        >
          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Warenkorb ({totalItems})</span>
        </button>
      </nav>

      {/* Aufklappbare Mini-Warenkorb-Leiste */}
      {cartOpen && (
        <div className="sm-card flex flex-wrap items-center justify-between gap-3 text-xs" data-testid="shop-cart-panel">
          {totalItems === 0 ? (
            <span className="sm-muted">Dein Demo-Warenkorb ist leer – klicke unten auf „In den Warenkorb“.</span>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {Object.entries(cart).map(([idx, qty]) => {
                  const item = template.cards[Number(idx)];
                  if (!item || qty <= 0) return null;
                  return (
                    <span key={idx} className="font-medium">
                      {qty}× {item.title}
                    </span>
                  );
                })}
              </div>
              <div className="flex items-center gap-3 ml-auto">
                <strong className="font-mono-ui text-sm">{formatEuro(totalPrice)}</strong>
                <button
                  type="button"
                  onClick={() => setCart({})}
                  className="underline sm-muted cursor-pointer"
                >
                  Leeren
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* 2-Spalten Produkt-Hero */}
      <section
        className={`sm-card grid gap-5 items-center min-w-0 ${
          isNarrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[1.15fr_0.95fr]'
        }`}
      >
        <div className="sm-hero flex flex-col gap-3 min-w-0">
          <span className="sm-badge">{template.badge}</span>
          <h2 className={`sm-headline break-words ${isNarrow ? 'text-2xl' : isMedium ? 'text-3xl' : 'text-4xl'}`}>
            {template.headline}
          </h2>
          <p className="sm-subline text-xs sm:text-sm leading-relaxed">{template.subline}</p>
          <div className="sm-hero-actions flex flex-wrap items-center gap-2.5 pt-1">
            <button type="button" className="sm-btn-primary text-xs sm:text-sm">
              {template.primaryBtn}
            </button>
            <button type="button" className="sm-btn-secondary text-xs sm:text-sm">
              {template.secondaryBtn}
            </button>
          </div>
        </div>

        {/* Highlight-Produktkachel */}
        {featured && (
          <div
            className="rounded-xl p-3 border flex flex-col gap-2.5"
            style={{ background: 'var(--sm-bg)', borderColor: 'var(--sm-border)' }}
          >
            <ProductSvg index={0} large />
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold" style={{ color: 'var(--sm-accent)' }}>
                  Highlight · {featured.kicker}
                </div>
                <div className="font-bold text-sm truncate" style={{ fontFamily: 'var(--sm-font-display)' }}>
                  {featured.title}
                </div>
              </div>
              <div className="font-bold text-base font-mono-ui whitespace-nowrap">
                {formatEuro(PRODUCT_PRICES[0])}
              </div>
            </div>
            <button
              type="button"
              onClick={() => addToCart(0)}
              className="sm-btn-primary text-xs w-full !py-2"
            >
              In den Warenkorb
            </button>
          </div>
        )}
      </section>

      {/* 3-Spalten Produktregal */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h3 className="font-bold text-lg" style={{ fontFamily: 'var(--sm-font-display)' }}>
            Ausgewählte Stücke
          </h3>
          <span className="sm-muted text-xs">3 Produkte · Sofort verfügbar</span>
        </div>

        <div
          className={`sm-card-grid grid gap-3.5 min-w-0 ${
            isNarrow ? 'grid-cols-1' : isMedium ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {template.cards.map((card, idx) => {
            const qty = cart[idx] ?? 0;
            return (
              <article key={card.title} className="sm-card flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <ProductSvg index={idx} />
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold" style={{ color: 'var(--sm-accent)' }}>
                        {card.kicker}
                      </span>
                      <span className="font-bold text-sm font-mono-ui">{formatEuro(PRODUCT_PRICES[idx] ?? 29)}</span>
                    </div>
                    <h4 className="sm-card-title font-bold text-base leading-snug" style={{ fontFamily: 'var(--sm-font-display)' }}>
                      {card.title}
                    </h4>
                    <p className="sm-muted text-xs leading-relaxed">{card.text}</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--sm-border)' }}>
                  <div className="sm-muted text-[11px]">{card.meta}</div>
                  <button
                    type="button"
                    onClick={() => addToCart(idx)}
                    data-testid={`shop-add-${idx}`}
                    className="sm-btn-secondary text-xs w-full !py-2 inline-flex items-center justify-center gap-1.5"
                  >
                    {qty > 0 ? (
                      <>
                        <Check className="w-3.5 h-3.5" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
                        Nochmal hinzufügen ({qty})
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        In den Warenkorb
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Vertrauen / Service-Leiste */}
      <section className={`sm-stats-bar sm-card grid gap-3 ${isNarrow ? 'grid-cols-2' : 'grid-cols-4'}`}>
        {template.stats.map((stat, idx) => {
          const Icon = idx === 1 ? Truck : idx === 2 ? RotateCcw : ShieldCheck;
          return (
            <div key={stat.label} className="flex items-center gap-2.5">
              <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--sm-accent)' }} aria-hidden="true" />
              <div className="min-w-0">
                <div className="sm-stat-value text-base leading-tight">{stat.value}</div>
                <div className="sm-muted text-[11px] truncate">{stat.label}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Gutschein-Box */}
      <section className="sm-card grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
        <div className="md:col-span-2">
          <h3 className="font-bold text-base" style={{ fontFamily: 'var(--sm-font-display)' }}>
            {template.formTitle}
          </h3>
          <p className="sm-muted text-xs mt-1 leading-relaxed">{template.formSubtitle}</p>
        </div>
        <div className="md:col-span-3">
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
