import { DEMO_TEMPLATES } from '../data/templates';
import { STYLE_CATEGORIES } from '../data/categories';
import { STYLE_BLOCKS_BY_ID } from '../data/blocks';
import {
  AppearanceMode,
  ColorFocusState,
  DemoTemplateId,
  ExperienceMode,
  ReferenceImage,
  StyleBlock,
} from '../types/style';
import { composeMixStyles, computeEffectPalette } from './styleEngine';

/**
 * Hilfsfunktion: Löst CSS-Farben (inkl. color-mix() oder oklch()) verlässlich
 * über den Browser in einen gültigen Canvas-Farbwert auf.
 */
function resolveColor(value: string | undefined, fallback: string): string {
  if (!value || !value.trim()) return fallback;
  const trimmed = value.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed)) return trimmed;
  if (typeof document === 'undefined') return fallback;
  try {
    const probe = document.createElement('span');
    probe.style.color = trimmed;
    probe.style.position = 'fixed';
    probe.style.opacity = '0';
    probe.style.pointerEvents = 'none';
    document.body.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    document.body.removeChild(probe);
    return computed || fallback;
  } catch {
    return fallback;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0 || maxLines <= 0) return [];

  const lines: string[] = [];
  let current = '';
  let truncated = false;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else if (lines.length < maxLines - 1) {
      if (current) lines.push(current);
      current = word;
    } else {
      // Letzte erlaubte Zeile: sauber mit Auslassungspunkten abschließen
      truncated = true;
      break;
    }
  }
  if (current) {
    lines.push(current);
  }
  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 0 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

interface SerializedSticker {
  relX: number;
  relY: number;
  width: number;
  height: number;
  rotDeg: number;
  svgDataUrl: string;
}

