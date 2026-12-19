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

    // ================= BOUNTY BOSS SCALE GENERATORS =================
    case 'bounty-group-anagrams': {
      const bases = ['arc', 'rune', 'code', 'loop', 'node', 'tree', 'heap', 'mask'];
      const strs: string[] = [];
      for (let i = 0; i < n; i++) {
        const b = bases[i % bases.length];
        const rot = i % b.length;
        strs.push(b.slice(rot) + b.slice(0, rot));
      }
      const g = new Map<string, string[]>();
      for (const s of strs) {
        const k = s.split('').sort().join('');
        if (!g.has(k)) g.set(k, []);
        g.get(k)!.push(s);
      }
      return { args: [strs], expected: Array.from(g.values()), comparator: 'unorderedNestedArrays' };
    }

    case 'bounty-longest-consecutive': {
      const runLen = Math.min(2000, Math.max(50, Math.floor(n / 5)));
      const nums: number[] = [];
      for (let i = 0; i < runLen; i++) nums.push(50000 + i);
      for (let i = runLen; i < n; i++) nums.push((i * 7) % 40000);
      // Reverse for unsorted order
      nums.reverse();
      return { args: [nums], expected: runLen };
    }

    case 'bounty-three-sum': {
      const arr: number[] = [];
      for (let i = -Math.floor(n / 2); i < Math.ceil(n / 2); i++) arr.push(i);
      const a = [...arr].sort((x, y) => x - y);
      const res: number[][] = [];
      for (let i = 0; i < a.length - 2; i++) {
        if (i > 0 && a[i] === a[i - 1]) continue;
        if (a[i] > 0) break;
        let l = i + 1, r = a.length - 1;
        while (l < r) {
          const s = a[i] + a[l] + a[r];
          if (s === 0) {
            res.push([a[i], a[l], a[r]]);
            l++; r--;
            while (l < r && a[l] === a[l - 1]) l++;
            while (l < r && a[r] === a[r + 1]) r--;
          } else if (s < 0) l++;
          else r--;
        }
      }
      return { args: [arr], expected: res, comparator: 'unorderedNestedArrays' };
    }

    case 'bounty-trap-water': {
      const h = Array.from({ length: n }, (_, i) => ((i * 37) % 100));
      let l = 0, r = n - 1, lmax = 0, rmax = 0, water = 0;
      while (l < r) {
        if (h[l] < h[r]) {
          if (h[l] >= lmax) lmax = h[l];
          else water += lmax - h[l];
          l++;
        } else {
          if (h[r] >= rmax) rmax = h[r];
          else water += rmax - h[r];
          r--;
        }
      }
      return { args: [h], expected: water };
    }

    case 'bounty-min-subarray-len': {
      const nums = Array.from({ length: n }, (_, i) => (i % 9) + 1);
      nums[Math.floor(n * 0.8)] = 400;
      nums[Math.floor(n * 0.8) + 1] = 450;
      return { args: [800, nums], expected: 2 };
    }

    case 'bounty-min-window-substr': {
      const s = 'x'.repeat(Math.max(10, n - 20)) + 'aZ1bY2cX3' + 'y'.repeat(10);
      return { args: [s, 'abc'], expected: 'aZ1bY2c' };
    }

    case 'bounty-product-except-self': {
      const nums = Array.from({ length: n }, (_, i) => (i < 16 ? 2 : i % 3 === 0 ? -1 : 1));
      const ans = new Array<number>(n).fill(1);
      let p = 1;
      for (let i = 0; i < n; i++) { ans[i] = p; p *= nums[i]; }
      let s = 1;
      for (let i = n - 1; i >= 0; i--) { ans[i] *= s; s *= nums[i]; }
      return { args: [nums], expected: ans };
    }

    case 'bounty-merge-intervals': {
      const intervals: [number, number][] = [];
      for (let i = n - 1; i >= 0; i--) {
        const start = i * 2;
        intervals.push([start, start + (i % 5 === 0 ? 1 : 3)]);
      }
      const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
      const out: [number, number][] = [[sorted[0][0], sorted[0][1]]];
      for (let i = 1; i < sorted.length; i++) {
        const last = out[out.length - 1];
        if (sorted[i][0] <= last[1]) last[1] = Math.max(last[1], sorted[i][1]);
        else out.push([sorted[i][0], sorted[i][1]]);
      }
      return { args: [intervals], expected: out };
    }

    case 'bounty-valid-parens': {
      const half = Math.max(2, Math.floor(n / 2));
      const open = '([{' .repeat(Math.ceil(half / 3)).slice(0, half);
      const map: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
      const close = open.split('').reverse().map((c) => map[c]).join('');
      return { args: [open + close], expected: true };
    }

    case 'bounty-largest-rect': {
      const heights = Array.from({ length: n }, (_, i) => (i % 50) + 1);
      const st = [-1];
      let best = 0;
      for (let i = 0; i <= n; i++) {
        const h = i === n ? 0 : heights[i];
        while (st.length > 1 && heights[st[st.length - 1]] > h) {
          const ht = heights[st.pop()!];
          const w = i - st[st.length - 1] - 1;
          if (ht * w > best) best = ht * w;
        }
        st.push(i);
      }
      return { args: [heights], expected: best };
    }

    case 'bounty-search-rotated': {
      const pivot = Math.floor(n * 0.65);
      const nums = Array.from({ length: n }, (_, i) => ((i + pivot) % n) * 2);
      const targetIdx = Math.floor(n * 0.8);
      return { args: [nums, nums[targetIdx]], expected: targetIdx };
    }

    case 'bounty-ship-packages': {
      const weights = Array.from({ length: n }, (_, i) => (i % 40) + 5);
      const days = Math.max(2, Math.floor(n / 10));
      let lo = 0, hi = 0;
      for (const w of weights) { if (w > lo) lo = w; hi += w; }
      while (lo < hi) {
        const mid = lo + Math.floor((hi - lo) / 2);
        let need = 1, cur = 0;
        for (const w of weights) {
          if (cur + w > mid) { need++; cur = 0; }
          cur += w;
        }
        if (need <= days) hi = mid;
        else lo = mid + 1;
      }
      return { args: [weights, days], expected: lo };
    }

    case 'bounty-lru-cache': {
      const cap = Math.max(10, Math.floor(n / 20));
      const ops: (string | number)[][] = [];
      const cache = new Map<number, number>();
      const out: number[] = [];
      for (let i = 0; i < n; i++) {
        const k = (i * 17) % (cap * 2);
        if (i % 3 === 0) {
          ops.push(['get', k]);
          if (cache.has(k)) {
            const v = cache.get(k)!;
            cache.delete(k); cache.set(k, v);
            out.push(v);
          } else out.push(-1);
        } else {
          ops.push(['put', k, i]);
          if (cache.has(k)) cache.delete(k);
          cache.set(k, i);
          if (cache.size > cap) {
            const oldest = cache.keys().next().value!;
            cache.delete(oldest);
          }
        }
      }
      return { args: [cap, ops], expected: out };
    }

    case 'bounty-validate-bst': {
      // Build a valid complete BST via in-order assignment
      const tree = new Array<number>(n).fill(0);
      let counter = 1;
      const fill = (i: number) => {
        if (i >= n) return;
        fill(2 * i + 1);
        tree[i] = counter++;
        fill(2 * i + 2);
      };
      fill(0);
      return { args: [tree], expected: true };
    }

    case 'bounty-right-side-view': {
      const tree = Array.from({ length: n }, (_, i) => i + 1);
      const res: number[] = [];
      let level = [0];
      while (level.length) {
        res.push(tree[level[level.length - 1]]);
        const next: number[] = [];
        for (const idx of level) {
          if (2 * idx + 1 < n) next.push(2 * idx + 1);
          if (2 * idx + 2 < n) next.push(2 * idx + 2);
        }
        level = next;
      }
      return { args: [tree], expected: res };
    }

    case 'bounty-top-k-frequent': {
      const nums: number[] = [];
      const k = 5;
      for (let t = 1; t <= k; t++) {
        for (let c = 0; c < 50 + t * 20; c++) nums.push(t * 1000);
      }
      while (nums.length < n) nums.push((nums.length % 1200) + 1);
      return { args: [nums, k], expected: [1000, 2000, 3000, 4000, 5000], comparator: 'unorderedArray' };
    }

    case 'bounty-subsets-dup': {
      const nums = Array.from({ length: n }, (_, i) => Math.floor(i / 2));
      const a = [...nums].sort((x, y) => x - y);
      const res: number[][] = [], path: number[] = [];
      const dfs = (start: number) => {
        res.push([...path]);
        for (let i = start; i < a.length; i++) {
          if (i > start && a[i] === a[i - 1]) continue;
          path.push(a[i]); dfs(i + 1); path.pop();
        }
      };
      dfs(0);
      return { args: [nums], expected: res, comparator: 'unorderedNestedArrays' };
    }

    case 'bounty-n-queens': {
      const known: Record<number, number> = { 1: 1, 2: 0, 3: 0, 4: 2, 5: 10, 6: 4, 7: 40, 8: 92, 9: 352, 10: 724 };
      const sz = Math.min(10, Math.max(4, n));
      return { args: [sz], expected: known[sz] };
    }

    case 'bounty-rotting-oranges': {
      const grid = Array.from({ length: n }, () => Array(n).fill(1));
      grid[0][0] = 2;
      grid[n - 1][n - 1] = 2;
      return { args: [grid], expected: n - 1 };
    }

    case 'bounty-redundant-conn': {
      const edges: [number, number][] = [];
      for (let i = 1; i < n; i++) edges.push([i, i + 1]);
      edges.push([n, 1]);
      return { args: [edges], expected: [n, 1] };
    }

    case 'bounty-lcs': {
      const s1 = Array.from({ length: n }, (_, i) => String.fromCharCode(97 + (i % 7))).join('');
      const s2 = Array.from({ length: n }, (_, i) => String.fromCharCode(97 + ((i * 2) % 7))).join('');
      let prev = new Array<number>(n + 1).fill(0);
      for (let i = 1; i <= n; i++) {
        const cur = new Array<number>(n + 1).fill(0);
        for (let j = 1; j <= n; j++) {
          if (s1[i - 1] === s2[j - 1]) cur[j] = prev[j - 1] + 1;
          else cur[j] = Math.max(prev[j], cur[j - 1]);
        }
        prev = cur;
      }
      return { args: [s1, s2], expected: prev[n] };
    }

    case 'bounty-partition-subset': {
      const nums = Array.from({ length: n }, (_, i) => (i % 15) + 1);
      const tot = nums.reduce((a, b) => a + b, 0);
      if (tot % 2 !== 0) nums[0] += 1;
      return { args: [nums], expected: true };
    }

    case 'bounty-lis': {
      const nums = Array.from({ length: n }, (_, i) => ((i * 73) % 5000));
      const tails: number[] = [];
      for (const x of nums) {
        let lo = 0, hi = tails.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (tails[mid] < x) lo = mid + 1;
          else hi = mid;
        }
        if (lo === tails.length) tails.push(x);
        else tails[lo] = x;
      }
      return { args: [nums], expected: tails.length };
    }

    default:
      throw new Error(`Unknown scale generator: ${generator}`);
  }
}
