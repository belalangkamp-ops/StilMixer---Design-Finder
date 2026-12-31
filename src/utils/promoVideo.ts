export const PROMO_STORAGE_KEY = 'stilmixer.ai-promo-seen.v1';
export const PROMO_SKIP_LOCK_MS = 10_000;
export const PROMO_TOTAL_MS = 65_000;
export const DEFAULT_PROMO_SOUND_ON = true;

export type PromoSceneId = 'hero' | 'morphs' | 'features' | 'settings' | 'privacy' | 'cta';

export interface PromoScene {
  id: PromoSceneId;
  label: string;
  startMs: number;
  endMs: number;
}

export const PROMO_SCENES: PromoScene[] = [
  { id: 'hero', label: 'Der Funke', startMs: 0, endMs: 8_000 },
  { id: 'morphs', label: 'Jede Welt', startMs: 8_000, endMs: 13_000 },
  { id: 'features', label: 'KI-Power', startMs: 13_000, endMs: 24_500 },
  { id: 'settings', label: 'Setup', startMs: 24_500, endMs: 38_000 },
  { id: 'privacy', label: 'Datenschutz', startMs: 38_000, endMs: 50_500 },
  { id: 'cta', label: 'Loslegen', startMs: 50_500, endMs: PROMO_TOTAL_MS },
];

export const PROMO_SCENE_NARRATIONS: Record<PromoSceneId, string> = {
  hero: 'Ein Satz genügt. Das Design für deine Webseite entsteht live — und die KI steuert dabei direkt das gesamte Cockpit.',
  morphs: 'Aus einem Wunsch wird: Pixel, Retro, Sci-Fi — einfach alles.',
  features:
    'Volle kreative Design-Freiheit: Völlig freie Entwürfe, echte Web-Bilder, automatische Modus-Schalter und direkte Steuerung aller Webseiten-Funktionen per Chat.',
  settings:
    'So klappt es sofort: Öffne die Einstellungen. Über den direkten Link zu Google AI Studio erstellst du in unter einer Minute deinen eigenen Gemini API-Key und aktivierst die KI-Freiheit.',
  privacy:
    'Dein API-Key und alle anderen Daten liegen nur lokal in deinem Browser. Ich habe darauf keinen Zugriff. Nur private Dinge, die du im KI-Assistenten schreibst, gehen an die KI.',
  cta: 'Bereit für dein erstes Webseiten-Design? Starte jetzt mit komplettem Umfang für alle gezeigten Freiheiten und die volle KI-Webseiten-Steuerung.',
};

/**
 * Grobe Schätzung der Sprechdauer (ms) für deutsche Browser-Stimmen inkl. Satzpausen.
 */
export function estimateGermanSpeechMs(text: string, rate = 1.05): number {
  const normalized = text.trim();
  if (!normalized) return 0;
  const safeRate = Math.max(0.7, rate);
  const pauseCount = (normalized.match(/[.,!?:—]/g) ?? []).length;
  const baseMs = (normalized.length / 15.5) * 1000 + pauseCount * 180;
  return Math.round(baseMs / safeRate);
}

export function getPromoSceneNarration(sceneId: PromoSceneId): string {
  return PROMO_SCENE_NARRATIONS[sceneId] ?? '';
}

export interface SpeechVoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
}

/**
 * Wählt die natürlichste verfügbare deutsche Stimme aus dem Browser aus.
 */
export function pickPreferredGermanVoice<T extends SpeechVoiceLike>(voices: readonly T[]): T | null {
  if (!voices.length) return null;
  const deExact = voices.filter((v) => v.lang.toLowerCase().startsWith('de-de'));
  const deAny = voices.filter((v) => v.lang.toLowerCase().startsWith('de'));
  const pool = deExact.length > 0 ? deExact : deAny;
  if (!pool.length) return null;

  const preferredKeywords = ['natural', 'neural', 'google deutsch', 'anna', 'katja', 'hedda', 'helena', 'stefan', 'marcus'];
  for (const kw of preferredKeywords) {
    const match = pool.find((v) => v.name.toLowerCase().includes(kw));
    if (match) return match;
  }
  return pool[0];
}

export function clampPromoTime(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs)) return 0;
  return Math.max(0, Math.min(PROMO_TOTAL_MS, elapsedMs));
}

export function canSkipPromo(elapsedMs: number, skipLockMs = PROMO_SKIP_LOCK_MS): boolean {
  return clampPromoTime(elapsedMs) >= Math.max(0, skipLockMs);
}

export function getSkipCountdownSeconds(elapsedMs: number, skipLockMs = PROMO_SKIP_LOCK_MS): number {
  const remainingMs = Math.max(0, skipLockMs - clampPromoTime(elapsedMs));
  return Math.ceil(remainingMs / 1000);
}

export function getActivePromoSceneIndex(elapsedMs: number): number {
  const t = clampPromoTime(elapsedMs);
  for (let i = PROMO_SCENES.length - 1; i >= 0; i -= 1) {
    if (t >= PROMO_SCENES[i].startMs) return i;
  }
  return 0;
}

/**
 * Hält die Video-Zeit kurz vor dem Szenen-Wechsel an, falls die Browser-Sprachausgabe
 * für diese Szene noch spricht – so wird kein Satz mitten im Sprechen abgeschnitten.
 */
export function clampAdvanceAtSpeechBoundary(
  prevElapsedMs: number,
  nextElapsedMs: number,
  waitForActiveSpeech: boolean,
): number {
  const clampedNext = clampPromoTime(nextElapsedMs);
  if (!waitForActiveSpeech) return clampedNext;

  const currentIdx = getActivePromoSceneIndex(prevElapsedMs);
  const currentScene = PROMO_SCENES[currentIdx];
  if (!currentScene || currentIdx >= PROMO_SCENES.length - 1) {
    return clampedNext;
  }

  const holdPoint = currentScene.endMs - 40;
  if (clampedNext >= currentScene.endMs) {
    return Math.max(prevElapsedMs, holdPoint);
  }
  return clampedNext;
}

export function getSceneLocalProgress(elapsedMs: number, sceneIndex: number): number {
  const scene = PROMO_SCENES[sceneIndex];
  if (!scene) return 0;
  const duration = Math.max(1, scene.endMs - scene.startMs);
  const t = clampPromoTime(elapsedMs);
  return Math.max(0, Math.min(1, (t - scene.startMs) / duration));
}

export function getMaxAllowedSeekMs(
  targetMs: number,
  currentElapsedMs: number,
  enforceSkipLock: boolean,
): number {
  const clampedTarget = clampPromoTime(targetMs);
  if (!enforceSkipLock || canSkipPromo(currentElapsedMs)) {
    return clampedTarget;
  }
  return Math.min(clampedTarget, Math.max(currentElapsedMs, PROMO_SKIP_LOCK_MS - 100));
}

export function hasSeenPromo(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return false;
    return store.getItem(PROMO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPromoSeen(storage?: Pick<Storage, 'setItem'> | null): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!store) return;
    store.setItem(PROMO_STORAGE_KEY, '1');
  } catch {
    // localStorage voll oder blockiert
  }
}