function captureStickersFromDom(previewEl: HTMLElement | null): SerializedSticker[] {
  if (!previewEl) return [];
  const hostRect = previewEl.getBoundingClientRect();
  if (hostRect.width <= 0 || hostRect.height <= 0) return [];

  const nodes = Array.from(previewEl.querySelectorAll('.sm-sticker-item'));
  const result: SerializedSticker[] = [];
  const serializer = new XMLSerializer();

  for (const node of nodes) {
    const svg = node.querySelector('svg');
    if (!svg) continue;
    const rect = node.getBoundingClientRect();
    const cloned = svg.cloneNode(true) as SVGSVGElement;
    if (!cloned.getAttribute('xmlns')) {
      cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    cloned.setAttribute('width', '64');
    cloned.setAttribute('height', '64');
    const svgText = serializer.serializeToString(cloned);
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;

    // Drehung aus CSS-Variable oder inline style auslesen
    const inlineStyle = (node as HTMLElement).style;
    const rawRot = inlineStyle.getPropertyValue('--stk-rot') || '0deg';
    const rotDeg = Number.parseFloat(rawRot) || 0;

    result.push({
      relX: (rect.left + rect.width / 2 - hostRect.left) / hostRect.width,
      relY: (rect.top + rect.height / 2 - hostRect.top) / hostRect.height,
      width: Math.max(40, Math.min(72, (rect.width / hostRect.width) * 1200)),
      height: Math.max(40, Math.min(72, (rect.height / hostRect.height) * 740)),
      rotDeg,
      svgDataUrl,
    });
  }
  return result;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawPatternOverlay(
  ctx: CanvasRenderingContext2D,
  classSet: Set<string>,
  x: number,
  y: number,
  w: number,
  h: number,
  isDark: boolean,
  accent: string,
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 22);
  ctx.clip();

  const subtle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)';

  if (classSet.has('sm-pat-dot-grid')) {
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.16)';
    for (let px = x + 16; px < x + w; px += 22) {
      for (let py = y + 16; py < y + h; py += 22) {
        ctx.beginPath();
        ctx.arc(px, py, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (classSet.has('sm-pat-graph-paper') || classSet.has('sm-pat-mm-paper')) {
    const step = classSet.has('sm-pat-mm-paper') ? 16 : 28;
    ctx.strokeStyle = subtle;
    ctx.lineWidth = 1;
    for (let px = x; px < x + w; px += step) {
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + h);
      ctx.stroke();
    }
    for (let py = y; py < y + h; py += step) {
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
    }
  } else if (classSet.has('sm-pat-ruled-lines')) {
    ctx.strokeStyle = subtle;
    ctx.lineWidth = 1;
    for (let py = y + 26; py < y + h; py += 26) {
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
    }
  } else if (classSet.has('sm-pat-stripes')) {
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
    ctx.lineWidth = 12;
    for (let px = x - h; px < x + w + h; px += 34) {
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px + h, y + h);
      ctx.stroke();
    }
  } else if (classSet.has('sm-pat-stars')) {
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.45)' : accent;
    for (let i = 0; i < 42; i++) {
      const sx = x + ((i * 197 + 43) % Math.max(100, w));
      const sy = y + ((i * 131 + 29) % Math.max(100, h));
      const sr = (i % 3) + 1.2;
      ctx.globalAlpha = 0.25 + (i % 4) * 0.15;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (classSet.has('sm-pat-confetti')) {
    const colors = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#a855f7'];
    for (let i = 0; i < 36; i++) {
      const cx = x + ((i * 173 + 31) % Math.max(100, w));
      const cy = y + ((i * 109 + 57) % Math.max(100, h));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * 0.7) % Math.PI);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(-5, -2.5, 10, 5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export interface PreviewPngOptions {
  activeIds: string[];
  colorFocus: ColorFocusState;
  appearance: AppearanceMode;
  mode: ExperienceMode;
  templateId: DemoTemplateId;
  previewElement: HTMLElement | null;
}

/**
 * Erzeugt lokal im Browser ein scharfes Beispiel-Foto (`design-beispiel-vorschau.png`)
 * der aktuellen Live-Demo-Vorschau inkl. Grundfarbe, Hell/Dunkel, Glas-/RGB-Effekten
 * und den aktuell aktiven Die-Cut-Stickern.
 */
export async function renderPreviewPng(options: PreviewPngOptions): Promise<string> {
  const { activeIds, colorFocus, appearance, mode, templateId, previewElement } = options;
  const W = 1280;
  const H = 880;
  const padOuter = 32;
  const captionH = 48;
  const frameX = padOuter;
  const frameY = padOuter;
  const frameW = W - padOuter * 2;
  const frameH = H - padOuter - captionH - 12;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D konnte nicht gestartet werden.');

  const isDark = appearance === 'dark';
  const composed = composeMixStyles(activeIds, colorFocus, STYLE_BLOCKS_BY_ID, appearance);
  const classSet = new Set(composed.classNames);
  const template = DEMO_TEMPLATES[templateId];
  const palette = computeEffectPalette(colorFocus);

  // Äußerer Hintergrund (Workbench-Tönung)
  ctx.fillStyle = isDark ? '#0b1120' : '#f1f5f9';
  ctx.fillRect(0, 0, W, H);

  // Live-Farben aus dem echten DOM übernehmen (oder sauber ableiten)
  const previewStyle = previewElement ? getComputedStyle(previewElement) : null;
  const headlineEl = previewElement?.querySelector('.sm-headline') ?? null;
  const sublineEl = previewElement?.querySelector('.sm-subline') ?? null;
  const cardEl = previewElement?.querySelector('.sm-card') ?? null;
  const badgeEl = previewElement?.querySelector('.sm-badge') ?? null;
  const primaryBtnEl = previewElement?.querySelector('.sm-btn-primary') ?? null;

  const bgColor = resolveColor(
    previewStyle?.backgroundColor,
    isDark ? '#0f172a' : '#ffffff',
  );
  const textColor = resolveColor(
    headlineEl ? getComputedStyle(headlineEl).color : undefined,
    isDark ? '#f1f5f9' : '#0f172a',
  );
  const mutedColor = resolveColor(
    sublineEl ? getComputedStyle(sublineEl).color : undefined,
    isDark ? '#cbd5e1' : '#475569',
  );
  const accentColor = resolveColor(
    primaryBtnEl ? getComputedStyle(primaryBtnEl).backgroundColor : palette.accent,
    palette.accent,
  );
  const accentTextColor = resolveColor(
    primaryBtnEl ? getComputedStyle(primaryBtnEl).color : undefined,
    '#ffffff',
  );
  const badgeBg = resolveColor(
    badgeEl ? getComputedStyle(badgeEl).backgroundColor : undefined,
    isDark ? 'rgba(56,189,248,0.22)' : '#e0f2fe',
  );
  const badgeColor = resolveColor(
    badgeEl ? getComputedStyle(badgeEl).color : undefined,
    isDark ? '#e0f2fe' : '#0369a1',
  );
  const radiusRaw = Number.parseFloat(
    cardEl ? getComputedStyle(cardEl).borderTopLeftRadius : '14',
  );
  const cardRadius = Number.isNaN(radiusRaw) ? 14 : Math.min(28, Math.max(0, radiusRaw));
  const hasGlass = classSet.has('sm-surf-liquid-glass') || classSet.has('sm-surf-frosted-glass');
  const hasRgbFlow = classSet.has('sm-fx-rgb-flow');
  const hasNeonGlow = classSet.has('sm-fx-neon-glow');
  const hasAurora = classSet.has('sm-fx-aurora') || classSet.has('sm-fx-biolum') || classSet.has('sm-fx-duotone-glow');

  // Vorschau-Rahmen + Schatten
  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 22);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.restore();

  // Clip für Inhalt innerhalb des Vorschau-Rahmens
  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 22);
  ctx.clip();

  // Optionale Farb-Fokus Tönung
  if (colorFocus.enabled && colorFocus.strength > 0) {
    ctx.fillStyle = resolveColor(palette.bgTint, isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)');
    ctx.globalAlpha = Math.min(0.28, (colorFocus.strength / 100) * 0.24);
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.globalAlpha = 1;
  }

  // Licht-Atmosphären (Aurora / Biolum / Spotlight / Laser-Grid)
  if (hasAurora) {
    const g1 = ctx.createRadialGradient(frameX + frameW * 0.2, frameY + frameH * 0.16, 20, frameX + frameW * 0.2, frameY + frameH * 0.16, 440);
    g1.addColorStop(0, palette.c3);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = isDark ? 0.34 : 0.22;
    ctx.fillStyle = g1;
    ctx.fillRect(frameX, frameY, frameW, frameH);

    const g2 = ctx.createRadialGradient(frameX + frameW * 0.82, frameY + frameH * 0.25, 20, frameX + frameW * 0.82, frameY + frameH * 0.25, 420);
    g2.addColorStop(0, palette.c4);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.globalAlpha = 1;
  }

  if (classSet.has('sm-fx-laser-grid')) {
    ctx.strokeStyle = palette.c4;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1;
    for (let px = frameX; px < frameX + frameW; px += 38) {
      ctx.beginPath();
      ctx.moveTo(px, frameY);
      ctx.lineTo(px, frameY + frameH);
      ctx.stroke();
    }
    for (let py = frameY; py < frameY + frameH; py += 38) {
      ctx.beginPath();
      ctx.moveTo(frameX, py);
      ctx.lineTo(frameX + frameW, py);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Muster-Overlay
  drawPatternOverlay(ctx, classSet, frameX, frameY, frameW, frameH, isDark, accentColor);

  // Echte SVG-Sticker aus der Live-Vorschau übernehmen
  const stickers = captureStickersFromDom(previewElement);
  for (const stk of stickers) {
    const img = await loadImage(stk.svgDataUrl);
    if (!img) continue;
    let sx = frameX + stk.relX * frameW;
    const sy = frameY + stk.relY * frameH;
    // Sticker außerhalb des linken/zentralen Hero-Textblocks halten, damit weiße Die-Cut-Ränder keinen Text verdecken
    const inHeroTextZone = stk.relY > 0.14 && stk.relY < 0.49 && stk.relX < 0.72;
    if (inHeroTextZone) {
      sx = frameX + Math.max(frameW - 64, frameW * (0.79 + (stk.relX % 0.16)));
    }
    const size = Math.max(44, Math.min(60, stk.width));
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((stk.rotDeg * Math.PI) / 180);
    ctx.globalAlpha = inHeroTextZone ? 0.92 : 1;
    ctx.shadowColor = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.18)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    drawRoundedRect(ctx, -size / 2, -size / 2, size, size, 15);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.drawImage(img, -size * 0.36, -size * 0.36, size * 0.72, size * 0.72);
    ctx.restore();
  }

  const drawCardSurface = (cx: number, cy: number, cw: number, ch: number, r = cardRadius) => {
    ctx.save();
    if (hasNeonGlow) {
      ctx.shadowColor = palette.c3;
      ctx.shadowBlur = 18;
    } else if (hasGlass) {
      ctx.shadowColor = isDark ? 'rgba(0,0,0,0.34)' : 'rgba(15,23,42,0.1)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
    }
    drawRoundedRect(ctx, cx, cy, cw, ch, r);
    if (hasGlass) {
      const grad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
      if (isDark) {
        grad.addColorStop(0, 'rgba(15,23,42,0.82)');
        grad.addColorStop(1, 'rgba(30,41,59,0.72)');
      } else {
        grad.addColorStop(0, 'rgba(255,255,255,0.82)');
        grad.addColorStop(1, 'rgba(241,245,249,0.68)');
      }
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = isDark ? 'rgba(30,41,59,0.92)' : 'rgba(248,250,252,0.94)';
    }
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (hasRgbFlow) {
      const borderGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
      borderGrad.addColorStop(0, palette.c1);
      borderGrad.addColorStop(0.35, palette.c2);
      borderGrad.addColorStop(0.7, palette.c3);
      borderGrad.addColorStop(1, palette.c4);
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 2.2;
    } else if (hasNeonGlow) {
      ctx.strokeStyle = palette.c3;
      ctx.lineWidth = 2;
    } else {
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.32)' : 'rgba(15,23,42,0.14)';
      ctx.lineWidth = 1.25;
    }
    ctx.stroke();
    ctx.restore();
  };

  const innerX = frameX + 46;
  const innerW = frameW - 92;

  // Navigation
  const navY = frameY + 28;
  const navH = 58;
  drawCardSurface(innerX, navY, innerW, navH, Math.min(20, cardRadius + 4));
  ctx.fillStyle = textColor;
  ctx.font = '700 20px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(template.brand, innerX + 24, navY + navH / 2);

  // Nav-Links mittig
  ctx.fillStyle = mutedColor;
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  let lx = innerX + 340;
  for (const link of template.navLinks.slice(0, 4)) {
    ctx.fillText(link, lx, navY + navH / 2);
    lx += ctx.measureText(link).width + 32;
  }

  // Nav CTA Button
  const ctaW = 112;
  const ctaH = 36;
  drawRoundedRect(ctx, innerX + innerW - ctaW - 14, navY + (navH - ctaH) / 2, ctaW, ctaH, Math.min(12, cardRadius));
  ctx.fillStyle = accentColor;
  ctx.fill();
  ctx.fillStyle = accentTextColor;
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(template.navCta, innerX + innerW - ctaW / 2 - 14, navY + navH / 2);
  ctx.textAlign = 'left';

  // Hero Badge
  const badgeY = navY + navH + 28;
  ctx.font = '600 12.5px "Plus Jakarta Sans", sans-serif';
  const badgeTextW = ctx.measureText(template.badge).width;
  const badgeW = badgeTextW + 24;
  drawRoundedRect(ctx, innerX, badgeY, badgeW, 28, 999);
  ctx.fillStyle = badgeBg;
  ctx.fill();
  ctx.strokeStyle = badgeColor;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = badgeColor;
  ctx.fillText(template.badge, innerX + 12, badgeY + 14);

  // Hero Headline
  const headlineY = badgeY + 44;
  ctx.fillStyle = textColor;
  ctx.font = '800 40px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'top';
  const headlineLines = wrapText(ctx, template.headline, innerW * 0.78, 2);
  headlineLines.forEach((line, idx) => {
    ctx.fillText(line, innerX, headlineY + idx * 46);
  });

  // Hero Subline
  const subY = headlineY + headlineLines.length * 46 + 10;
  ctx.fillStyle = mutedColor;
  ctx.font = '400 16px "Plus Jakarta Sans", sans-serif';
  const subLines = wrapText(ctx, template.subline, innerW * 0.76, 2);
  subLines.forEach((line, idx) => {
    ctx.fillText(line, innerX, subY + idx * 23);
  });

  // Hero Buttons
  const btnY = subY + subLines.length * 23 + 20;
  ctx.font = '600 14.5px "Plus Jakarta Sans", sans-serif';
  const pBtnW = ctx.measureText(template.primaryBtn).width + 38;
  drawRoundedRect(ctx, innerX, btnY, pBtnW, 44, Math.min(14, cardRadius));
  ctx.fillStyle = accentColor;
  ctx.fill();
  ctx.fillStyle = accentTextColor;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(template.primaryBtn, innerX + pBtnW / 2, btnY + 22);

  const sBtnX = innerX + pBtnW + 14;
  const sBtnW = ctx.measureText(template.secondaryBtn).width + 38;
  drawCardSurface(sBtnX, btnY, sBtnW, 44, Math.min(14, cardRadius));
  ctx.fillStyle = textColor;
  ctx.fillText(template.secondaryBtn, sBtnX + sBtnW / 2, btnY + 22);
  ctx.textAlign = 'left';

  // Info-Box
  const infoY = btnY + 62;
  const infoH = 68;
  drawCardSurface(innerX, infoY, innerW, infoH);
  ctx.beginPath();
  ctx.arc(innerX + 28, infoY + 25, 9, 0, Math.PI * 2);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = accentColor;
  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('i', innerX + 28, infoY + 25);
  ctx.textAlign = 'left';
  ctx.fillStyle = textColor;
  ctx.font = '700 14.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(template.infoTitle, innerX + 48, infoY + 24);
  ctx.fillStyle = mutedColor;
  ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
  const infoLine = wrapText(ctx, template.infoBody, innerW - 72, 1)[0] ?? '';
  ctx.fillText(infoLine, innerX + 48, infoY + 46);

  // 3-Spalten Karten-Grid
  const gridY = infoY + infoH + 20;
  const gap = 18;
  const cardW = (innerW - gap * 2) / 3;
  const cardH = 148;
  template.cards.slice(0, 3).forEach((card, idx) => {
    const cx = innerX + idx * (cardW + gap);
    drawCardSurface(cx, gridY, cardW, cardH);
    ctx.textBaseline = 'top';
    ctx.fillStyle = mutedColor;
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.kicker, cx + 20, gridY + 16);

    ctx.fillStyle = textColor;
    ctx.font = '700 17.5px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(wrapText(ctx, card.title, cardW - 40, 1)[0] ?? '', cx + 20, gridY + 36);

    ctx.fillStyle = mutedColor;
    ctx.font = '400 12.5px "Plus Jakarta Sans", sans-serif';
    const cardLines = wrapText(ctx, card.text, cardW - 40, 3);
    cardLines.forEach((l, li) => {
      ctx.fillText(l, cx + 20, gridY + 62 + li * 17.5);
    });

    ctx.fillStyle = mutedColor;
    ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(card.meta, cx + 20, gridY + cardH - 22);
  });

  // Statistik-Leiste (immer vollständig sichtbar mit Randabstand unten)
  const statsH = 72;
  const statsY = Math.min(gridY + cardH + 18, frameY + frameH - statsH - 24);
  drawCardSurface(innerX, statsY, innerW, statsH);
  const colW = innerW / 4;
  template.stats.slice(0, 4).forEach((stat, idx) => {
    const sx = innerX + idx * colW + 24;
    ctx.textBaseline = 'top';
    ctx.fillStyle = textColor;
    ctx.font = '800 24px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(stat.value, sx, statsY + 14);
    ctx.fillStyle = mutedColor;
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(stat.label, sx, statsY + 45);
  });

  ctx.restore();

  // Äußerer RGB-Flow- oder Standard-Rahmen
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 22);
  if (hasRgbFlow) {
    const rgbGrad = ctx.createLinearGradient(frameX, frameY, frameX + frameW, frameY + frameH);
    rgbGrad.addColorStop(0, palette.c1);
    rgbGrad.addColorStop(0.35, palette.c2);
    rgbGrad.addColorStop(0.7, palette.c3);
    rgbGrad.addColorStop(1, palette.c4);
    ctx.strokeStyle = rgbGrad;
    ctx.lineWidth = 4;
  } else {
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.3)' : 'rgba(15,23,42,0.14)';
    ctx.lineWidth = 1.5;
  }
  ctx.stroke();

  // Dezente Legende unterhalb der Vorschau
  const metaY = H - captionH / 2;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
  ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
  const colorLabel = colorFocus.enabled
    ? `Grundfarbe: ${colorFocus.name} (${colorFocus.strength} %)`
    : 'Grundfarbe: Aus (freies Spektrum)';
  ctx.fillText(
    `StilMixer · Beispiel-Vorschau · ${appearance === 'dark' ? 'Dunkel' : 'Hell'} · Modus: ${mode === 'simple' ? 'Einfach' : mode === 'medium' ? 'Mittel' : 'Erweitert'} · ${colorLabel}`,
    padOuter,
    metaY,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText(`${activeIds.length} aktive Bausteine`, W - padOuter, metaY);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

export interface DesignBriefPngOptions {
  activeIds: string[];
  colorFocus: ColorFocusState;
  appearance: AppearanceMode;
  mode: ExperienceMode;
  templateId: DemoTemplateId;
  referenceImages: Pick<ReferenceImage, 'name'>[];
}

/**
 * Erzeugt lokal im Browser einen kompakten, leicht lesbaren „Design-Steckbrief" als PNG-Bild.
 */
export async function renderDesignBriefPng(options: DesignBriefPngOptions): Promise<string> {
  const { activeIds, colorFocus, appearance, mode, templateId, referenceImages } = options;
  const W = 1200;
  const H = 820;
  const isDark = appearance === 'dark';
  const palette = computeEffectPalette(colorFocus);
  const blocks = activeIds
    .map((id) => STYLE_BLOCKS_BY_ID[id])
    .filter((b): b is StyleBlock => Boolean(b));

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D konnte nicht gestartet werden.');

  // Hintergrund
  ctx.fillStyle = isDark ? '#0b1120' : '#f8fafc';
  ctx.fillRect(0, 0, W, H);

  // Hauptkarte
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 24);
  ctx.fillStyle = isDark ? '#111827' : '#ffffff';
  ctx.fill();
  ctx.strokeStyle = isDark ? '#1f2937' : '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Farbakzent-Streifen oben
  const topGrad = ctx.createLinearGradient(32, 32, W - 32, 32);
  topGrad.addColorStop(0, palette.c1);
  topGrad.addColorStop(0.35, palette.c2);
  topGrad.addColorStop(0.7, palette.c3);
  topGrad.addColorStop(1, palette.c4);
  ctx.save();
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 24);
  ctx.clip();
  ctx.fillStyle = topGrad;
  ctx.fillRect(32, 32, W - 64, 10);
  ctx.restore();

  // Kopfzeile
  ctx.textBaseline = 'top';
  ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
  ctx.font = '800 34px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('StilMixer – Design-Steckbrief', 68, 68);

  ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
  ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `Modus: ${mode === 'simple' ? 'Einfach' : mode === 'medium' ? 'Mittel' : 'Erweitert'}   ·   Darstellung: ${isDark ? 'Dunkel (Dark Mode)' : 'Hell (Light Mode)'}   ·   Vorlage: ${DEMO_TEMPLATES[templateId].label}`,
    68,
    114,
  );

  // Grundfarbe & Effektspektrum-Box
  drawRoundedRect(ctx, 68, 162, W - 136, 108, 16);
  ctx.fillStyle = isDark ? '#0f172a' : '#f1f5f9';
  ctx.fill();
  ctx.strokeStyle = isDark ? '#1e293b' : '#cbd5e1';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Farbmuster-Kreis
  ctx.beginPath();
  ctx.arc(116, 216, 28, 0, Math.PI * 2);
  ctx.fillStyle = colorFocus.enabled ? colorFocus.hex : topGrad;
  ctx.fill();
  ctx.strokeStyle = isDark ? '#ffffff' : '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    colorFocus.enabled
      ? `Grundfarbe: ${colorFocus.name} (${colorFocus.hex}) · ${colorFocus.strength} % Fokus`
      : 'Grundfarbe: Aus (freies Farbspektrum / voller Regenbogen)',
    164,
    182,
  );

  // Spektrum-Balken
  drawRoundedRect(ctx, 164, 222, W - 268, 16, 8);
  const specGrad = ctx.createLinearGradient(164, 0, W - 104, 0);
  specGrad.addColorStop(0, palette.c1);
  specGrad.addColorStop(0.35, palette.c2);
  specGrad.addColorStop(0.7, palette.c3);
  specGrad.addColorStop(1, palette.c4);
  ctx.fillStyle = specGrad;
  ctx.fill();

  // Aktive Bausteine nach Kategorien
  let y = 298;
  ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Aktive Bausteine (${blocks.length})`, 68, y);
  y += 38;

  if (blocks.length === 0) {
    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Basis-Ansicht (keine Spezial-Bausteine ausgewählt).', 68, y);
    y += 36;
  } else {
    for (const cat of STYLE_CATEGORIES) {
      const catBlocks = blocks.filter((b) => b.categoryId === cat.id);
      if (catBlocks.length === 0) continue;
      if (y > H - 190) break;

      ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
      ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(cat.shortLabel.toUpperCase(), 68, y + 6);

      let cx = 250;
      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      for (const block of catBlocks) {
        const chipW = ctx.measureText(block.name).width + 26;
        if (cx + chipW > W - 68) {
          cx = 250;
          y += 40;
          if (y > H - 180) break;
        }
        drawRoundedRect(ctx, cx, y, chipW, 30, 8);
        ctx.fillStyle = isDark ? '#1e293b' : '#f1f5f9';
        ctx.fill();
        ctx.strokeStyle = isDark ? '#334155' : '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
        ctx.fillText(block.name, cx + 13, y + 7);
        cx += chipW + 10;
      }
      y += 48;
    }
  }

  // Referenzbilder-Hinweis & Schutz-Hinweis unten
  const footerBoxY = H - 144;
  drawRoundedRect(ctx, 68, footerBoxY, W - 136, 84, 14);
  ctx.fillStyle = isDark ? 'rgba(16,185,129,0.12)' : '#ecfdf5';
  ctx.fill();
  ctx.strokeStyle = isDark ? 'rgba(52,211,153,0.4)' : '#6ee7b7';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = isDark ? '#6ee7b7' : '#065f46';
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Schutz-Hinweis für die KI:', 92, footerBoxY + 18);

  ctx.fillStyle = isDark ? '#d1fae5' : '#064e3b';
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  const refNote =
    referenceImages.length > 0
      ? ` · Geschützte Referenzbilder: ${referenceImages.map((r) => r.name).join(', ')}`
      : '';
  const line = wrapText(
    ctx,
    `Alle bestehenden Bilder, Referenz-Assets und bisherigen Stil-Vorgaben unbedingt beibehalten und nicht ersetzen.${refNote}`,
    W - 184,
    2,
  );
  line.forEach((l, i) => {
    ctx.fillText(l, 92, footerBoxY + 42 + i * 19);
  });

  return canvas.toDataURL('image/png');
}

/**
 * Erzeugt ein kompaktes JPEG-Vorschaubild der aktuellen Demo-Webseite
 * (max. 768px breit) für den KI-Assistenten — ohne externe Bibliotheken
 * und sparsam im Token- und Übertragungsverbrauch.
 */
export async function captureCompactPreviewJpeg(
  options: PreviewPngOptions,
  maxWidth = 768,
  quality = 0.72,
): Promise<{ mimeType: 'image/jpeg'; data: string; dataUrl: string }> {
  const pngDataUrl = await renderPreviewPng(options);
  const img = await loadImage(pngDataUrl);
  if (!img || img.width <= 0 || img.height <= 0) {
    throw new Error('Vorschaubild konnte nicht geladen werden.');
  }

  const scale = Math.min(1, maxWidth / img.width);
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetW;
  outCanvas.height = targetH;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('Canvas-Kontext für Vorschaubild nicht verfügbar.');
  }

  outCtx.fillStyle = options.appearance === 'dark' ? '#0f172a' : '#ffffff';
  outCtx.fillRect(0, 0, targetW, targetH);
  outCtx.drawImage(img, 0, 0, targetW, targetH);

  const dataUrl = outCanvas.toDataURL('image/jpeg', quality);
  const prefix = 'data:image/jpeg;base64,';
  const base64 = dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl.split(',')[1] || '';
  if (!base64) {
    throw new Error('Base64-Export des Vorschaubildes fehlgeschlagen.');
  }

  return {
    mimeType: 'image/jpeg',
    data: base64,
    dataUrl,
  };
}

/** Löst einen sauberen lokalen PNG-Download im Browser aus. */
export function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Liest ein vom Nutzer ausgewähltes Referenzbild sicher lokal ein und skaliert
 * sehr große Fotos auf max. 640px Kantenlänge, damit localStorage schlank bleibt.
 */
export function readReferenceImageFile(file: File): Promise<ReferenceImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Bildformat wird nicht unterstützt.'));
      img.onload = () => {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            dataUrl: rawUrl,
            width: img.width,
            height: img.height,
            createdAt: Date.now(),
          });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressedUrl =
          file.type === 'image/png' && scale === 1
            ? rawUrl
            : canvas.toDataURL('image/jpeg', 0.82);
        resolve({
          id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          dataUrl: compressedUrl,
          width: targetW,
          height: targetH,
          createdAt: Date.now(),
        });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
