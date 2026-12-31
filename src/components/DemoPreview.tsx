import React, { useRef, useState } from 'react';
import { DEMO_TEMPLATES } from '../data/templates';
import {
  AiCreationsState,
  AiFreeCanvas,
  AppearanceMode,
  ColorFocusState,
  DemoTemplateId,
  DeviceMode,
} from '../types/style';
import {
  getAiFontStack,
  getImageFilterStyle,
  getImageFrameContainerStyle,
  getThemeBackgroundPatternStyle,
  isSafeHttpsImageUrl,
  resolveEffectiveAiTheme,
} from '../utils/aiCreations';
import { composeMixStyles } from '../utils/styleEngine';
import { CustomAiLayoutRenderer } from './CustomAiLayoutRenderer';
import { CanvasVariantUiState, FreeAiCanvasRenderer } from './FreeAiCanvasRenderer';
import { InteractiveFxLayer } from './InteractiveFxLayer';
import { StickerLayer } from './StickerLayer';
import { ClubLayout } from './demoLayouts/ClubLayout';
import { PortfolioLayout } from './demoLayouts/PortfolioLayout';
import { ProfileLayout } from './demoLayouts/ProfileLayout';
import { ShopLayout } from './demoLayouts/ShopLayout';
import { DemoLayoutProps } from './demoLayouts/shared';

interface DemoPreviewProps {
  activeIds: string[];
  colorFocus: ColorFocusState;
  templateId: DemoTemplateId;
  deviceMode?: DeviceMode;
  appearance?: AppearanceMode;
  compact?: boolean;
  fullscreen?: boolean;
  aiCreations?: AiCreationsState;
  useCustomLayout?: boolean;
  useFreeCanvas?: boolean;
  canvasVariantState?: CanvasVariantUiState | null;
  onUpdateFreeCanvas?: (canvasId: string, patch: Partial<AiFreeCanvas>) => void;
  onGenerateCanvasVariant?: (canvas: AiFreeCanvas, targetAppearance: AppearanceMode) => void;
  onDismissCanvasVariantError?: () => void;
  onOpenApiKeySettings?: () => void;
}

/**
 * Realistische, interaktive Live-Demo-Webseite.
 * Unterstützt alle 4 Standard-Seitentypen, einen komplett freien KI-Aufbau,
 * eine komplett freie KI-Leinwand (HTML/CSS/JS in sicherer Sandbox),
 * eigene KI-Looks (z. B. Minecraft, Retro-OS, Terminal) und Web-Bilder mit
 * Rahmen, Durchsichtigkeit, Weichzeichner, Pixel-Look u. v. m.
 */
