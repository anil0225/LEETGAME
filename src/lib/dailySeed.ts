export interface BlitzChallenge {
  dateKey: string; // YYYY-MM-DD
  blitzNumber: number;
  targetScore: number;
  fromName?: string;
}

const DAILY_BLITZ_EPOCH_UTC = Date.UTC(2026, 11, 1); // 2026-12-01 = Daily Blitz #1

export function getUtcDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function isValidDateKey(val: string | null): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
}

export function getDailyBlitzNumber(dateKey: string): number {
  if (!isValidDateKey(dateKey)) return 1;
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcMs = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((utcMs - DAILY_BLITZ_EPOCH_UTC) / 86_400_000);
  return Math.max(1, diffDays + 1);
}

export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic 32-bit PRNG (Mulberry32) so every player worldwide receives the
 * exact same Daily Blitz wave sequence for a given UTC date.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministically builds a seeded wave sequence of `length` items with no
 * back-to-back duplicate items.
 */
export function generateSeededSequence<T>(
  deck: T[],
  dateKey: string,
  length = 64
): T[] {
  if (deck.length === 0) return [];
  if (deck.length === 1) return Array.from({ length }, () => deck[0]);

  const rand = mulberry32(hashSeed(`leetgame-daily-blitz:${dateKey}`));
  const seq: T[] = [];
  let prevIdx = -1;

  for (let i = 0; i < length; i++) {
    let idx = Math.floor(rand() * deck.length);
    if (idx === prevIdx) {
      idx = (idx + 1 + Math.floor(rand() * (deck.length - 1))) % deck.length;
    }
    seq.push(deck[idx]);
    prevIdx = idx;
  }
  return seq;
}

export function parseBlitzChallengeParams(search: string): BlitzChallenge | null {
  try {
    const params = new URLSearchParams(search);
    const rawDate = params.get('blitz') || params.get('challenge');
    const rawTarget = params.get('target');
    if (!rawDate && !rawTarget) return null;

    const dateKey = isValidDateKey(rawDate) ? rawDate : getUtcDateKey();
    const parsedTarget = rawTarget ? Math.max(0, Math.min(999_999, Math.floor(Number(rawTarget)))) : 0;
    const targetScore = Number.isFinite(parsedTarget) ? parsedTarget : 0;
    const rawFrom = params.get('from')?.trim();
    const fromName = rawFrom ? rawFrom.replace(/[<>]/g, '').slice(0, 24) : undefined;

    return {
      dateKey,
      blitzNumber: getDailyBlitzNumber(dateKey),
      targetScore,
      fromName,
    };
  } catch {
    return null;
  }
}

export function buildBlitzChallengeUrl(
  dateKey: string,
  targetScore: number,
  fromName?: string
): string {
  const base =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://leetgame.tallap.com/';
  const url = new URL(base);
  url.searchParams.set('blitz', dateKey);
  if (targetScore > 0) url.searchParams.set('target', String(Math.floor(targetScore)));
  if (fromName && fromName.trim()) url.searchParams.set('from', fromName.trim().slice(0, 24));
  return url.toString();
}
