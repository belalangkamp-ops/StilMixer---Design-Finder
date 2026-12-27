import React, { useRef, useState } from 'react';
import { DEMO_TEMPLATES } from '../data/templates';
import { AppearanceMode, ColorFocusState, DemoTemplateId, DeviceMode } from '../types/style';
import { composeMixStyles } from '../utils/styleEngine';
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
}

/**
 * Realistische, interaktive Live-Demo-Webseite.
 * Jeder der 4 Seitentypen nutzt eine eigene, echte Seitenarchitektur und
 * reagiert sofort auf alle Design-Bausteine, die Grundfarbe sowie die
 * 20 interaktiven Maus-/Klick-/Hover-/Scroll-Effekte.
 */
export const DemoPreview: React.FC<DemoPreviewProps> = ({
  activeIds,
  colorFocus,
  templateId,
  deviceMode = 'desktop',
  appearance = 'light',
  compact = false,
  fullscreen = false,
}) => {
  const previewRef = useRef<HTMLDivElement | null>(null);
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
        style={composed.cssVars as React.CSSProperties}
        data-testid={compact ? undefined : 'demo-preview-canvas'}
        data-template={templateId}
        data-appearance={appearance}
        data-active-count={activeIds.length}
        data-color-focus={colorFocus.enabled ? `${colorFocus.name}:${colorFocus.strength}` : 'off'}
        data-interactive-fx={composed.interactiveEffectIds.join(',')}
      >
        {/* Ebene 0: Muster & Licht-Atmosphären */}
        <div className="sm-bg-layer" aria-hidden="true" />
        <div className="sm-fx-layer" aria-hidden="true" />

        {/* Ebene 1: Frei verstreute Themen-Sticker */}
        <StickerLayer stickerSetIds={composed.stickerSetIds} compact={compact} />

        {/* Ebene 2: Template-spezifische Seitenarchitektur */}
        {templateId === 'profile' && <ProfileLayout {...layoutProps} />}
        {templateId === 'club' && <ClubLayout {...layoutProps} />}
        {templateId === 'portfolio' && <PortfolioLayout {...layoutProps} />}
        {templateId === 'shop' && <ShopLayout {...layoutProps} />}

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
