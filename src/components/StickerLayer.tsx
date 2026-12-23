import React from 'react';
import { STICKER_SETS } from '../data/stickers';
import { StickerIconSpec } from '../types/style';

/**
 * Feste, harmonisch verteilte Anker-Positionen im Hintergrund,
 * damit Sticker lebendig wirken, aber den Haupttext nie überladen.
 */
const SCATTER_SLOTS = [
  { top: '2.5%', left: '1.2%', rot: -14, scale: 1.0, delay: '0s' },
  { top: '3.5%', right: '1.6%', rot: 12, scale: 0.98, delay: '0.4s' },
  { top: '20%', right: '3.2%', rot: -10, scale: 1.08, delay: '0.8s' },
  { top: '36%', left: '0.8%', rot: 10, scale: 0.9, delay: '1.1s' },
  { top: '42%', right: '1.2%', rot: 14, scale: 0.96, delay: '0.2s' },
  { top: '62%', left: '1.0%', rot: -9, scale: 0.94, delay: '1.4s' },
  { top: '66%', right: '1.4%', rot: -13, scale: 1.02, delay: '0.6s' },
  { top: '86%', left: '2.2%', rot: 11, scale: 0.96, delay: '1.0s' },
  { top: '87%', right: '2.5%', rot: -12, scale: 0.92, delay: '1.7s' },
  { top: '12%', right: '16%', rot: 8, scale: 0.84, delay: '0.9s' },
  { top: '53%', left: '33%', rot: -8, scale: 0.8, delay: '1.3s' },
  { top: '92%', left: '46%', rot: 7, scale: 0.86, delay: '0.5s' },
];

