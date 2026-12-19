import { WorldProgress } from '../types/game';

const MS_PER_DAY = 86_400_000;

/**
 * FSRS-inspired memory retrievability decay -> "Rust" percentage (0 = freshly forged, 100 = heavily rusted).
 * When a world is cleared, stability starts at 4 days and grows with each review.
 */
export function computeRustPercent(
  progress: WorldProgress | undefined,
  nowMs: number = Date.now(),
  simulatedDaysOffset = 0
): number {
  if (!progress || !progress.stage3Cleared || !progress.lastPracticedAt) {
    return 0;
  }
  const effectiveNow = nowMs + simulatedDaysOffset * MS_PER_DAY;
  const elapsedDays = Math.max(0, (effectiveNow - progress.lastPracticedAt) / MS_PER_DAY);
  const stability = Math.max(1.5, progress.stabilityDays || 4);
  // Power-law forgetting curve (FSRS style): R(t) = (1 + t / (9 * S))^-1
  const retrievability = Math.pow(1 + elapsedDays / (9 * stability), -1);
  const rust = Math.round((1 - retrievability) * 100);
  return Math.max(0, Math.min(100, rust));
}

export function getRustStatus(rustPercent: number): 'pristine' | 'tarnished' | 'rusted' {
  if (rustPercent >= 35) return 'rusted';
  if (rustPercent >= 15) return 'tarnished';
  return 'pristine';
}

export function nextStabilityDays(currentStability: number, stars: number): number {
  const base = Math.max(3, currentStability || 4);
  const multiplier = stars >= 3 ? 2.2 : stars === 2 ? 1.7 : 1.3;
  return Math.min(120, Math.round(base * multiplier * 10) / 10);
}
