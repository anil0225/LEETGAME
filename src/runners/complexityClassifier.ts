import { ComplexityProfile, ComplexitySamplePoint } from '../types/game';

/**
 * Classifies empirical runtime scaling from 3 ordered input-size samples [N/10, N/3, N].
 */
export function buildComplexityProfile(samples: ComplexitySamplePoint[]): ComplexityProfile {
  if (samples.length < 2) {
    return { samples, estimatedClass: 'O(N) / Fast', growthRatio: 1 };
  }
  const first = samples[0];
  const last = samples[samples.length - 1];
  const sizeRatio = Math.max(1.5, last.n / Math.max(1, first.n));
  // Guard very fast sub-millisecond runs so timer jitter doesn't misclassify as quadratic
  const tFirst = Math.max(0.15, first.durationMs);
  const tLast = Math.max(0.15, last.durationMs);
  const growthRatio = Math.round((tLast / tFirst) * 10) / 10;

  let estimatedClass = 'O(N) — Linear';
  if (tLast <= 1.2 || growthRatio <= 2.2) {
    estimatedClass = 'O(1) / O(log N) — Ultra-Fast';
  } else if (growthRatio <= sizeRatio * 1.65) {
    estimatedClass = 'O(N) — Linear';
  } else if (growthRatio <= sizeRatio * 3.2) {
    estimatedClass = 'O(N log N) — Linearithmic';
  } else {
    estimatedClass = 'O(N²)+ — Quadratic / Heavy';
  }

  return { samples, estimatedClass, growthRatio };
}
