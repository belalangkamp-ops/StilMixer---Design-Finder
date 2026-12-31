export const PROMO_STORAGE_KEY = 'stilmixer.ai-promo-seen.v1';
export const PROMO_SKIP_LOCK_MS = 10_000;
export const PROMO_TOTAL_MS = 44_000;
export const DEFAULT_PROMO_SOUND_ON = true;

export type PromoSceneId = 'hero' | 'morphs' | 'features' | 'settings' | 'privacy' | 'cta';

export interface PromoScene {
  id: PromoSceneId;
  label: string;
  startMs: number;
  endMs: number;
}

export const PROMO_SCENES: PromoScene[] = [
  { id: 'hero', label: 'Der Funke', startMs: 0, endMs: 5_500 },
  { id: 'morphs', label: 'Jede Welt', startMs: 5_500, endMs: 10_000 },
  { id: 'features', label: 'KI-Power', startMs: 10_000, endMs: 18_000 },
  { id: 'settings', label: 'Setup', startMs: 18_000, endMs: 26_000 },
  { id: 'privacy', label: 'Datenschutz', startMs: 26_000, endMs: 36_000 },
  { id: 'cta', label: 'Loslegen', startMs: 36_000, endMs: PROMO_TOTAL_MS },
];

export const PROMO_SCENE_NARRATIONS: Record<PromoSceneId, string> = {
  hero: 'Ein Satz genügt. Deine ganze Webseite entsteht live.',
  morphs: 'Aus einem Wunsch wird: Pixel, Retro, Sci-Fi — einfach alles.',
  features:
    'Volle kreative Freiheit — nicht nur Farben. Komplette eigene Seiten, echte Web-Bilder mit Effekten, eigene Bausteine und ein Zwei-Stufen-Check.',
  settings:
    'So klappt es sofort. Öffne die Einstellungen: Gemini API-Key eintragen, KI-Kreativ-Freiheit aktivieren und Modus sowie Design wählen.',
  privacy:
    'Dein API-Key und alle anderen Daten liegen nur lokal in deinem Browser. Ich habe darauf keinen Zugriff. Die Webseite ist also sicher und datenschutzfreundlich — nur private Dinge, die du im KI-Assistenten schreibst, gehen an die KI.',
  cta: 'Bereit für deine erste KI-Webseite? Starte jetzt den KI-Assistenten — oder direkt mit komplettem Umfang.',
};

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
