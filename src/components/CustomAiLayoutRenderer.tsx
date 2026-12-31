import React, { useState } from 'react';
import {
  AiCustomLayout,
  AiCustomTheme,
  AiWebImage,
} from '../types/style';
import {
  getAiFontStack,
  getImageFilterStyle,
  getImageFrameContainerStyle,
  getThemeButtonStyle,
  getThemeWindowStyle,
  isSafeHttpsImageUrl,
} from '../utils/aiCreations';

interface CustomAiLayoutRendererProps {
  layout: AiCustomLayout;
  theme: AiCustomTheme;
  webImages: AiWebImage[];
  isNarrow: boolean;
  isMedium: boolean;
  compact?: boolean;
}

const DEFAULT_FALLBACK_THEME: AiCustomTheme = {
  name: 'KI-Standard',
  summary: 'Individuelles KI-Layout',
  bg: '#0f172a',
  bgPattern: 'dots',
  bgPatternColor: 'rgba(255,255,255,0.08)',
  bgSize: 40,
  surface: '#1e293b',
  surfaceAlt: '#26354d',
  surfaceBorder: 'rgba(255,255,255,0.18)',
  surfaceBorderWidth: 1,
  surfaceBorderStyle: 'solid',
  windowChrome: 'default',
  cardShadow: 'soft',
  cardRadius: 16,
  buttonRadius: 10,
  buttonStyle: 'default',
  text: '#f8fafc',
  muted: '#cbd5e1',
  accent: '#06b6d4',
  accent2: '#8b5cf6',
  accentText: '#ffffff',
  fontFamily: 'sans',
  headingTransform: 'none',
  pixelated: false,
  letterSpacing: 0,
  navStyle: 'default',
  extraEffect: 'none',
};

const RARITY_COLORS: Record<'common' | 'rare' | 'epic' | 'legendary', string> = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#facc15',
};

/**
 * Sichere Fenster-Rahmen-Komponente für KI-Layouts (z. B. Minecraft, Retro-OS,
 * Terminal, Comic, Blueprint, Glass-HUD, Pergament) — komplett ohne raw HTML.
 */
