import React, { useEffect, useRef } from 'react';
import { AppearanceMode, InteractiveEffectId } from '../types/style';
import { computeEffectPalette } from '../utils/styleEngine';

interface InteractiveFxLayerProps {
  effectIds: InteractiveEffectId[];
  palette: ReturnType<typeof computeEffectPalette>;
  appearance: AppearanceMode;
  hostRef: React.RefObject<HTMLDivElement | null>;
  compact?: boolean;
}

type ParticleKind =
  | 'dot'
  | 'sparkle'
  | 'confetti'
  | 'ripple'
  | 'bubble'
  | 'heart'
  | 'snow'
  | 'firefly'
  | 'pixel'
  | 'petal'
  | 'shockwave'
  | 'electric';

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rot: number;
  vRot: number;
  extra?: number;
  segments?: { dx: number; dy: number }[];
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
  color: string;
}

const CANVAS_EFFECTS = new Set<InteractiveEffectId>([
  'cursor-particles',
  'cursor-sparkles',
  'click-confetti',
  'click-ripple',
  'cursor-bubbles',
  'cursor-hearts',
  'cursor-snow',
  'cursor-fireflies',
  'cursor-comet',
  'cursor-electric',
  'cursor-matrix',
  'cursor-petals',
  'cursor-orbit',
  'click-shockwave',
]);

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.34;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.9, -s * 0.35, -s * 0.45, -s, 0, -s * 0.42);
  ctx.bezierCurveTo(s * 0.45, -s, s * 0.9, -s * 0.35, 0, s * 0.35);
  ctx.closePath();
  ctx.fill();
}

function makeBoltSegments(len: number): { dx: number; dy: number }[] {
  const angle = Math.random() * Math.PI * 2;
  const steps = 4;
  const pts: { dx: number; dy: number }[] = [];
  let cx = 0;
  let cy = 0;
  for (let i = 1; i <= steps; i++) {
    const dist = (len / steps) * i;
    const jitter = (Math.random() - 0.5) * 16;
    cx = Math.cos(angle) * dist + Math.sin(angle) * jitter;
    cy = Math.sin(angle) * dist - Math.cos(angle) * jitter;
    pts.push({ dx: cx, dy: cy });
  }
  return pts;
}

/**
 * Interaktive Effekt-Ebene für die Live-Vorschau.
 * Unterstützt 20 Maus-, Klick-, Hover- & Scroll-Reaktionen mit
 * bedarfsgesteuertem requestAnimationFrame (0 % Leerlauf-Last).
 */
