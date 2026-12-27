export interface FloatingPoint {
  x: number;
  y: number;
}

export const FULLSCREEN_AI_BTN_POS_KEY = 'stilmixer.fullscreen-ai-btn-pos.v1';
export const FULLSCREEN_AI_DRAWER_POS_KEY = 'stilmixer.fullscreen-ai-drawer-pos.v1';

/** Begrenzt eine Position sicher auf den sichtbaren Viewport, damit kein Element verschwindet. */
export function clampPointToViewport(
  point: FloatingPoint,
  elementWidth: number,
  elementHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  margin = 8,
): FloatingPoint {
  const maxX = Math.max(margin, viewportWidth - elementWidth - margin);
  const maxY = Math.max(margin, viewportHeight - elementHeight - margin);
  return {
    x: Math.round(Math.min(Math.max(point.x, margin), maxX)),
    y: Math.round(Math.min(Math.max(point.y, margin), maxY)),
  };
}

export function loadFloatingPos(storageKey: string): FloatingPoint | null {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FloatingPoint>;
    if (
      parsed &&
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y)
    ) {
      return { x: parsed.x, y: parsed.y };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveFloatingPos(storageKey: string, point: FloatingPoint): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(point));
  } catch {
    // Speicher voll oder blockiert
  }
}