const StyledWindow: React.FC<{
  theme: AiCustomTheme;
  title?: string;
  alt?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ theme, title, alt = false, className = '', children }) => {
  const windowStyle = getThemeWindowStyle(theme, alt);
  const chrome = theme.windowChrome;

  return (
    <div style={windowStyle} className={`relative overflow-hidden ${className}`}>
      {chrome === 'minecraft' && title && (
        <div
          className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-bold"
          style={{
            backgroundColor: theme.surfaceAlt,
            borderBottom: `3px solid ${theme.surfaceBorder}`,
            boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.22)',
            fontFamily: getAiFontStack(theme.fontFamily),
            color: theme.text,
          }}
        >
          <span className="truncate">{title}</span>
          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
            <span className="w-3 h-3 inline-block bg-black/25 border border-black/50" />
            <span className="w-3 h-3 inline-block bg-red-600/80 border border-black/50" />
          </span>
        </div>
      )}

      {chrome === 'retro-os' && title && (
        <div
          className="px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] font-bold"
          style={{
            background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})`,
            color: theme.accentText,
            borderBottom: `2px solid ${theme.surfaceBorder}`,
          }}
        >
          <span className="truncate">{title}</span>
          <span className="flex items-center gap-1 shrink-0 text-[10px] font-mono" aria-hidden="true">
            <span className="px-1 bg-slate-200 text-slate-900 border border-slate-700 leading-tight">_</span>
            <span className="px-1 bg-slate-200 text-slate-900 border border-slate-700 leading-tight">×</span>
          </span>
        </div>
      )}

      {chrome === 'terminal' && title && (
        <div
          className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono"
          style={{
            backgroundColor: 'rgba(0,0,0,0.45)',
            borderBottom: `1px solid ${theme.surfaceBorder}`,
            color: theme.accent,
          }}
        >
          <span className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/85" />
          </span>
          <span className="truncate">~/stilmixer/{title.toLowerCase().replace(/\s+/g, '-')}</span>
          <span className="w-6" aria-hidden="true" />
        </div>
      )}

      {chrome === 'blueprint' && (
        <>
          <span
            aria-hidden="true"
            className="absolute top-1 left-1 text-[9px] font-mono opacity-60 pointer-events-none"
            style={{ color: theme.accent }}
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 text-[9px] font-mono opacity-60 pointer-events-none"
            style={{ color: theme.accent }}
          >
            +
          </span>
        </>
      )}

      {children}
    </div>
  );
};

const StyledWebImageCard: React.FC<{ image: AiWebImage; className?: string; heightClass?: string }> = ({
  image,
  className = '',
  heightClass = 'h-48',
}) => {
  const [failed, setFailed] = useState(false);
  if (failed || !isSafeHttpsImageUrl(image.url)) return null;

  return (
    <figure className={`mx-auto ${className}`} style={getImageFrameContainerStyle(image)}>
      <div className={`relative w-full ${heightClass} overflow-hidden`}>
        <img
          src={image.url}
          alt={image.alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full block"
          style={getImageFilterStyle(image)}
        />
        {image.overlayTint && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundColor: image.overlayTint }}
          />
        )}
      </div>
      {image.frame === 'polaroid' && (
        <figcaption className="text-[11px] font-medium text-slate-700 text-center pt-1.5 px-1 truncate">
          {image.alt}
        </figcaption>
      )}
    </figure>
  );
};

/**
 * Rendert einen komplett frei von der KI entworfenen Seitenaufbau (z. B. Minecraft-Oberwelt,
 * Retro-OS, Terminal, Comic, Shop, Portfolio) sicher aus strukturierten JSON-Sektionen.
 */
export const CustomAiLayoutRenderer: React.FC<CustomAiLayoutRendererProps> = ({
  layout,
  theme: rawTheme,
  webImages,
  isNarrow,
  isMedium,
  compact = false,
}) => {
  const theme = rawTheme || DEFAULT_FALLBACK_THEME;
  const fontStack = getAiFontStack(theme.fontFamily);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSent, setFormSent] = useState(false);

  const findImage = (imageId?: string, fallbackPlacement?: AiWebImage['placement']): AiWebImage | undefined => {
    if (imageId) {
      const exact = webImages.find((img) => img.id === imageId);
      if (exact) return exact;
    }
    if (fallbackPlacement) {
      return webImages.find((img) => img.placement === fallbackPlacement);
    }
    return undefined;
  };

  const unusedBannerImages = webImages.filter((img) => img.placement === 'banner');
  const headingStyle: React.CSSProperties = {
    fontFamily: fontStack,
    color: theme.text,
    letterSpacing: theme.letterSpacing ? `${theme.letterSpacing}em` : undefined,
    textTransform:
      theme.headingTransform === 'uppercase'
        ? 'uppercase'
        : theme.headingTransform === 'lowercase'
          ? 'lowercase'
          : undefined,
    textShadow:
      theme.windowChrome === 'minecraft' || theme.cardShadow === 'pixel-hard'
        ? '2px 2px 0 rgba(0,0,0,0.45)'
        : undefined,
  };

  return (
    <div
      data-testid="custom-ai-layout-view"
      className={`relative z-10 ${compact ? 'p-3 space-y-3' : isNarrow ? 'p-4 space-y-4' : 'p-5 sm:p-7 space-y-5'}`}
      style={{ fontFamily: fontStack, color: theme.text }}
    >
      {/* Navigation */}
      <StyledWindow theme={theme} className={theme.navStyle === 'minecraft-hotbar' ? 'px-2 py-2' : 'px-4 py-2.5'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-6 h-6 shrink-0 flex items-center justify-center text-xs font-bold"
              style={{
                backgroundColor: theme.accent,
                color: theme.accentText,
                borderRadius: theme.windowChrome === 'minecraft' ? '0px' : `${Math.min(8, theme.buttonRadius)}px`,
                boxShadow: theme.windowChrome === 'minecraft' ? 'inset 2px 2px 0 rgba(255,255,255,0.35), inset -2px -2px 0 rgba(0,0,0,0.4)' : undefined,
              }}
              aria-hidden="true"
            >
              {layout.brand.slice(0, 1).toUpperCase()}
            </span>
            <span className="font-bold text-sm truncate" style={headingStyle}>
              {layout.brand}
            </span>
          </div>

          {!compact && !isNarrow && (
            <nav className="flex flex-wrap items-center gap-1.5" aria-label="KI-Seitennavigation">
              {layout.navLinks.map((link) => (
                <span
                  key={link}
                  className={
                    theme.navStyle === 'minecraft-hotbar'
                      ? 'px-2.5 py-1 text-[11px] font-semibold'
                      : 'px-2.5 py-1 text-xs font-medium opacity-85 hover:opacity-100 transition-opacity'
                  }
                  style={
                    theme.navStyle === 'minecraft-hotbar'
                      ? {
                          backgroundColor: 'rgba(0,0,0,0.32)',
                          border: `2px solid ${theme.surfaceBorder}`,
                          boxShadow: 'inset 2px 2px 0 rgba(0,0,0,0.45)',
                          color: theme.text,
                        }
                      : { color: theme.muted }
                  }
                >
                  {link}
                </span>
              ))}
            </nav>
          )}

          <button
            type="button"
            className="px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-transform active:translate-y-0.5"
            style={getThemeButtonStyle(theme, true)}
          >
            {layout.navCta}
          </button>
        </div>
      </StyledWindow>

      {/* Dynamische KI-Sektionen */}
      {layout.sections.map((section, idx) => {
        if (section.type === 'hero') {
          const heroImg = findImage(section.imageId, 'hero');
          return (
            <StyledWindow key={`hero-${idx}`} theme={theme} title={layout.badge || layout.tabLabel} className="p-5 sm:p-6">
              <div className={`grid gap-5 items-center ${heroImg && !isNarrow && !compact ? 'grid-cols-[1.25fr_1fr]' : 'grid-cols-1'}`}>
                <div className="space-y-3 min-w-0">
                  {section.badge && (
                    <span
                      className="inline-flex items-center px-2.5 py-1 text-[10.5px] font-bold"
                      style={{
                        backgroundColor: theme.surfaceAlt,
                        border: `1px solid ${theme.accent}`,
                        color: theme.accent,
                        borderRadius: theme.windowChrome === 'minecraft' ? '0px' : '999px',
                      }}
                    >
                      {section.badge}
                    </span>
                  )}
                  <h1
                    className={`${compact ? 'text-xl' : isNarrow ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-extrabold leading-tight`}
                    style={headingStyle}
                  >
                    {section.title}
                  </h1>
                  <p className="text-xs sm:text-sm leading-relaxed max-w-2xl" style={{ color: theme.muted }}>
                    {section.subtitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      className="px-4 py-2 text-xs sm:text-sm font-bold transition-transform active:translate-y-0.5"
                      style={getThemeButtonStyle(theme, true)}
                    >
                      {section.primaryBtn}
                    </button>
                    {section.secondaryBtn && (
                      <button
                        type="button"
                        className="px-4 py-2 text-xs sm:text-sm font-semibold transition-transform active:translate-y-0.5"
                        style={getThemeButtonStyle(theme, false)}
                      >
                        {section.secondaryBtn}
                      </button>
                    )}
                  </div>
                </div>
                {heroImg && (
                  <StyledWebImageCard image={heroImg} heightClass={compact ? 'h-32' : 'h-48 sm:h-56'} />
                )}
              </div>
            </StyledWindow>
          );
        }

        if (section.type === 'ticker') {
          return (
            <div
              key={`ticker-${idx}`}
              className="px-3 py-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-bold overflow-hidden"
              style={{
                backgroundColor: theme.accent,
                color: theme.accentText,
                border: `${theme.windowChrome === 'minecraft' ? 3 : 1}px solid ${theme.surfaceBorder}`,
                borderRadius: theme.windowChrome === 'minecraft' ? '0px' : `${Math.min(12, theme.cardRadius)}px`,
              }}
            >
              {section.items.map((item, i) => (
                <span key={`${item}-${i}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span>{item}</span>
                  {i < section.items.length - 1 && <span aria-hidden="true">•</span>}
                </span>
              ))}
            </div>
          );
        }

        if (section.type === 'banner') {
          return (
            <StyledWindow key={`banner-${idx}`} theme={theme} alt title={section.accentLabel || 'Hinweis'} className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  {section.icon && (
                    <span className="text-xl leading-none shrink-0" aria-hidden="true">
                      {section.icon}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold" style={headingStyle}>
                      {section.title}
                    </h2>
                    <p className="text-xs mt-0.5 leading-relaxed" style={{ color: theme.muted }}>
                      {section.text}
                    </p>
                  </div>
                </div>
                {section.accentLabel && (
                  <span
                    className="px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap shrink-0 self-start sm:self-center"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.accentText,
                      borderRadius: theme.windowChrome === 'minecraft' ? '0px' : '999px',
                    }}
                  >
                    {section.accentLabel}
                  </span>
                )}
              </div>
            </StyledWindow>
          );
        }

        if (section.type === 'inventory') {
          return (
            <StyledWindow key={`inv-${idx}`} theme={theme} title={section.heading || 'Inventar / Slots'} className="p-4">
              {section.heading && theme.windowChrome !== 'minecraft' && theme.windowChrome !== 'retro-os' && theme.windowChrome !== 'terminal' && (
                <h2 className="text-sm font-bold mb-3" style={headingStyle}>
                  {section.heading}
                </h2>
              )}
              <div className={`grid gap-2 ${isNarrow || compact ? 'grid-cols-2' : 'grid-cols-3 sm:grid-cols-4'}`}>
                {section.slots.map((slot, sIdx) => {
                  const key = `${idx}-${sIdx}-${slot.label}`;
                  const isSelected = selectedSlot === key || (selectedSlot === null && slot.active);
                  const rarityColor = RARITY_COLORS[slot.rarity ?? 'common'];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedSlot(key)}
                      aria-pressed={isSelected}
                      className="p-2.5 text-left transition-transform active:translate-y-0.5 cursor-pointer relative"
                      style={{
                        backgroundColor: theme.windowChrome === 'minecraft' ? 'rgba(0,0,0,0.34)' : theme.surfaceAlt,
                        border: `${isSelected ? 3 : 2}px solid ${isSelected ? theme.accent : rarityColor}`,
                        borderRadius: theme.windowChrome === 'minecraft' ? '0px' : `${Math.min(10, theme.cardRadius)}px`,
                        boxShadow:
                          theme.windowChrome === 'minecraft'
                            ? 'inset 2px 2px 0 rgba(0,0,0,0.55), inset -2px -2px 0 rgba(255,255,255,0.18)'
                            : undefined,
                      }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-lg leading-none" aria-hidden="true">
                          {slot.icon}
                        </span>
                        {slot.count !== undefined && (
                          <span
                            className="text-[10px] font-bold px-1"
                            style={{ color: theme.accentText, backgroundColor: 'rgba(0,0,0,0.5)' }}
                          >
                            {slot.count}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold mt-1.5 truncate" style={{ color: theme.text }}>
                        {slot.label}
                      </div>
                      {slot.value && (
                        <div className="text-[10px] mt-0.5 truncate" style={{ color: theme.muted }}>
                          {slot.value}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </StyledWindow>
          );
        }

        if (section.type === 'cards') {
          const gridCols = isNarrow || compact
            ? 'grid-cols-1'
            : isMedium || section.columns === 2
              ? 'grid-cols-2'
              : section.columns === 1
                ? 'grid-cols-1'
                : section.columns === 4
                  ? 'grid-cols-2 lg:grid-cols-4'
                  : 'grid-cols-3';

          return (
            <div key={`cards-${idx}`} className="space-y-2.5">
              {section.heading && (
                <h2 className="text-base font-bold px-0.5" style={headingStyle}>
                  {section.heading}
                </h2>
              )}
              <div className={`grid gap-3 ${gridCols}`}>
                {section.items.map((item, cIdx) => {
                  const cardImg = findImage(item.imageId);
                  return (
                    <StyledWindow key={`${item.title}-${cIdx}`} theme={theme} title={item.badge || item.kicker} className="p-4 flex flex-col gap-2">
                      {cardImg && <StyledWebImageCard image={cardImg} heightClass="h-32" className="mb-1" />}
                      <div className="flex items-center justify-between gap-2">
                        {item.kicker && (
                          <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: theme.accent }}>
                            {item.kicker}
                          </span>
                        )}
                        {item.icon && (
                          <span className="text-base leading-none" aria-hidden="true">
                            {item.icon}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold leading-snug" style={headingStyle}>
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed flex-1" style={{ color: theme.muted }}>
                        {item.text}
                      </p>
                      {item.meta && (
                        <div className="text-[10.5px] font-semibold pt-1.5 border-t border-white/10" style={{ color: theme.accent2 }}>
                          {item.meta}
                        </div>
                      )}
                    </StyledWindow>
                  );
                })}
              </div>
            </div>
          );
        }

        if (section.type === 'gallery') {
          return (
            <StyledWindow key={`gal-${idx}`} theme={theme} title={section.heading || 'Galerie'} className="p-4 space-y-3">
              {section.heading && theme.windowChrome !== 'minecraft' && theme.windowChrome !== 'retro-os' && theme.windowChrome !== 'terminal' && (
                <h2 className="text-sm font-bold" style={headingStyle}>
                  {section.heading}
                </h2>
              )}
              <div className={`grid gap-3 ${isNarrow || compact ? 'grid-cols-1' : section.columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {section.items.map((item, gIdx) => {
                  const img = findImage(item.imageId) ?? webImages[gIdx];
                  return (
                    <div key={`${item.caption}-${gIdx}`} className="space-y-1.5">
                      {img ? (
                        <StyledWebImageCard image={img} heightClass="h-36" />
                      ) : (
                        <div
                          className="h-28 flex items-center justify-center text-xs"
                          style={{ backgroundColor: theme.surfaceAlt, border: `1px dashed ${theme.surfaceBorder}`, color: theme.muted }}
                        >
                          {item.caption}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 px-0.5">
                        <span className="text-[11px] font-medium truncate" style={{ color: theme.text }}>
                          {item.caption}
                        </span>
                        {item.tag && (
                          <span className="text-[10px] font-bold shrink-0" style={{ color: theme.accent }}>
                            {item.tag}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </StyledWindow>
          );
        }

        if (section.type === 'stats') {
          return (
            <div
              key={`stats-${idx}`}
              className={`grid gap-2.5 ${isNarrow || compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}
            >
              {section.items.map((st, sIdx) => (
                <StyledWindow key={`${st.label}-${sIdx}`} theme={theme} alt className="p-3.5 text-center">
                  <div className="text-xl font-extrabold" style={{ ...headingStyle, color: theme.accent }}>
                    {st.value}
                  </div>
                  <div className="text-[10.5px] font-medium mt-0.5" style={{ color: theme.muted }}>
                    {st.label}
                  </div>
                </StyledWindow>
              ))}
            </div>
          );
        }

        if (section.type === 'steps') {
          return (
            <StyledWindow key={`steps-${idx}`} theme={theme} title={section.heading || 'Ablauf'} className="p-4 space-y-3">
              {section.heading && theme.windowChrome !== 'minecraft' && theme.windowChrome !== 'retro-os' && theme.windowChrome !== 'terminal' && (
                <h2 className="text-sm font-bold" style={headingStyle}>
                  {section.heading}
                </h2>
              )}
              <div className="space-y-2.5">
                {section.items.map((st, sIdx) => (
                  <div key={`${st.title}-${sIdx}`} className="flex items-start gap-3">
                    <span
                      className="w-7 h-7 shrink-0 flex items-center justify-center text-xs font-extrabold"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.accentText,
                        borderRadius: theme.windowChrome === 'minecraft' ? '0px' : `${Math.min(8, theme.buttonRadius)}px`,
                      }}
                    >
                      {st.step}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold" style={headingStyle}>
                        {st.title}
                      </div>
                      <p className="text-xs leading-relaxed mt-0.5" style={{ color: theme.muted }}>
                        {st.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </StyledWindow>
          );
        }

        if (section.type === 'text-window') {
          return (
            <StyledWindow key={`txt-${idx}`} theme={theme} title={section.title} className="p-4 sm:p-5 space-y-3">
              {theme.windowChrome !== 'minecraft' && theme.windowChrome !== 'retro-os' && theme.windowChrome !== 'terminal' && (
                <h2 className="text-base font-bold" style={headingStyle}>
                  {section.title}
                </h2>
              )}
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: theme.muted }}>
                {section.body}
              </p>
              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-1 text-xs" style={{ color: theme.text }}>
                  {section.bullets.map((b, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2">
                      <span style={{ color: theme.accent }} aria-hidden="true">▸</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
              {section.buttonLabel && (
                <button
                  type="button"
                  className="px-3.5 py-2 text-xs font-bold"
                  style={getThemeButtonStyle(theme, true)}
                >
                  {section.buttonLabel}
                </button>
              )}
            </StyledWindow>
          );
        }

        if (section.type === 'form') {
          return (
            <StyledWindow key={`form-${idx}`} theme={theme} title={section.title} className="p-4 sm:p-5">
              {theme.windowChrome !== 'minecraft' && theme.windowChrome !== 'retro-os' && theme.windowChrome !== 'terminal' && (
                <h2 className="text-base font-bold" style={headingStyle}>
                  {section.title}
                </h2>
              )}
              <p className="text-xs mt-1 mb-3" style={{ color: theme.muted }}>
                {section.subtitle}
              </p>
              {formSent ? (
                <div className="p-3 text-xs font-semibold flex items-center justify-between gap-2" style={{ backgroundColor: theme.surfaceAlt, border: `1px solid ${theme.accent}` }}>
                  <span>{section.successText}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormSent(false);
                      setFormName('');
                      setFormEmail('');
                    }}
                    className="underline cursor-pointer shrink-0"
                    style={{ color: theme.accent }}
                  >
                    Zurück
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setFormSent(true);
                  }}
                  className={`grid gap-2.5 ${isNarrow || compact ? 'grid-cols-1' : 'grid-cols-[1fr_1fr_auto]'} items-end`}
                >
                  <label className="block space-y-1 text-[11px] font-semibold">
                    <span>{section.fieldLabel}</span>
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder={section.placeholder}
                      className="w-full h-9 px-2.5 text-xs outline-none"
                      style={{
                        backgroundColor: 'rgba(0,0,0,0.22)',
                        color: theme.text,
                        border: `2px solid ${theme.surfaceBorder}`,
                        borderRadius: theme.windowChrome === 'minecraft' ? '0px' : `${Math.min(8, theme.buttonRadius)}px`,
                      }}
                    />
                  </label>
                  <label className="block space-y-1 text-[11px] font-semibold">
                    <span>{section.emailLabel}</span>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="name@beispiel.de"
                      className="w-full h-9 px-2.5 text-xs outline-none"
                      style={{
                        backgroundColor: 'rgba(0,0,0,0.22)',
                        color: theme.text,
                        border: `2px solid ${theme.surfaceBorder}`,
                        borderRadius: theme.windowChrome === 'minecraft' ? '0px' : `${Math.min(8, theme.buttonRadius)}px`,
                      }}
                    />
                  </label>
                  <button
                    type="submit"
                    className="h-9 px-4 text-xs font-bold whitespace-nowrap"
                    style={getThemeButtonStyle(theme, true)}
                  >
                    {section.submitLabel}
                  </button>
                </form>
              )}
            </StyledWindow>
          );
        }

        return null;
      })}

      {/* Zusätzliche Banner-Bilder, falls die KI Bilder ohne Section-ID erzeugt hat */}
      {unusedBannerImages.map((img) => (
        <StyledWebImageCard key={img.id} image={img} heightClass="h-44 sm:h-52" />
      ))}

      {/* Footer */}
      <footer
        className="pt-3 text-[11px] flex flex-wrap items-center justify-between gap-2 border-t"
        style={{ borderColor: theme.surfaceBorder, color: theme.muted }}
      >
        <span>{layout.footerNote}</span>
        <span className="opacity-80">KI-Aufbau: {layout.tabLabel}</span>
      </footer>
    </div>
  );
};
