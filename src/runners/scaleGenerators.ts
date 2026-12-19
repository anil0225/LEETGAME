import { ComparatorMode } from './comparator';

export interface GeneratedScaleCase {
  args: unknown[];
  expected: unknown;
  comparator?: ComparatorMode;
}

/**
 * Deterministic scale-test generators for Shield 3 (Complexity / Scale shield).
 * Each generator runs in O(N) / O(N log N) to construct a large test case and its exact answer,
 * ensuring brute-force O(N^2) or exponential solutions visibly bounce off Shield 3 while optimal solutions fly through.
 */
export function generateScaleCase(generator: string, n: number): GeneratedScaleCase {
  switch (generator) {
    case 'basics-running-max': {
      const arr = Array.from({ length: n }, (_, i) => ((i * 7919) % 100003) - 50000);
      arr[Math.floor(n * 0.73)] = 999999;
      let maxVal = -Infinity;
      let count = 0;
      for (const x of arr) {
        if (x > maxVal) {
          maxVal = x;
          count++;
        }
      }
      return { args: [arr], expected: count };
    }

    case 'two-sum-scale': {
      const arr = Array.from({ length: n }, (_, i) => i * 2 + 1);
      const a = n - 2;
      const b = n - 1;
      const target = arr[a] + arr[b];
      return { args: [arr, target], expected: [a, b], comparator: 'unorderedArray' };
    }

    case 'two-pointers-container-scale': {
      const h = Array.from({ length: n }, (_, i) => (i % 97) + 1);
      h[3] = 50000;
      h[n - 4] = 50000;
      const expected = 50000 * (n - 7);
      return { args: [h], expected };
    }

    case 'sliding-window-unique-scale': {
      const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const chunks: string[] = [];
      for (let i = 0; i < n; i++) {
        chunks.push(alphabet[i % 26]);
      }
      // Insert a 52-char all-unique stretch near the end
      const uniqueBlock = alphabet.slice(0, 52);
      const s = chunks.join('') + uniqueBlock + 'aaaa';
      return { args: [s], expected: 52 };
    }

    case 'prefix-subarray-sum-k-scale': {
      // Array of alternating 1, -1 plus a pattern where prefix sums repeat heavily
      const arr = Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 1 : -1));
      // Count subarrays with sum === 0
      const freq = new Map<number, number>([[0, 1]]);
      let prefix = 0;
      let count = 0;
      for (const x of arr) {
        prefix += x;
        count += freq.get(prefix) || 0;
        freq.set(prefix, (freq.get(prefix) || 0) + 1);
      }
      return { args: [arr, 0], expected: count };
    }

    case 'monotonic-daily-temps-scale': {
      // Strictly decreasing then a spike at the end -> worst case for O(N^2), instant for monotonic stack
      const temps = Array.from({ length: n }, (_, i) => 100 - (i % 60));
      temps[n - 1] = 200;
      const res = new Array<number>(n).fill(0);
      const st: number[] = [];
      for (let i = 0; i < n; i++) {
        while (st.length && temps[st[st.length - 1]] < temps[i]) {
          const idx = st.pop()!;
          res[idx] = i - idx;
        }
        st.push(i);
      }
      return { args: [temps], expected: res };
    }

    case 'binary-search-koko-scale': {
      const piles = Array.from({ length: n }, (_, i) => ((i * 131) % 50000) + 1000);
      const h = n * 2;
      let lo = 1;
      let hi = 0;
      for (const p of piles) if (p > hi) hi = p;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        let hours = 0;
        for (const p of piles) hours += Math.ceil(p / mid);
        if (hours <= h) hi = mid;
        else lo = mid + 1;
      }
      return { args: [piles, h], expected: lo };
    }

    case 'linked-list-cycle-scale': {
      // Represented as next-index array: nextIdx[i] is next node index or -1
      const nextIdx = Array.from({ length: n }, (_, i) => i + 1);
      const entry = Math.floor(n * 0.6);
      nextIdx[n - 1] = entry;
      return { args: [nextIdx], expected: entry };
    }

    case 'trees-diameter-scale': {
      // Level-order array representing a skewed+balanced binary tree
      // Build a complete binary tree of size n
      const tree = Array.from({ length: n }, (_, i) => i + 1);
      // Diameter of complete binary tree of size n:
      const height = (idx: number): number => {
        if (idx >= n) return 0;
        const l = height(2 * idx + 1);
        const r = height(2 * idx + 2);
        best = Math.max(best, l + r);
        return 1 + Math.max(l, r);
      };
      let best = 0;
      height(0);
      return { args: [tree], expected: best };
    }

    case 'tries-prefix-count-scale': {
      const words: string[] = [];
      for (let i = 0; i < n; i++) {
        words.push(`arc_${(i % 25).toString(36)}_${i}`);
      }
      const queries = ['arc_a', 'arc_z', 'arc_0', 'arc_', 'none'];
      const expected = queries.map((q) => words.filter((w) => w.startsWith(q)).length);
      return { args: [words, queries], expected };
    }

    case 'heaps-kth-largest-scale': {
      const nums = Array.from({ length: n }, (_, i) => ((i * 48271) % 1000003) - 500000);
      const k = Math.max(5, Math.floor(n / 10));
      const sorted = [...nums].sort((a, b) => b - a);
      return { args: [nums, k], expected: sorted[k - 1] };
    }

    case 'backtracking-combination-sum-scale': {
      const candidates = [2, 3, 5, 7, 11];
      const target = n; // e.g., n = 16
      const res: number[][] = [];
      const dfs = (start: number, rem: number, path: number[]) => {
        if (rem === 0) {
          res.push([...path]);
          return;
        }
        for (let i = start; i < candidates.length; i++) {
          if (candidates[i] > rem) break;
          path.push(candidates[i]);
          dfs(i, rem - candidates[i], path);
          path.pop();
        }
      };
      dfs(0, target, []);
      return { args: [candidates, target], expected: res, comparator: 'unorderedNestedArrays' };
    }

    case 'graphs-islands-scale': {
      // n x n checkerboard-like clusters
      const grid: number[][] = Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (_, c) => (r % 2 === 0 && c % 3 !== 2 ? 1 : 0))
      );
      const rows = Math.ceil(n / 2);
      const colsGroups = Math.ceil(n / 3);
      return { args: [grid], expected: rows * colsGroups };
    }

    case 'shortest-paths-dijkstra-scale': {
      // Directed layered DAG / chain + shortcut edges: nodes 0..n-1
      const edges: [number, number, number][] = [];
      for (let i = 0; i < n - 1; i++) {
        edges.push([i, i + 1, 3]);
        if (i + 2 < n) edges.push([i, i + 2, 5]);
        if (i + 5 < n) edges.push([i, i + 5, 11]);
      }
      // Compute shortest path 0 -> n-1
      const dist = new Array<number>(n).fill(Infinity);
      dist[0] = 0;
      for (let i = 0; i < n; i++) {
        if (i + 1 < n) dist[i + 1] = Math.min(dist[i + 1], dist[i] + 3);
        if (i + 2 < n) dist[i + 2] = Math.min(dist[i + 2], dist[i] + 5);
        if (i + 5 < n) dist[i + 5] = Math.min(dist[i + 5], dist[i] + 11);
      }
      return { args: [n, edges, 0, n - 1], expected: dist[n - 1] };
    }

    case 'greedy-jump-game-scale': {
      const nums = Array.from({ length: n }, (_, i) => (i % 7) + 1);
      nums[n - 1] = 0;
      let jumps = 0;
      let end = 0;
      let farthest = 0;
      for (let i = 0; i < n - 1; i++) {
        farthest = Math.max(farthest, i + nums[i]);
        if (i === end) {
          jumps++;
          end = farthest;
        }
      }
      return { args: [nums], expected: jumps };
    }

    case 'dp-house-robber-scale': {
      const nums = Array.from({ length: n }, (_, i) => ((i * 37) % 100) + 1);
      let prev2 = 0;
      let prev1 = 0;
      for (const x of nums) {
        const cur = Math.max(prev1, prev2 + x);
        prev2 = prev1;
        prev1 = cur;
      }
      return { args: [nums], expected: prev1 };
    }

    case 'bits-single-number-scale': {
      // Every number appears twice except one unique arcane key
      const unique = 733199;
      const half = Math.floor(n / 2);
      const nums: number[] = [];
      for (let i = 1; i <= half; i++) {
        nums.push(i * 13);
        nums.push(i * 13);
      }
      nums.splice(Math.floor(half / 2), 0, unique);
      return { args: [nums], expected: unique };
    }

    case 'fog1-max-subarray-scale': {
      const nums = Array.from({ length: n }, (_, i) => ((i * 53) % 21) - 10);
      let best = nums[0];
      let cur = nums[0];
      for (let i = 1; i < n; i++) {
        cur = Math.max(nums[i], cur + nums[i]);
        if (cur > best) best = cur;
      }
      return { args: [nums], expected: best };
    }

    case 'fog2-merge-k-sorted-scale': {
      const k = 20;
      const perList = Math.floor(n / k);
      const lists: number[][] = [];
      const flat: number[] = [];
      for (let l = 0; l < k; l++) {
        const cur: number[] = [];
        let val = l;
        for (let j = 0; j < perList; j++) {
          val += ((j + l) % 7) + 1;
          cur.push(val);
          flat.push(val);
        }
        lists.push(cur);
      }
      flat.sort((a, b) => a - b);
      return { args: [lists], expected: flat };
    }

    case 'fog3-course-schedule-scale': {
      // DAG chain 0 -> 1 -> ... -> n-1 with no cycle
      const prereqs: [number, number][] = [];
      for (let i = 1; i < n; i++) {
        prereqs.push([i, i - 1]);
        if (i >= 3) prereqs.push([i, i - 3]);
      }
      return { args: [n, prereqs], expected: true };
    }

    case 'fog4-coin-change-scale': {
      const coins = [1, 5, 11, 25, 47];
      const amount = n;
      const dp = new Array<number>(amount + 1).fill(Infinity);
      dp[0] = 0;
      for (let a = 1; a <= amount; a++) {
        for (const c of coins) {
          if (a >= c && dp[a - c] + 1 < dp[a]) {
            dp[a] = dp[a - c] + 1;
          }
        }
      }
      return { args: [coins, amount], expected: dp[amount] === Infinity ? -1 : dp[amount] };
    }

    default:
      throw new Error(`Unknown scale generator: ${generator}`);
  }
}