/** Rendert ein einzelnes liebevoll gestaltetes Vektor-Icon im 64×64 Feld. */
function StickerSvg({ spec }: { spec: StickerIconSpec }) {
  const { kind, color, accent } = spec;

  switch (kind) {
    case 'trampoline-jump':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <ellipse cx="32" cy="52" rx="22" ry="5" fill={accent} stroke="#0f172a" strokeWidth="2.5" />
          <line x1="14" y1="52" x2="12" y2="59" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="50" y1="52" x2="52" y2="59" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="32" cy="14" r="5.5" fill={color} stroke="#0f172a" strokeWidth="2.2" />
          <path d="M20 22 L32 27 L44 19 M32 27 L27 38 L20 35 M32 27 L38 37 L44 33" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M23 44 Q32 48 41 44" stroke={color} strokeWidth="2.2" fill="none" strokeDasharray="3 3" />
        </svg>
      );
    case 'trampoline-bed':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <rect x="8" y="24" width="48" height="16" rx="8" fill={color} stroke="#0f172a" strokeWidth="2.6" />
          <line x1="16" y1="32" x2="48" y2="32" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />
          <path d="M12 40 L10 52 M52 40 L54 52 M32 40 L32 52" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 14 L32 8 L40 14" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'spring-coil':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <path d="M18 14 H46 L18 24 H46 L18 34 H46 L18 44 H46 L32 52" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M18 14 H46 L18 24 H46 L18 34 H46 L18 44 H46 L32 52" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'gym-ribbon':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M16 50 L30 34" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M30 34 C44 16, 18 12, 34 26 C52 40, 54 14, 42 12" stroke={color} strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M30 34 C44 16, 18 12, 34 26 C52 40, 54 14, 42 12" stroke={accent} strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'gym-rings':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <line x1="22" y1="8" x2="22" y2="28" stroke="#0f172a" strokeWidth="3" />
          <line x1="42" y1="8" x2="42" y2="28" stroke="#0f172a" strokeWidth="3" />
          <circle cx="22" cy="39" r="11" fill="none" stroke={color} strokeWidth="5.5" />
          <circle cx="42" cy="39" r="11" fill="none" stroke={accent} strokeWidth="5.5" />
        </svg>
      );
    case 'football':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <circle cx="32" cy="32" r="22" fill="#fff" stroke="#0f172a" strokeWidth="3" />
          <polygon points="32,20 42,27 38,39 26,39 22,27" fill={accent} />
          <path d="M32 10 V20 M42 27 L53 23 M38 39 L45 49 M26 39 L19 49 M22 27 L11 23" stroke="#0f172a" strokeWidth="2.4" />
        </svg>
      );
    case 'basketball':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <circle cx="32" cy="32" r="22" fill={color} stroke="#0f172a" strokeWidth="3" />
          <line x1="10" y1="32" x2="54" y2="32" stroke={accent} strokeWidth="2.4" />
          <line x1="32" y1="10" x2="32" y2="54" stroke={accent} strokeWidth="2.4" />
          <path d="M17 16 Q29 32 17 48 M47 16 Q35 32 47 48" stroke={accent} strokeWidth="2.4" fill="none" />
        </svg>
      );
    case 'swim-goggles':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M8 32 H56" stroke="#0f172a" strokeWidth="3" />
          <rect x="11" y="22" width="19" height="19" rx="8" fill={accent} stroke={color} strokeWidth="3.5" />
          <rect x="34" y="22" width="19" height="19" rx="8" fill={accent} stroke={color} strokeWidth="3.5" />
          <line x1="30" y1="32" x2="34" y2="32" stroke={color} strokeWidth="4" />
        </svg>
      );
    case 'swim-wave':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M8 26 Q18 14 28 26 T48 26 T58 26" stroke={color} strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M8 40 Q18 28 28 40 T48 40 T58 40" stroke={accent} strokeWidth="5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'track-shoe':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M10 40 L18 22 L28 30 L52 34 Q56 36 54 44 H12 Q8 44 10 40 Z" fill={color} stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="12" y1="40" x2="52" y2="40" stroke="#fff" strokeWidth="2.5" />
          <path d="M16 44 L14 49 M26 44 L25 49 M38 44 L38 49 M48 44 L49 49" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'stopwatch':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <rect x="26" y="7" width="12" height="5" rx="2" fill={color} />
          <circle cx="32" cy="36" r="20" fill="#fff" stroke={color} strokeWidth="4" />
          <line x1="32" y1="36" x2="32" y2="23" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <line x1="32" y1="36" x2="42" y2="40" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'skateboard':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <rect x="8" y="26" width="48" height="10" rx="5" fill={color} stroke="#0f172a" strokeWidth="2.6" />
          <circle cx="19" cy="41" r="5" fill={accent} stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="45" cy="41" r="5" fill={accent} stroke="#0f172a" strokeWidth="2.4" />
          <line x1="18" y1="31" x2="46" y2="31" stroke="#fff" strokeWidth="2" strokeDasharray="5 3" />
        </svg>
      );
    case 'bicycle':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <circle cx="17" cy="41" r="11" fill="none" stroke="#0f172a" strokeWidth="3" />
          <circle cx="47" cy="41" r="11" fill="none" stroke="#0f172a" strokeWidth="3" />
          <path d="M17 41 L28 24 H40 L47 41 M28 24 L31 41 H17 M40 24 L43 18 H49" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'climbing-hold':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <path d="M14 42 Q12 18 32 16 Q52 14 50 38 Q48 52 28 50 Q16 49 14 42 Z" fill={color} stroke="#0f172a" strokeWidth="2.8" />
          <circle cx="30" cy="34" r="4" fill={accent} stroke="#0f172a" strokeWidth="2" />
        </svg>
      );
    case 'carabiner':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <path d="M22 14 C36 8, 48 16, 44 34 C40 50, 26 56, 20 48 C14 40, 16 20, 22 14 Z" fill="none" stroke={color} strokeWidth="6" />
          <line x1="20" y1="22" x2="18" y2="42" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'martial-belt':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <rect x="8" y="22" width="48" height="10" rx="3" fill={color} stroke="#0f172a" strokeWidth="2" />
          <rect x="44" y="22" width="7" height="10" fill={accent} />
          <path d="M28 32 L18 52 L26 52 L32 37 L38 52 L46 52 L36 32 Z" fill={color} stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
          <rect x="26" y="21" width="12" height="12" rx="3" fill={accent} stroke="#0f172a" strokeWidth="2" />
        </svg>
      );
    case 'chess-knight':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M18 50 H46 V55 H18 Z M22 50 L24 34 L16 32 L20 20 L32 10 L36 16 L46 22 L42 32 L35 30 L42 50 Z" fill={color} stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="29" cy="21" r="2" fill={accent} />
        </svg>
      );
    case 'chess-king':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <line x1="32" y1="8" x2="32" y2="20" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <line x1="26" y1="13" x2="38" y2="13" stroke={accent} strokeWidth="4" strokeLinecap="round" />
          <path d="M20 50 H44 L40 24 H24 Z" fill={color} stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="17" y="50" width="30" height="5" rx="2" fill={accent} />
        </svg>
      );
    case 'gamepad':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <rect x="8" y="20" width="48" height="24" rx="12" fill={color} stroke="#0f172a" strokeWidth="2.6" />
          <path d="M20 26 V38 M14 32 H26" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="42" cy="28" r="2.8" fill={accent} />
          <circle cx="48" cy="34" r="2.8" fill="#fde047" />
        </svg>
      );
    case 'pixel-heart':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <path d="M16 18 H28 V24 H36 V18 H48 V32 H42 V38 H36 V44 H28 V38 H22 V32 H16 Z" fill={color} stroke="#0f172a" strokeWidth="2.4" />
          <rect x="20" y="22" width="5" height="5" fill={accent} />
        </svg>
      );
    case 'headphones':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M14 36 V30 C14 19 22 12 32 12 C42 12 50 19 50 30 V36" fill="none" stroke={color} strokeWidth="5.5" strokeLinecap="round" />
          <rect x="10" y="32" width="11" height="19" rx="5" fill={accent} stroke="#0f172a" strokeWidth="2.4" />
          <rect x="43" y="32" width="11" height="19" rx="5" fill={accent} stroke="#0f172a" strokeWidth="2.4" />
        </svg>
      );
    case 'music-note':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <path d="M26 45 V16 L50 11 V40" fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="45" r="7" fill={color} stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="44" cy="40" r="7" fill={accent} stroke="#0f172a" strokeWidth="2.2" />
        </svg>
      );
    case 'paintbrush':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M48 12 L28 36" stroke={color} strokeWidth="7" strokeLinecap="round" />
          <path d="M28 34 C18 34, 14 42, 12 52 C22 50, 30 46, 30 36 Z" fill={accent} stroke="#0f172a" strokeWidth="2.4" />
        </svg>
      );
    case 'palette':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M32 12 C18 12 10 22 10 34 C10 46 20 52 30 52 C35 52 36 48 36 45 C36 42 39 40 42 40 H46 C52 40 54 34 54 28 C54 19 45 12 32 12 Z" fill={accent} stroke="#0f172a" strokeWidth="2.6" />
          <circle cx="22" cy="28" r="3.5" fill={color} />
          <circle cx="31" cy="21" r="3.5" fill="#38bdf8" />
          <circle cx="42" cy="24" r="3.5" fill="#22c55e" />
          <circle cx="22" cy="40" r="3.5" fill="#8b5cf6" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M12 16 Q22 12 32 18 Q42 12 52 16 V48 Q42 44 32 50 Q22 44 12 48 Z" fill={accent} stroke={color} strokeWidth="3.2" strokeLinejoin="round" />
          <line x1="32" y1="18" x2="32" y2="50" stroke={color} strokeWidth="2.6" />
        </svg>
      );
    case 'bookmark':
      return (
        <svg viewBox="0 0 64 64" className="w-8 h-8">
          <path d="M18 10 H46 V54 L32 43 L18 54 Z" fill={color} stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      );
    case 'camera':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M10 22 H20 L25 14 H39 L44 22 H54 V48 H10 Z" fill={color} stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="32" cy="34" r="9.5" fill={accent} stroke="#fff" strokeWidth="3" />
        </svg>
      );
    case 'aperture':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <circle cx="32" cy="32" r="20" fill={accent} stroke={color} strokeWidth="4" />
          <circle cx="32" cy="32" r="8" fill="#fff" stroke={color} strokeWidth="2.6" />
          <path d="M32 12 L40 28 M52 32 L36 40 M32 52 L24 36 M12 32 L28 24" stroke={color} strokeWidth="2.2" />
        </svg>
      );
    case 'chef-hat':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M18 36 C10 34 10 20 20 19 C22 10 42 10 44 19 C54 20 54 34 46 36 V50 H18 Z" fill="#fff" stroke={color} strokeWidth="3" strokeLinejoin="round" />
          <line x1="18" y1="43" x2="46" y2="43" stroke={color} strokeWidth="2.5" />
        </svg>
      );
    case 'whisk':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <line x1="32" y1="54" x2="32" y2="34" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="32" cy="22" rx="11" ry="14" fill="none" stroke="#0f172a" strokeWidth="2.5" />
          <ellipse cx="32" cy="22" rx="5" ry="14" fill="none" stroke={accent} strokeWidth="2.2" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <circle cx="32" cy="32" r="20" fill="#fff" stroke={color} strokeWidth="3.8" />
          <polygon points="32,16 37,32 32,48 27,32" fill={accent} stroke="#0f172a" strokeWidth="1.8" />
          <polygon points="32,16 37,32 27,32" fill={color} />
        </svg>
      );
    case 'paper-plane':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <polygon points="10,30 54,12 40,52 28,36" fill={color} stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="54" y1="12" x2="28" y2="36" stroke="#fff" strokeWidth="2" />
        </svg>
      );
    case 'flask':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <path d="M25 12 H39 V26 L52 50 H12 L25 26 Z" fill="#fff" stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M18 40 H46 L50 48 H14 Z" fill={color} />
          <circle cx="29" cy="33" r="3" fill={accent} />
        </svg>
      );
    case 'atom':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <ellipse cx="32" cy="32" rx="22" ry="9" fill="none" stroke={color} strokeWidth="2.8" />
          <ellipse cx="32" cy="32" rx="22" ry="9" transform="rotate(60 32 32)" fill="none" stroke={color} strokeWidth="2.8" />
          <ellipse cx="32" cy="32" rx="22" ry="9" transform="rotate(120 32 32)" fill="none" stroke={color} strokeWidth="2.8" />
          <circle cx="32" cy="32" r="4.5" fill={accent} />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M32 8 C42 18 44 34 40 44 H24 C20 34 22 18 32 8 Z" fill={color} stroke="#0f172a" strokeWidth="2.6" />
          <circle cx="32" cy="26" r="5" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2" />
          <path d="M24 36 L14 46 H24 M40 36 L50 46 H40" fill={accent} stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M27 44 L32 56 L37 44 Z" fill="#facc15" />
        </svg>
      );
    case 'planet':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <circle cx="32" cy="32" r="14" fill={color} stroke="#0f172a" strokeWidth="2.6" />
          <ellipse cx="32" cy="32" rx="26" ry="7" transform="rotate(-18 32 32)" fill="none" stroke={accent} strokeWidth="4" />
        </svg>
      );
    case 'cat':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M16 42 V16 L26 24 H38 L48 16 V42 C48 50 40 54 32 54 C24 54 16 50 16 42 Z" fill={color} stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="26" cy="36" r="2.6" fill="#0f172a" />
          <circle cx="38" cy="36" r="2.6" fill="#0f172a" />
          <polygon points="32,40 29,43 35,43" fill="#be185d" />
        </svg>
      );
    case 'paw':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <ellipse cx="32" cy="40" rx="12" ry="10" fill={color} stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="18" cy="24" r="5" fill={color} stroke="#0f172a" strokeWidth="2" />
          <circle cx="27" cy="17" r="5" fill={color} stroke="#0f172a" strokeWidth="2" />
          <circle cx="37" cy="17" r="5" fill={color} stroke="#0f172a" strokeWidth="2" />
          <circle cx="46" cy="24" r="5" fill={color} stroke="#0f172a" strokeWidth="2" />
        </svg>
      );
    case 'dog-face':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <ellipse cx="15" cy="30" rx="7" ry="14" transform="rotate(14 15 30)" fill={color} stroke="#0f172a" strokeWidth="2.4" />
          <ellipse cx="49" cy="30" rx="7" ry="14" transform="rotate(-14 49 30)" fill={color} stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="32" cy="34" r="16" fill={accent} stroke="#0f172a" strokeWidth="2.6" />
          <circle cx="26" cy="30" r="2.6" fill="#0f172a" />
          <circle cx="38" cy="30" r="2.6" fill="#0f172a" />
          <ellipse cx="32" cy="38" rx="4.5" ry="3.2" fill="#0f172a" />
        </svg>
      );
    case 'dog-bone':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M18 26 C12 22 10 28 14 32 C10 36 12 42 18 38 H46 C52 42 54 36 50 32 C54 28 52 22 46 26 Z" fill="#fff" stroke={color} strokeWidth="3.2" strokeLinejoin="round" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <ellipse cx="20" cy="24" rx="12" ry="10" fill={color} stroke="#0f172a" strokeWidth="2.4" />
          <ellipse cx="44" cy="24" rx="12" ry="10" fill={color} stroke="#0f172a" strokeWidth="2.4" />
          <ellipse cx="22" cy="40" rx="9" ry="8" fill={accent} stroke="#0f172a" strokeWidth="2.4" />
          <ellipse cx="42" cy="40" rx="9" ry="8" fill={accent} stroke="#0f172a" strokeWidth="2.4" />
          <line x1="32" y1="16" x2="32" y2="48" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'dino':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M14 48 H44 L48 36 L34 36 L34 18 H48 V12 H28 V32 L14 32 Z" fill={color} stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="38" cy="18" r="2" fill="#0f172a" />
          <rect x="20" y="48" width="6" height="6" fill={accent} />
          <rect x="34" y="48" width="6" height="6" fill={accent} />
        </svg>
      );
    case 'footprint':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <ellipse cx="32" cy="40" rx="11" ry="12" fill={color} stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="19" cy="22" rx="4.5" ry="7" transform="rotate(-22 19 22)" fill={color} stroke="#0f172a" strokeWidth="2" />
          <ellipse cx="32" cy="17" rx="4.5" ry="7" fill={color} stroke="#0f172a" strokeWidth="2" />
          <ellipse cx="45" cy="22" rx="4.5" ry="7" transform="rotate(22 45 22)" fill={color} stroke="#0f172a" strokeWidth="2" />
        </svg>
      );
    case 'monstera':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M32 10 C16 14 10 30 18 44 C22 50 28 50 32 48 C36 50 42 50 46 44 C54 30 48 14 32 10 Z" fill={color} stroke="#0f172a" strokeWidth="2.5" />
          <line x1="32" y1="16" x2="32" y2="56" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'flower':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <circle cx="32" cy="18" r="8" fill={color} stroke="#0f172a" strokeWidth="2" />
          <circle cx="46" cy="28" r="8" fill={color} stroke="#0f172a" strokeWidth="2" />
          <circle cx="40" cy="44" r="8" fill={color} stroke="#0f172a" strokeWidth="2" />
          <circle cx="24" cy="44" r="8" fill={color} stroke="#0f172a" strokeWidth="2" />
          <circle cx="18" cy="28" r="8" fill={color} stroke="#0f172a" strokeWidth="2" />
          <circle cx="32" cy="32" r="8" fill={accent} stroke="#0f172a" strokeWidth="2.2" />
        </svg>
      );
    case 'code-brackets':
      return (
        <svg viewBox="0 0 64 64" className="w-10 h-10">
          <path d="M22 18 L10 32 L22 46 M42 18 L54 32 L42 46 M35 14 L29 50" fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'microchip':
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <rect x="18" y="18" width="28" height="28" rx="4" fill={color} stroke="#0f172a" strokeWidth="2.6" />
          <rect x="26" y="26" width="12" height="12" rx="2" fill={accent} />
          <path d="M24 10 V18 M32 10 V18 M40 10 V18 M24 46 V54 M32 46 V54 M40 46 V54 M10 24 H18 M10 32 H18 M10 40 H18 M46 24 H54 M46 32 H54 M46 40 H54" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'star-burst':
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-9 h-9">
          <polygon
            points="32,8 39,23 55,25 43,36 46,52 32,44 18,52 21,36 9,25 25,23"
            fill={color}
            stroke="#0f172a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="31" r="4.5" fill={accent} />
        </svg>
      );
  }
}

