import { VisualPuzzleConfig } from '../types/game';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generates a fresh randomized valid puzzle instance for any of the 6 visual engines
 * so players can drill the mental model endlessly without memorizing one fixed example.
 */
export function generateProceduralPuzzle(base: VisualPuzzleConfig): VisualPuzzleConfig {
  switch (base.engine) {
    case 'linear-rail': {
      switch (base.mode) {
        case 'basics-lookup': {
          const arr = Array.from({ length: 7 }, () => randInt(2, 25));
          return { ...base, array: arr };
        }
        case 'hash-complement': {
          const arr = Array.from({ length: 7 }, () => randInt(2, 18));
          const i = randInt(0, 2);
          const j = randInt(4, 6);
          const target = arr[i] + arr[j];
          return { ...base, array: arr, target };
        }
        case 'two-pointers-sum': {
          const arr: number[] = [];
          let cur = randInt(1, 4);
          for (let i = 0; i < 8; i++) {
            arr.push(cur);
            cur += randInt(2, 5);
          }
          const l = randInt(1, 3);
          const r = randInt(4, 6);
          return { ...base, array: arr, target: arr[l] + arr[r] };
        }
        case 'sliding-window-sum': {
          const arr = Array.from({ length: 8 }, () => randInt(1, 7));
          const target = randInt(9, 14);
          return { ...base, array: arr, target };
        }
        case 'prefix-range': {
          const arr = Array.from({ length: 6 }, () => randInt(1, 9));
          return { ...base, array: arr, target: randInt(1, 4) };
        }
        case 'binary-search': {
          const arr: number[] = [];
          let cur = randInt(2, 6);
          for (let i = 0; i < 9; i++) {
            arr.push(cur);
            cur += randInt(3, 8);
          }
          const target = arr[randInt(0, 8)];
          return { ...base, array: arr, target };
        }
        case 'greedy-jump': {
          const arr = [randInt(2, 3), randInt(1, 3), randInt(1, 2), randInt(1, 3), randInt(1, 2), randInt(1, 2), 0];
          return { ...base, array: arr };
        }
        case 'bit-xor': {
          const pairs = [randInt(3, 14), randInt(3, 14), randInt(3, 14)];
          const unique = randInt(1, 15);
          const arr = [...pairs, ...pairs, unique].sort(() => Math.random() - 0.5);
          return { ...base, array: arr, target: unique };
        }
      }
      return base;
    }

    case 'container-tray': {
      if (base.mode === 'monotonic-next-greater') {
        const stream = Array.from({ length: 6 }, () => randInt(55, 92));
        return { ...base, stream };
      }
      const stream = Array.from({ length: 7 }, () => randInt(4, 35));
      return { ...base, stream, k: 3 };
    }

    case 'decision-tree': {
      const cands = [randInt(2, 3), randInt(4, 5), randInt(6, 7)];
      const target = cands[0] + cands[2];
      return { ...base, candidates: cands, target };
    }

    case 'dp-table': {
      if (base.mode === 'dp-1d-robber') {
        const values = Array.from({ length: 6 }, () => randInt(2, 12));
        return { ...base, values };
      }
      return base;
    }

    default:
      return base;
  }
}
