export const PROMO_STORAGE_KEY = 'stilmixer.ai-promo-seen.v1';
export const PROMO_SKIP_LOCK_MS = 10_000;
export const PROMO_TOTAL_MS = 34_000;

export interface PromoScene {
  id: 'hero' | 'morphs' | 'features' | 'settings' | 'cta';
  label: string;
  startMs: number;
  endMs: number;
}

export const PROMO_SCENES: PromoScene[] = [
  { id: 'hero', label: 'Der Funke', startMs: 0, endMs: 5_500 },
  { id: 'morphs', label: 'Jede Welt', startMs: 5_500, endMs: 10_000 },
  { id: 'features', label: 'KI-Power', startMs: 10_000, endMs: 18_000 },
  { id: 'settings', label: 'Setup', startMs: 18_000, endMs: 26_000 },
  { id: 'cta', label: 'Loslegen', startMs: 26_000, endMs: PROMO_TOTAL_MS },
];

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