export const InteractiveFxLayer: React.FC<InteractiveFxLayerProps> = ({
  effectIds,
  palette,
  appearance,
  hostRef,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const effectsRef = useRef<Set<InteractiveEffectId>>(new Set(effectIds));
  const paletteRef = useRef(palette);
  const appearanceRef = useRef(appearance);

  effectsRef.current = new Set(effectIds);
  paletteRef.current = palette;
  appearanceRef.current = appearance;

  const hasAnyEffect = effectIds.length > 0 && !compact;
  const hasCanvasEffect = hasAnyEffect && effectIds.some((id) => CANVAS_EFFECTS.has(id));
  const hasScrollProgress = hasAnyEffect && effectIds.includes('scroll-progress');
  const hasSpotlight = hasAnyEffect && effectIds.includes('cursor-spotlight');
  const hasFlashlight = hasAnyEffect && effectIds.includes('cursor-flashlight');
  const hasAuroraOrb = hasAnyEffect && effectIds.includes('cursor-aurora-orb');

  useEffect(() => {
    const host = hostRef.current;
    if (!host || compact || effectIds.length === 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const colors = () => {
      const p = paletteRef.current;
      return [p.c1, p.c2, p.c3, p.c4];
    };
    const pickColor = (i?: number) => {
      const arr = colors();
      if (typeof i === 'number') return arr[Math.abs(i) % arr.length];
      return arr[Math.floor(Math.random() * arr.length)];
    };

    const particles: Particle[] = [];
    const trail: TrailPoint[] = [];
    let pointerX = -999;
    let pointerY = -999;
    let pointerInside = false;
    let lastSpawnAt = 0;
    let lastMoveAt = 0;
    let orbitAngle = 0;
    let rafId = 0;
    let running = false;
    let activeCard: HTMLElement | null = null;
    let splitTimeout: number | undefined;
    let totalSpawned = 0;

    // Seed initial position centered so CSS spotlights/orbs look good before first hover
    host.style.setProperty('--sm-mx', '50%');
    host.style.setProperty('--sm-my', '36%');
    host.style.setProperty('--sm-ifx-active', '0');

    const syncCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return { w: 0, h: 0 };
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      return { w, h };
    };

    const resetCardTransform = () => {
      if (activeCard) {
        activeCard.style.removeProperty('--sm-tilt-x');
        activeCard.style.removeProperty('--sm-tilt-y');
        activeCard.style.removeProperty('--sm-mag-x');
        activeCard.style.removeProperty('--sm-mag-y');
        activeCard.style.removeProperty('--sm-card-mx');
        activeCard.style.removeProperty('--sm-card-my');
        activeCard.removeAttribute('data-ifx-hover');
        activeCard = null;
      }
    };

    const updateCanvasStats = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.dataset.ifxParticles = String(particles.length);
        canvas.dataset.ifxSpawned = String(totalSpawned);
      }
    };

    const spawnBurst = (x: number, y: number, isClick: boolean) => {
      if (prefersReducedMotion) return;
      const fx = effectsRef.current;
      const rect = host.getBoundingClientRect();

      if (isClick && fx.has('click-confetti')) {
        for (let i = 0; i < 28; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 2.4 + Math.random() * 5.2;
          particles.push({
            kind: 'confetti',
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 2.6,
            size: 5 + Math.random() * 4.5,
            life: 1,
            maxLife: 52 + Math.random() * 28,
            color: pickColor(i),
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.28,
          });
          totalSpawned += 1;
        }
      }

      if (isClick && fx.has('click-ripple')) {
        for (let r = 0; r < 2; r++) {
          particles.push({
            kind: 'ripple',
            x,
            y,
            vx: 0,
            vy: 0,
            size: 8 + r * 6,
            life: 1,
            maxLife: 42 + r * 14,
            color: pickColor(r + 1),
            rot: 0,
            vRot: 0,
            extra: 110 + r * 32,
          });
          totalSpawned += 1;
        }
      }

      if (isClick && fx.has('click-shockwave')) {
        particles.push({
          kind: 'shockwave',
          x,
          y,
          vx: 0,
          vy: 0,
          size: 10,
          life: 1,
          maxLife: 30,
          color: pickColor(0),
          rot: 0,
          vRot: 0,
          extra: 155,
        });
        totalSpawned += 1;
        host.classList.add('sm-ifx-split-flash');
        if (splitTimeout) window.clearTimeout(splitTimeout);
        splitTimeout = window.setTimeout(() => {
          host.classList.remove('sm-ifx-split-flash');
        }, 210);
      }

      if (isClick && fx.has('cursor-electric')) {
        for (let b = 0; b < 5; b++) {
          particles.push({
            kind: 'electric',
            x,
            y,
            vx: 0,
            vy: 0,
            size: 28 + Math.random() * 24,
            life: 1,
            maxLife: 12 + Math.random() * 6,
            color: b % 2 === 0 ? '#fef08a' : pickColor(b),
            rot: 0,
            vRot: 0,
            segments: makeBoltSegments(34 + Math.random() * 26),
          });
          totalSpawned += 1;
        }
      }

      if (!isClick && fx.has('cursor-particles')) {
        for (let i = 0; i < 2; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.6 + Math.random() * 1.9;
          particles.push({
            kind: 'dot',
            x: x + (Math.random() - 0.5) * 6,
            y: y + (Math.random() - 0.5) * 6,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.3,
            size: 2.6 + Math.random() * 3.4,
            life: 1,
            maxLife: 34 + Math.random() * 18,
            color: pickColor(),
            rot: 0,
            vRot: 0,
          });
          totalSpawned += 1;
        }
      }

      if (!isClick && fx.has('cursor-sparkles')) {
        for (let i = 0; i < 2; i++) {
          particles.push({
            kind: 'sparkle',
            x: x + (Math.random() - 0.5) * 20,
            y: y + (Math.random() - 0.5) * 20,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -0.4 - Math.random() * 0.9,
            size: 5 + Math.random() * 6.5,
            life: 1,
            maxLife: 28 + Math.random() * 20,
            color: i === 0 ? (appearanceRef.current === 'dark' ? '#fef08a' : pickColor(1)) : pickColor(),
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.08,
          });
          totalSpawned += 1;
        }
      }

      if (!isClick && fx.has('cursor-bubbles')) {
        particles.push({
          kind: 'bubble',
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.7,
          vy: -0.9 - Math.random() * 1.1,
          size: 6 + Math.random() * 9,
          life: 1,
          maxLife: 62 + Math.random() * 28,
          color: pickColor(),
          rot: Math.random() * Math.PI * 2,
          vRot: 0.06,
        });
        totalSpawned += 1;
      }

      if (!isClick && fx.has('cursor-hearts')) {
        particles.push({
          kind: 'heart',
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.9,
          vy: -1.1 - Math.random() * 0.9,
          size: 7 + Math.random() * 5,
          life: 1,
          maxLife: 52 + Math.random() * 20,
          color: pickColor(0),
          rot: (Math.random() - 0.5) * 0.5,
          vRot: (Math.random() - 0.5) * 0.02,
        });
        totalSpawned += 1;
      }

      if (!isClick && fx.has('cursor-snow')) {
        particles.push({
          kind: 'snow',
          x: Math.random() * Math.max(rect.width, 1),
          y: Math.max(0, Math.min(rect.height, y - 40 + (Math.random() - 0.5) * 80)),
          vx: (Math.random() - 0.5) * 0.5,
          vy: 0.7 + Math.random() * 1.1,
          size: 2.5 + Math.random() * 3.5,
          life: 1,
          maxLife: 95 + Math.random() * 45,
          color: appearanceRef.current === 'dark' ? '#f0f9ff' : '#bae6fd',
          rot: Math.random() * Math.PI,
          vRot: 0.02,
        });
        totalSpawned += 1;
      }

      if (!isClick && fx.has('cursor-fireflies')) {
        if (particles.filter((p) => p.kind === 'firefly').length < 22) {
          particles.push({
            kind: 'firefly',
            x: x + (Math.random() - 0.5) * 110,
            y: y + (Math.random() - 0.5) * 110,
            vx: (Math.random() - 0.5) * 0.9,
            vy: (Math.random() - 0.5) * 0.9,
            size: 3.5 + Math.random() * 3,
            life: 1,
            maxLife: 110 + Math.random() * 60,
            color: appearanceRef.current === 'dark' ? '#fde047' : pickColor(1),
            rot: Math.random() * Math.PI * 2,
            vRot: 0.12,
          });
          totalSpawned += 1;
        }
      }

      if (!isClick && fx.has('cursor-comet')) {
        trail.push({ x, y, life: 1, color: pickColor(trail.length) });
        if (trail.length > 26) trail.shift();
        totalSpawned += 1;
      }

      if (!isClick && fx.has('cursor-electric')) {
        particles.push({
          kind: 'electric',
          x,
          y,
          vx: 0,
          vy: 0,
          size: 22,
          life: 1,
          maxLife: 9 + Math.random() * 4,
          color: pickColor(2),
          rot: 0,
          vRot: 0,
          segments: makeBoltSegments(20 + Math.random() * 18),
        });
        totalSpawned += 1;
      }

      if (!isClick && fx.has('cursor-matrix')) {
        for (let i = 0; i < 2; i++) {
          particles.push({
            kind: 'pixel',
            x: Math.round((x + (Math.random() - 0.5) * 20) / 4) * 4,
            y: Math.round((y + (Math.random() - 0.5) * 12) / 4) * 4,
            vx: (Math.random() - 0.5) * 0.4,
            vy: 0.9 + Math.random() * 1.8,
            size: Math.random() > 0.5 ? 5 : 3.5,
            life: 1,
            maxLife: 42 + Math.random() * 24,
            color: pickColor(i + 2),
            rot: 0,
            vRot: 0,
          });
          totalSpawned += 1;
        }
      }

      if (!isClick && fx.has('cursor-petals')) {
        particles.push({
          kind: 'petal',
          x: x + (Math.random() - 0.5) * 24,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 0.9 + 0.35,
          vy: 0.8 + Math.random() * 0.9,
          size: 6 + Math.random() * 4,
          life: 1,
          maxLife: 72 + Math.random() * 34,
          color: pickColor(0),
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.08,
        });
        totalSpawned += 1;
      }

      // Cap total particles to keep rendering buttery smooth
      if (particles.length > 160) {
        particles.splice(0, particles.length - 160);
      }
      updateCanvasStats();
    };

    const tick = () => {
      const canvas = canvasRef.current;
      const fx = effectsRef.current;
      if (!canvas) {
        running = false;
        return;
      }
      const { w, h } = syncCanvasSize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        running = false;
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Comet ribbon trail
      if (trail.length > 1 && fx.has('cursor-comet')) {
        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const t = i / trail.length;
          ctx.save();
          ctx.strokeStyle = curr.color;
          ctx.globalAlpha = Math.max(0, curr.life * t * 0.85);
          ctx.lineWidth = Math.max(1.2, t * 7.5);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
          ctx.restore();
        }
      }
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.045;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }

      // Orbiting dots around pointer while recently active
      const pointerFresh = pointerInside && performance.now() - lastMoveAt < 3200;
      if (fx.has('cursor-orbit') && pointerFresh && !prefersReducedMotion) {
        orbitAngle += 0.065;
        const count = 5;
        for (let i = 0; i < count; i++) {
          const a = orbitAngle + (i * Math.PI * 2) / count;
          const r = 24 + Math.sin(orbitAngle * 1.4 + i) * 5;
          const ox = pointerX + Math.cos(a) * r;
          const oy = pointerY + Math.sin(a) * r;
          ctx.save();
          ctx.fillStyle = pickColor(i);
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.arc(ox, oy, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= 1 / p.maxLife;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        if (p.kind === 'confetti') {
          p.vy += 0.14;
          p.vx *= 0.985;
        } else if (p.kind === 'bubble') {
          p.vx += Math.sin(p.rot) * 0.04;
          p.rot += p.vRot;
        } else if (p.kind === 'snow' && pointerInside) {
          const dx = p.x - pointerX;
          const dy = p.y - pointerY;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < 82) {
            const push = (82 - dist) / 82;
            p.vx += (dx / dist) * push * 0.25;
            p.vy += (dy / dist) * push * 0.12;
          }
          p.vx *= 0.96;
        } else if (p.kind === 'firefly' && pointerInside) {
          p.rot += p.vRot;
          const dx = pointerX - p.x;
          const dy = pointerY - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 18 && dist < 260) {
            p.vx += (dx / dist) * 0.04;
            p.vy += (dy / dist) * 0.04;
          }
          p.vx *= 0.965;
          p.vy *= 0.965;
        } else if (p.kind === 'petal') {
          p.vx += Math.sin(p.rot * 1.6) * 0.035;
          p.vx *= 0.98;
          p.rot += p.vRot;
        } else if (p.kind === 'sparkle' || p.kind === 'heart') {
          p.rot += p.vRot;
        }

        p.x += p.vx;
        p.y += p.vy;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));

        if (p.kind === 'dot') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'sparkle') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          drawStar(ctx, p.size * (0.4 + p.life * 0.6));
        } else if (p.kind === 'confetti') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          p.rot += p.vRot;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else if (p.kind === 'ripple') {
          const progress = 1 - p.life;
          const radius = p.size + progress * (p.extra ?? 110);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, 3 * p.life);
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'shockwave') {
          const progress = 1 - p.life;
          const radius = p.size + progress * (p.extra ?? 155);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.5, 6 * p.life);
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = pickColor(3);
          ctx.globalAlpha = Math.max(0, p.life * 0.65);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius * 0.78, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'bubble') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.25, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'heart') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          drawHeart(ctx, p.size * (0.6 + p.life * 0.4));
        } else if (p.kind === 'snow') {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'firefly') {
          const glow = 0.45 + 0.55 * Math.abs(Math.sin(p.rot));
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life * glow));
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'pixel') {
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        } else if (p.kind === 'petal') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'electric' && p.segments) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.8 * p.life;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          for (const seg of p.segments) {
            ctx.lineTo(p.x + seg.dx, p.y + seg.dy);
          }
          ctx.stroke();
        }

        ctx.restore();
      }

      updateCanvasStats();

      const keepOrbiting = fx.has('cursor-orbit') && pointerFresh && !prefersReducedMotion;
      if (particles.length > 0 || trail.length > 0 || keepOrbiting) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    const ensureLoop = () => {
      if (!running && canvasRef.current) {
        running = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointerX = x;
      pointerY = y;
      pointerInside = true;
      lastMoveAt = performance.now();

      host.style.setProperty('--sm-mx', `${((x / rect.width) * 100).toFixed(2)}%`);
      host.style.setProperty('--sm-my', `${((y / rect.height) * 100).toFixed(2)}%`);
      host.style.setProperty('--sm-ifx-active', '1');

      const fx = effectsRef.current;

      // 3D card tilt / magnetic hover
      if ((fx.has('card-3d-tilt') || fx.has('card-magnetic')) && !prefersReducedMotion) {
        const target = (e.target as HTMLElement | null)?.closest('.sm-card, .sm-btn-primary') as HTMLElement | null;
        if (target && host.contains(target)) {
          if (activeCard && activeCard !== target) resetCardTransform();
          activeCard = target;
          const cardRect = target.getBoundingClientRect();
          const cx = (e.clientX - cardRect.left) / Math.max(cardRect.width, 1);
          const cy = (e.clientY - cardRect.top) / Math.max(cardRect.height, 1);
          const nx = (cx - 0.5) * 2; // -1..1
          const ny = (cy - 0.5) * 2;
          target.setAttribute('data-ifx-hover', 'true');
          target.style.setProperty('--sm-card-mx', `${(cx * 100).toFixed(1)}%`);
          target.style.setProperty('--sm-card-my', `${(cy * 100).toFixed(1)}%`);
          if (fx.has('card-3d-tilt') && target.classList.contains('sm-card')) {
            target.style.setProperty('--sm-tilt-x', `${(-ny * 6.5).toFixed(2)}deg`);
            target.style.setProperty('--sm-tilt-y', `${(nx * 6.5).toFixed(2)}deg`);
          }
          if (fx.has('card-magnetic')) {
            target.style.setProperty('--sm-mag-x', `${(nx * 5).toFixed(2)}px`);
            target.style.setProperty('--sm-mag-y', `${(ny * 4).toFixed(2)}px`);
          }
        } else {
          resetCardTransform();
        }
      }

      const now = performance.now();
      if (now - lastSpawnAt >= 28) {
        lastSpawnAt = now;
        spawnBurst(x, y, false);
        ensureLoop();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointerX = x;
      pointerY = y;
      pointerInside = true;
      lastMoveAt = performance.now();
      spawnBurst(x, y, true);
      ensureLoop();
    };

    const onPointerLeave = () => {
      pointerInside = false;
      host.style.setProperty('--sm-ifx-active', '0');
      resetCardTransform();
    };

    const updateScrollProgress = () => {
      if (!progressBarRef.current) return;
      const scroller = host.closest('.sm-scroll, main') as HTMLElement | null;
      let pct = 0;
      if (scroller && scroller.scrollHeight > scroller.clientHeight + 8) {
        pct = scroller.scrollTop / (scroller.scrollHeight - scroller.clientHeight);
      } else {
        const rect = host.getBoundingClientRect();
        const viewH = window.innerHeight || 1;
        const total = rect.height + viewH;
        pct = (viewH - rect.top) / Math.max(total, 1);
      }
      const clamped = Math.max(0.08, Math.min(1, pct));
      progressBarRef.current.style.transform = `scaleX(${clamped.toFixed(4)})`;
      progressBarRef.current.dataset.scrollPct = String(Math.round(clamped * 100));
    };

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerdown', onPointerDown, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const scroller = host.closest('.sm-scroll, main') as HTMLElement | null;
    if (hasScrollProgress) {
      updateScrollProgress();
      scroller?.addEventListener('scroll', updateScrollProgress, { passive: true });
      window.addEventListener('scroll', updateScrollProgress, { passive: true });
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (splitTimeout) window.clearTimeout(splitTimeout);
      resetCardTransform();
      host.classList.remove('sm-ifx-split-flash');
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('pointerleave', onPointerLeave);
      scroller?.removeEventListener('scroll', updateScrollProgress);
      window.removeEventListener('scroll', updateScrollProgress);
    };
  }, [hostRef, compact, effectIds.join(','), hasScrollProgress]);

  if (!hasAnyEffect) return null;

  return (
    <>
      {hasSpotlight && <div className="sm-ifx-spotlight-layer" aria-hidden="true" />}
      {hasAuroraOrb && <div className="sm-ifx-aurora-orb-layer" aria-hidden="true" />}
      {hasFlashlight && <div className="sm-ifx-flashlight-layer" aria-hidden="true" />}
      {hasScrollProgress && (
        <div className="sm-ifx-scroll-track" aria-hidden="true">
          <div ref={progressBarRef} className="sm-ifx-scroll-bar" data-scroll-pct="8" />
        </div>
      )}
      {hasCanvasEffect && (
        <canvas
          ref={canvasRef}
          className="sm-ifx-canvas"
          aria-hidden="true"
          data-testid="interactive-fx-canvas"
          data-ifx-particles="0"
          data-ifx-spawned="0"
        />
      )}
    </>
  );
};