export const DemoPreview: React.FC<DemoPreviewProps> = ({
  activeIds,
  colorFocus,
  templateId,
  deviceMode = 'desktop',
  appearance = 'light',
  compact = false,
  fullscreen = false,
  aiCreations,
  useCustomLayout = false,
  useFreeCanvas = false,
  canvasVariantState = null,
  onUpdateFreeCanvas,
  onGenerateCanvasVariant,
  onDismissCanvasVariantError,
  onOpenApiKeySettings,
}) => {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const template = DEMO_TEMPLATES[templateId];
  const composed = composeMixStyles(activeIds, colorFocus, undefined, appearance);
  const effectiveTheme = resolveEffectiveAiTheme(aiCreations);
  const activeFreeCanvas =
    useFreeCanvas && aiCreations?.freeCanvases?.length
      ? aiCreations.freeCanvases.find((c) => c.id === aiCreations.activeCanvasId) ??
        aiCreations.freeCanvases[0]
      : null;
  const activeCustomLayout =
    !activeFreeCanvas && useCustomLayout && aiCreations?.customLayouts.length
      ? aiCreations.customLayouts.find((l) => l.id === aiCreations.activeLayoutId) ??
        aiCreations.customLayouts[0]
      : null;
  const webImages = aiCreations?.webImages ?? [];
  const bgImages = webImages.filter((i) => i.placement === 'background' && isSafeHttpsImageUrl(i.url));
  const floatingImages = webImages.filter((i) => i.placement === 'floating' && isSafeHttpsImageUrl(i.url));
  const standardBannerImages =
    !activeCustomLayout
      ? webImages.filter(
          (i) =>
            (i.placement === 'hero' || i.placement === 'banner' || i.placement === 'card') &&
            isSafeHttpsImageUrl(i.url),
        )
      : [];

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

  const resetForm = () => {
    setSubmitted(false);
    setNameInput('');
    setEmailInput('');
    setFormError('');
  };

  const frameWidthClass = fullscreen || compact
    ? 'w-full'
    : deviceMode === 'mobile'
      ? 'max-w-[390px] mx-auto'
      : deviceMode === 'tablet'
        ? 'max-w-[768px] mx-auto'
        : 'w-full';

  const isNarrow = compact || (!fullscreen && deviceMode === 'mobile');
  const isMedium = !fullscreen && deviceMode === 'tablet';

  const layoutProps: DemoLayoutProps = {
    template,
    appearance,
    compact,
    isNarrow,
    isMedium,
    form: {
      nameInput,
      emailInput,
      submitted,
      formError,
      setNameInput,
      setEmailInput,
      handleSubmit,
      resetForm,
    },
  };

  const themeVars: React.CSSProperties = effectiveTheme
    ? ({
        ...getThemeBackgroundPatternStyle(effectiveTheme),
        '--sm-bg': effectiveTheme.bg,
        '--sm-surface': effectiveTheme.surface,
        '--sm-surface-2': effectiveTheme.surfaceAlt,
        '--sm-text': effectiveTheme.text,
        '--sm-muted': effectiveTheme.muted,
        '--sm-accent': effectiveTheme.accent,
        '--sm-accent-2': effectiveTheme.accent2,
        '--sm-accent-text': effectiveTheme.accentText,
        '--sm-border': effectiveTheme.surfaceBorder,
        '--sm-radius': `${effectiveTheme.cardRadius}px`,
        '--sm-btn-radius': `${effectiveTheme.buttonRadius}px`,
        '--sm-font-body': getAiFontStack(effectiveTheme.fontFamily),
        '--sm-font-display': getAiFontStack(effectiveTheme.fontFamily),
        color: effectiveTheme.text,
        fontFamily: getAiFontStack(effectiveTheme.fontFamily),
        imageRendering: effectiveTheme.pixelated ? 'pixelated' : undefined,
      } as React.CSSProperties)
    : {};

  if (activeFreeCanvas) {
    return (
      <div
        className={`${frameWidthClass} transition-all duration-300`}
        data-testid={compact ? 'demo-preview-compact' : fullscreen ? 'demo-preview-fullscreen' : 'demo-preview-frame'}
        data-device={fullscreen ? 'desktop' : deviceMode}
      >
        <div
          ref={previewRef}
          className={
            fullscreen
              ? 'min-h-screen w-full overflow-hidden'
              : `rounded-2xl border ${appearance === 'dark' ? 'border-white/15' : 'border-black/10'} shadow-sm overflow-hidden`
          }
          data-testid={compact ? undefined : 'demo-preview-canvas'}
          data-template={`canvas:${activeFreeCanvas.id}`}
          data-appearance={appearance}
          data-active-count={activeIds.length}
          data-ai-theme={activeFreeCanvas.title}
        >
          <FreeAiCanvasRenderer
            canvas={activeFreeCanvas}
            webImages={webImages}
            appearance={appearance}
            fullscreen={fullscreen}
            compact={compact}
            variantState={canvasVariantState}
            onUpdateCanvas={onUpdateFreeCanvas}
            onGenerateAppearanceVariant={onGenerateCanvasVariant}
            onDismissVariantError={onDismissCanvasVariantError}
            onOpenApiKeySettings={onOpenApiKeySettings}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${frameWidthClass} transition-all duration-300`}
      data-testid={compact ? 'demo-preview-compact' : fullscreen ? 'demo-preview-fullscreen' : 'demo-preview-frame'}
      data-device={fullscreen ? 'desktop' : deviceMode}
    >
      <div
        ref={previewRef}
        className={`${composed.classNames.join(' ')} ${
          fullscreen
            ? 'min-h-screen w-full rounded-none border-0 shadow-none'
            : `rounded-2xl border ${appearance === 'dark' ? 'border-white/15' : 'border-black/10'} shadow-sm`
        }`}
        style={{ ...(composed.cssVars as React.CSSProperties), ...themeVars }}
        data-testid={compact ? undefined : 'demo-preview-canvas'}
        data-template={activeCustomLayout ? `ai:${activeCustomLayout.id}` : templateId}
        data-appearance={appearance}
        data-active-count={activeIds.length}
        data-ai-theme={effectiveTheme?.name ?? 'none'}
        data-color-focus={colorFocus.enabled ? `${colorFocus.name}:${colorFocus.strength}` : 'off'}
        data-interactive-fx={composed.interactiveEffectIds.join(',')}
      >
        {/* Ebene 0: Muster, Licht-Atmosphären & Hintergrund-Web-Bilder */}
        <div className="sm-bg-layer" aria-hidden="true" />
        {bgImages.map((img) => (
          <div key={img.id} aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            <img
              src={img.url}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full block"
              style={getImageFilterStyle(img)}
            />
            {img.overlayTint && (
              <div className="absolute inset-0" style={{ backgroundColor: img.overlayTint }} />
            )}
          </div>
        ))}
        <div className="sm-fx-layer" aria-hidden="true" />

        {/* Zusätzliche KI-Atmosphäre (Scanlines, Vignette, CRT-Glow, Pixel-Flocken …) */}
        {effectiveTheme?.extraEffect === 'scanlines' && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-[1]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px)',
            }}
          />
        )}
        {effectiveTheme?.extraEffect === 'vignette' && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-[1]"
            style={{ boxShadow: 'inset 0 0 110px rgba(0,0,0,0.65)' }}
          />
        )}
        {effectiveTheme?.extraEffect === 'crt-glow' && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none z-[1]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,255,140,0.05) 0px, rgba(0,255,140,0.05) 1px, transparent 1px, transparent 4px)',
              boxShadow: `inset 0 0 70px ${effectiveTheme.accent}`,
              opacity: 0.45,
            }}
          />
        )}

        {/* Ebene 1: Frei verstreute Themen-Sticker & schwebende Web-Bilder */}
        <StickerLayer stickerSetIds={composed.stickerSetIds} compact={compact} />
        {!compact &&
          floatingImages.slice(0, 3).map((img, i) => (
            <div
              key={img.id}
              className={`absolute pointer-events-none z-[12] ${
                i === 0 ? 'top-20 right-4 w-36' : i === 1 ? 'bottom-16 left-4 w-32' : 'top-1/2 right-6 w-28'
              }`}
              style={getImageFrameContainerStyle({ ...img, widthPercent: 100 })}
            >
              <img
                src={img.url}
                alt={img.alt}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-24 block"
                style={getImageFilterStyle(img)}
              />
            </div>
          ))}

        {/* Ebene 2: Eigener KI-Aufbau oder eine der 4 Standard-Seitenarchitekturen */}
        {activeCustomLayout ? (
          <CustomAiLayoutRenderer
            layout={activeCustomLayout}
            theme={effectiveTheme!}
            webImages={webImages}
            isNarrow={isNarrow}
            isMedium={isMedium}
            compact={compact}
          />
        ) : (
          <>
            {standardBannerImages.length > 0 && (
              <div className={`relative z-10 px-4 sm:px-6 pt-4 grid gap-3 ${standardBannerImages.length > 1 && !isNarrow ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {standardBannerImages.slice(0, 2).map((img) => (
                  <figure key={img.id} className="mx-auto" style={getImageFrameContainerStyle(img)}>
                    <div className="relative w-full h-40 sm:h-48 overflow-hidden">
                      <img
                        src={img.url}
                        alt={img.alt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full block"
                        style={getImageFilterStyle(img)}
                      />
                      {img.overlayTint && (
                        <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: img.overlayTint }} />
                      )}
                    </div>
                  </figure>
                ))}
              </div>
            )}
            {templateId === 'profile' && <ProfileLayout {...layoutProps} />}
            {templateId === 'club' && <ClubLayout {...layoutProps} />}
            {templateId === 'portfolio' && <PortfolioLayout {...layoutProps} />}
            {templateId === 'shop' && <ShopLayout {...layoutProps} />}
          </>
        )}

        {/* Ebene 3: Interaktive Maus-, Klick-, Hover- & Scroll-Effekte */}
        <InteractiveFxLayer
          effectIds={composed.interactiveEffectIds}
          palette={composed.focusPalette}
          appearance={appearance}
          hostRef={previewRef}
          compact={compact}
        />
      </div>
    </div>
  );
};
