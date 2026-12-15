export type HapticKind = 'tap' | 'success' | 'victory' | 'error';

/**
 * Distinct tactile vibration patterns (in ms).
 * Error feedback is intentionally noticeably longer than tap/success cues.
 */
export const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  tap: 12,
  success: [16, 30, 22],
  victory: [22, 40, 26, 40, 38],
  error: [120, 45, 145],
};

export interface NavigatorVibrateLike {
  vibrate?: (pattern: number | number[]) => boolean;
}

export function triggerHaptic(
  kind: HapticKind,
  enabled: boolean,
  nav?: NavigatorVibrateLike | null
): boolean {
  if (!enabled) return false;
  const target =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as NavigatorVibrateLike)
        : null;
  if (!target || typeof target.vibrate !== 'function') return false;
  try {
    return Boolean(target.vibrate(HAPTIC_PATTERNS[kind]));
  } catch {
    return false;
  }
}