interface StickerLayerProps {
  stickerSetIds: string[];
  compact?: boolean;
}

/**
 * Zeigt alle aktiven Themen-Sticker frei verstreut mit weißem Die-Cut-Rand,
 * leichtem Schatten und individueller Rotation im Hintergrund der Vorschau an.
 */
export const StickerLayer: React.FC<StickerLayerProps> = ({ stickerSetIds, compact = false }) => {
  if (stickerSetIds.length === 0) return null;

  // Mische alle aktiven Sticker-Sets ausgewogen über die verfügbaren Positionen
  const combinedItems: { spec: StickerIconSpec; key: string }[] = [];
  const maxSlots = compact ? 6 : SCATTER_SLOTS.length;

  let round = 0;
  while (combinedItems.length < maxSlots && round < 10) {
    let added = false;
    for (const setId of stickerSetIds) {
      const set = STICKER_SETS[setId];
      if (!set || set.items.length === 0) continue;
      const item = set.items[round % set.items.length];
      combinedItems.push({ spec: item, key: `${setId}-${round}-${combinedItems.length}` });
      added = true;
      if (combinedItems.length >= maxSlots) break;
    }
    if (!added) break;
    round += 1;
  }

  return (
    <div className="sm-sticker-layer" aria-hidden="true" data-testid="sticker-layer" data-sticker-count={combinedItems.length}>
      {combinedItems.map(({ spec, key }, index) => {
        const slot = SCATTER_SLOTS[index % SCATTER_SLOTS.length];
        return (
          <div
            key={key}
            className="sm-sticker-item absolute select-none"
            style={
              {
                top: slot.top,
                left: slot.left,
                right: slot.right,
                '--stk-rot': `${slot.rot}deg`,
                transform: `rotate(${slot.rot}deg) scale(${compact ? slot.scale * 0.72 : slot.scale})`,
                animationDelay: slot.delay,
              } as React.CSSProperties
            }
          >
            <div
              className="flex items-center justify-center rounded-2xl bg-white p-1.5"
              style={{
                border: '3px solid #ffffff',
                boxShadow: '0 6px 18px rgba(15, 23, 42, 0.16), 0 1px 3px rgba(15, 23, 42, 0.12)',
              }}
            >
              <StickerSvg spec={spec} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
