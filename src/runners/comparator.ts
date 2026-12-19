export type ComparatorMode =
  | 'deepEqual'
  | 'unorderedArray'
  | 'unorderedNestedArrays'
  | 'floatClose';

function canonicalize(val: unknown): string {
  if (val === null) return 'null';
  if (val === undefined) return 'undefined';
  if (typeof val === 'number') {
    if (Object.is(val, -0)) return '0';
    return String(val);
  }
  if (typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) {
    return '[' + val.map(canonicalize).join(',') + ']';
  }
  const obj = val as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(obj[k])).join(',') + '}';
}

export function compareResults(
  actual: unknown,
  expected: unknown,
  mode: ComparatorMode = 'deepEqual'
): boolean {
  if (mode === 'floatClose') {
    return (
      typeof actual === 'number' &&
      typeof expected === 'number' &&
      Math.abs(actual - expected) <= 1e-5
    );
  }
  if (mode === 'unorderedArray') {
    if (!Array.isArray(actual) || !Array.isArray(expected)) return false;
    if (actual.length !== expected.length) return false;
    const a = actual.map(canonicalize).sort();
    const b = expected.map(canonicalize).sort();
    return a.every((v, i) => v === b[i]);
  }
  if (mode === 'unorderedNestedArrays') {
    if (!Array.isArray(actual) || !Array.isArray(expected)) return false;
    if (actual.length !== expected.length) return false;
    const normalizeGroup = (arr: unknown): string => {
      if (!Array.isArray(arr)) return canonicalize(arr);
      return '[' + arr.map(canonicalize).sort().join(',') + ']';
    };
    const a = actual.map(normalizeGroup).sort();
    const b = expected.map(normalizeGroup).sort();
    return a.every((v, i) => v === b[i]);
  }
  return canonicalize(actual) === canonicalize(expected);
}

export function formatValue(val: unknown, maxLen = 140): string {
  let s: string;
  try {
    s = JSON.stringify(val);
  } catch {
    s = String(val);
  }
  if (s === undefined) s = 'undefined';
  if (s.length > maxLen) {
    return s.slice(0, maxLen) + '...';
  }
  return s;
}
