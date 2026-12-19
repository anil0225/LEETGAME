import { BossEncounter, WorldId } from '../types/game';

export const BOUNTY_BOSSES_ACT2_TO_4: Partial<Record<WorldId, BossEncounter[]>> = {
  'linked-lists': [
    {
      id: 'bounty-lru-cache',
      bossName: 'Chronicle Vault',
      bossTitle: 'Bounty I • O(1) Recency Cache Architect',
      lore: 'Evict the stalest rune in strict O(1) using an ordered map / doubly-linked invariant.',
      problemTitle: 'LRU Cache Operations',
      difficulty: 'Medium',
      statement:
        'Simulate an LRU Cache with integer `capacity` over a list of operations `ops` where `["put", k, v]` inserts/updates key `k` -> `v` (evicting least recently used if over capacity) and `["get", k]` records the value (or `-1` if missing) and marks `k` most-recently-used. Return the list of results from all `"get"` operations.',
      constraints: ['1 <= capacity <= 3,000', '1 <= ops.length <= 20,000'],
      examples: [
        { input: 'capacity = 2, ops = [["put",1,1],["put",2,2],["get",1],["put",3,3],["get",2]]', output: '[1, -1]' },
      ],
      functionName: 'runLRUCache',
      starterCode: {
        python: `from collections import OrderedDict\n\ndef runLRUCache(capacity, ops):\n    # OrderedDict.move_to_end(k) + popitem(last=False) gives true O(1)!\n    pass\n`,
        javascript: `function runLRUCache(capacity, ops) {\n  // JS Map preserves insertion order: delete + set refreshes recency in O(1)!\n}\n`,
      },
      referenceSolution: {
        python: `from collections import OrderedDict\n\ndef runLRUCache(capacity, ops):\n    cache = OrderedDict()\n    out = []\n    for op in ops:\n        if op[0] == 'get':\n            k = op[1]\n            if k in cache:\n                cache.move_to_end(k)\n                out.append(cache[k])\n            else:\n                out.append(-1)\n        else:\n            k, v = op[1], op[2]\n            if k in cache:\n                cache.move_to_end(k)\n            cache[k] = v\n            if len(cache) > capacity:\n                cache.popitem(last=False)\n    return out\n`,
        javascript: `function runLRUCache(capacity, ops) {\n  const cache = new Map();\n  const out = [];\n  for (const op of ops) {\n    if (op[0] === 'get') {\n      const k = op[1];\n      if (cache.has(k)) {\n        const v = cache.get(k);\n        cache.delete(k);\n        cache.set(k, v);\n        out.push(v);\n      } else out.push(-1);\n    } else {\n      const k = op[1], v = op[2];\n      if (cache.has(k)) cache.delete(k);\n      cache.set(k, v);\n      if (cache.size > capacity) {\n        const oldest = cache.keys().next().value;\n        cache.delete(oldest);\n      }\n    }\n  }\n  return out;\n}\n`,
      },
      expectedComplexity: { time: 'O(1) per op', space: 'O(Capacity)' },
      shield1: [
        {
          id: 'bll1-1',
          name: 'Classic eviction',
          args: [2, [['put', 1, 1], ['put', 2, 2], ['get', 1], ['put', 3, 3], ['get', 2], ['put', 4, 4], ['get', 1], ['get', 3], ['get', 4]]],
          expected: [1, -1, -1, 3, 4],
        },
      ],
      shield2: [
        {
          id: 'bll1-e1',
          name: 'Update existing key refreshes recency',
          args: [2, [['put', 1, 10], ['put', 2, 20], ['put', 1, 15], ['put', 3, 30], ['get', 1], ['get', 2]]],
          expected: [15, -1],
        },
      ],
      shield3: [
        { id: 'bll1-s1', name: '15,000-Op O(1) LRU Stress', description: 'True O(1) get/put', generator: 'bounty-lru-cache', n: 15000, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'Both Python `OrderedDict` and JS `Map` maintain doubly-linked insertion order under the hood!',
        tier2Invariant: 'On both `get` AND updating an existing key in `put`, move the key to the most-recent end before checking `size > capacity`.',
        tier3Skeleton: {
          python: `from collections import OrderedDict\ndef runLRUCache(capacity, ops):\n    cache = OrderedDict(); out = []\n    # move_to_end(k) on get/update; popitem(last=False) when len > capacity`,
          javascript: `function runLRUCache(capacity, ops) {\n  const cache = new Map(); const out = [];\n  // delete + set refreshes recency; cache.keys().next().value gets oldest key\n}`,
        },
        tier4Walkthrough: 'Knowing JS `Map` and Python `OrderedDict` are backed by Hash Map + Doubly Linked List is a massive real-world interview superpower.',
      },
      relevantSyntaxIds: ['syn-hashmap'],
      worldNuanceIds: ['js-obj-key-coercion'],
    },
  ],

  trees: [
    {
      id: 'bounty-validate-bst',
      bossName: 'Order Arbiter',
      bossTitle: 'Bounty I • Global Ancestor Bound Checker',
      lore: 'Immediate children lie—propagate `(lo, hi)` bounds all the way down the canopy.',
      problemTitle: 'Validate Binary Search Tree',
      difficulty: 'Medium',
      statement:
        'A binary tree is encoded as a level-order array `tree` (left = `2*i+1`, right = `2*i+2`, `null`/`None` = missing). Return `true` iff it is a valid strictly-ordered Binary Search Tree.',
      constraints: ['0 <= tree.length <= 10,000'],
      examples: [
        { input: 'tree = [5, 1, 7, null, null, 6, 8]', output: 'true' },
        { input: 'tree = [5, 1, 7, null, null, 4, 8]', output: 'false', explanation: '4 is in the right subtree of 5!' },
      ],
      functionName: 'isValidBST',
      starterCode: {
        python: `def isValidBST(tree):\n    # Top-down DFS passing strict (lo, hi) bounds\n    pass\n`,
        javascript: `function isValidBST(tree) {\n  // Top-down DFS passing strict (lo, hi) bounds\n}\n`,
      },
      referenceSolution: {
        python: `def isValidBST(tree):\n    n = len(tree)\n    def dfs(i, lo, hi):\n        if i >= n or tree[i] is None:\n            return True\n        v = tree[i]\n        if not (lo < v < hi):\n            return False\n        return dfs(2 * i + 1, lo, v) and dfs(2 * i + 2, v, hi)\n    return dfs(0, float('-inf'), float('inf'))\n`,
        javascript: `function isValidBST(tree) {\n  const n = tree.length;\n  function dfs(i, lo, hi) {\n    if (i >= n || tree[i] === null || tree[i] === undefined) return true;\n    const v = tree[i];\n    if (v <= lo || v >= hi) return false;\n    return dfs(2 * i + 1, lo, v) && dfs(2 * i + 2, v, hi);\n  }\n  return dfs(0, -Infinity, Infinity);\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(H)' },
      shield1: [
        { id: 'btr1-1', name: 'Valid BST', args: [[5, 1, 7, null, null, 6, 8]], expected: true },
        { id: 'btr1-2', name: 'Grandchild violates root bound!', args: [[5, 1, 7, null, null, 4, 8]], expected: false },
      ],
      shield2: [
        { id: 'btr1-e1', name: 'Duplicate value invalidates strict BST', args: [[2, 2, 2]], expected: false },
        { id: 'btr1-e2', name: 'Zero & negatives valid', args: [[0, -5, 5]], expected: true },
      ],
      shield3: [
        { id: 'btr1-s1', name: '4,095-Node Complete BST Stress', description: 'O(N) top-down DFS', generator: 'bounty-validate-bst', n: 4095, timeLimitMs: 120 },
      ],
      oracleHints: {
        tier1Signal: 'Pass `(lo, hi)` down recursion starting from `(-Infinity, +Infinity)`.',
        tier2Invariant: 'Left child tightens upper bound to `(lo, v)`; right child tightens lower bound to `(v, hi)`. Check `tree[i] is None`, NEVER `not tree[i]` (0 is valid!).',
        tier3Skeleton: {
          python: `def isValidBST(tree):\n    def dfs(i, lo, hi):\n        if i >= len(tree) or tree[i] is None: return True\n        v = tree[i]\n        return lo < v < hi and dfs(2*i+1, lo, v) and dfs(2*i+2, v, hi)\n    return dfs(0, float('-inf'), float('inf'))`,
          javascript: `function isValidBST(tree) {\n  function dfs(i, lo, hi) {\n    if (i >= tree.length || tree[i] == null) return true;\n    const v = tree[i];\n    return v > lo && v < hi && dfs(2*i+1, lo, v) && dfs(2*i+2, v, hi);\n  }\n  return dfs(0, -Infinity, Infinity);\n}`,
        },
        tier4Walkthrough: 'Strict inequalities `lo < v < hi` catch both duplicate values and deep ancestor violations in one O(N) pass.',
      },
      relevantSyntaxIds: ['syn-math'],
      worldNuanceIds: ['py-dict-zero-falsy'],
    },
    {
      id: 'bounty-right-side-view',
      bossName: 'Horizon Canopy',
      bossTitle: 'Bounty II • Level-Order BFS Snapshot',
      lore: 'Walk each altitude layer left-to-right; only the final glowing node per tier shines through.',
      problemTitle: 'Binary Tree Right Side View',
      difficulty: 'Medium',
      statement:
        'Given a level-order binary tree array `tree` (`null`/`None` = missing node), return the values of the nodes visible from the right side ordered from top depth to bottom.',
      constraints: ['0 <= tree.length <= 10,000'],
      examples: [{ input: 'tree = [1, 2, 3, null, 5, null, 4]', output: '[1, 3, 4]' }],
      functionName: 'rightSideView',
      starterCode: {
        python: `from collections import deque\n\ndef rightSideView(tree):\n    # Level-order BFS: snapshot level size and record the last node in each level\n    pass\n`,
        javascript: `function rightSideView(tree) {\n  // Level-order BFS: snapshot level size and record the last node in each level\n}\n`,
      },
      referenceSolution: {
        python: `from collections import deque\n\ndef rightSideView(tree):\n    n = len(tree)\n    if n == 0 or tree[0] is None:\n        return []\n    q = deque([0])\n    res = []\n    while q:\n        size = len(q)\n        for step in range(size):\n            idx = q.popleft()\n            if step == size - 1:\n                res.append(tree[idx])\n            l, r = 2 * idx + 1, 2 * idx + 2\n            if l < n and tree[l] is not None: q.append(l)\n            if r < n and tree[r] is not None: q.append(r)\n    return res\n`,
        javascript: `function rightSideView(tree) {\n  const n = tree.length;\n  if (!n || tree[0] == null) return [];\n  let level = [0];\n  const res = [];\n  while (level.length) {\n    res.push(tree[level[level.length - 1]]);\n    const next = [];\n    for (const idx of level) {\n      const l = 2 * idx + 1, r = 2 * idx + 2;\n      if (l < n && tree[l] != null) next.push(l);\n      if (r < n && tree[r] != null) next.push(r);\n    }\n    level = next;\n  }\n  return res;\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(W)' },
      shield1: [
        { id: 'btr2-1', name: 'Standard right view', args: [[1, 2, 3, null, 5, null, 4]], expected: [1, 3, 4] },
        { id: 'btr2-2', name: 'Deeper left branch peeks out!', args: [[1, 2, 3, 4]], expected: [1, 3, 4] },
      ],
      shield2: [
        { id: 'btr2-e1', name: 'Empty tree', args: [[]], expected: [] },
        { id: 'btr2-e2', name: 'Zero node values', args: [[0, 0, null]], expected: [0, 0] },
      ],
      shield3: [
        { id: 'btr2-s1', name: '4,095-Node Canopy BFS', description: 'O(N) level-order sweep', generator: 'bounty-right-side-view', n: 4095, timeLimitMs: 120 },
      ],
      oracleHints: {
        tier1Signal: 'Don’t just follow `right` pointers—a deeper left subtree can still be visible from the right!',
        tier2Invariant: 'Process BFS one entire level at a time (`size = len(q)`) and record the last node at each depth.',
        tier3Skeleton: {
          python: `from collections import deque\ndef rightSideView(tree):\n    if not tree or tree[0] is None: return []\n    q = deque([0]); res = []\n    while q:\n        # iterate len(q) times; append tree[idx] on the final iteration`,
          javascript: `function rightSideView(tree) {\n  if (!tree.length || tree[0] == null) return [];\n  let level = [0]; const res = [];\n  // push last node of level, build next level\n}`,
        },
        tier4Walkthrough: 'Swapping `level` arrays per depth in JS or `range(len(q))` with `deque` in Python runs in crisp O(N).',
      },
      relevantSyntaxIds: ['syn-queue'],
      worldNuanceIds: ['py-pop-zero', 'js-array-shift'],
    },
  ],

  heaps: [
    {
      id: 'bounty-top-k-frequent',
      bossName: 'Frequency Sovereign',
      bossTitle: 'Bounty I • O(N) Bucket / O(N log K) Heap',
      lore: 'Isolate the K most resonant runes from twenty-five thousand echoes.',
      problemTitle: 'Top K Frequent Elements',
      difficulty: 'Medium',
      statement:
        'Given an integer array `nums` and an integer `k`, return the `k` most frequent elements in any order.',
      constraints: ['1 <= nums.length <= 25,000', 'Answer is guaranteed unique'],
      examples: [{ input: 'nums = [1,1,1,2,2,3], k = 2', output: '[1, 2]' }],
      functionName: 'topKFrequent',
      starterCode: {
        python: `from collections import Counter\n\ndef topKFrequent(nums, k):\n    # Count frequencies, then use Bucket Sort O(N) or size-k Min-Heap O(N log k)\n    pass\n`,
        javascript: `function topKFrequent(nums, k) {\n  // Count frequencies with Map, then use Bucket Sort O(N) or Min-Heap\n}\n`,
      },
      referenceSolution: {
        python: `from collections import Counter\n\ndef topKFrequent(nums, k):\n    freq = Counter(nums)\n    buckets = [[] for _ in range(len(nums) + 1)]\n    for val, c in freq.items():\n        buckets[c].append(val)\n    res = []\n    for c in range(len(buckets) - 1, 0, -1):\n        for val in buckets[c]:\n            res.append(val)\n            if len(res) == k:\n                return res\n    return res\n`,
        javascript: `function topKFrequent(nums, k) {\n  const freq = new Map();\n  for (const x of nums) freq.set(x, (freq.get(x) || 0) + 1);\n  const buckets = Array.from({ length: nums.length + 1 }, () => []);\n  for (const [val, c] of freq) buckets[c].push(val);\n  const res = [];\n  for (let c = buckets.length - 1; c >= 1 && res.length < k; c--) {\n    for (const val of buckets[c]) {\n      res.push(val);\n      if (res.length === k) return res;\n    }\n  }\n  return res;\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(N)' },
      shield1: [
        { id: 'bhp1-1', name: 'Classic top 2', args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2], comparator: 'unorderedArray' },
      ],
      shield2: [
        { id: 'bhp1-e1', name: 'Negative & zero keys', args: [[0, 0, -1, -1, -1, 5], 2], expected: [-1, 0], comparator: 'unorderedArray' },
        { id: 'bhp1-e2', name: 'Single item', args: [[7], 1], expected: [7], comparator: 'unorderedArray' },
      ],
      shield3: [
        { id: 'bhp1-s1', name: '20,000-Echo Top-K Stress', description: 'O(N) bucket sort or O(N log K) heap', generator: 'bounty-top-k-frequent', n: 20000, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'Maximum possible frequency of any element is `len(nums)` -> bucket index `buckets[count]` sorts frequencies in O(N) without even needing a heap!',
        tier2Invariant: 'Count with `Counter`/`Map`, place each number into `buckets[count]`, and sweep from `n` down to `1` until collecting `k` items.',
        tier3Skeleton: {
          python: `from collections import Counter\ndef topKFrequent(nums, k):\n    freq = Counter(nums)\n    buckets = [[] for _ in range(len(nums) + 1)]\n    # fill buckets & collect top k from highest index`,
          javascript: `function topKFrequent(nums, k) {\n  const freq = new Map();\n  for (const x of nums) freq.set(x, (freq.get(x)||0)+1);\n  const buckets = Array.from({ length: nums.length + 1 }, () => []);\n  // fill buckets & sweep downward\n}`,
        },
        tier4Walkthrough: 'Using `Map` in JS preserves numeric key types (whereas plain `{}` turns `-1` into string `"-1"`!).',
      },
      relevantSyntaxIds: ['syn-hashmap', 'syn-heap'],
      worldNuanceIds: ['js-obj-key-coercion', 'py-2d-shallow'],
    },
  ],

  backtracking: [
    {
      id: 'bounty-subsets-dup',
      bossName: 'Mirror Loom',
      bossTitle: 'Bounty I • Level-Duplicate Pruning',
      lore: 'Twin shards spawn duplicate timelines unless pruned strictly at sibling depth.',
      problemTitle: 'Subsets II (With Duplicates)',
      difficulty: 'Medium',
      statement:
        'Given an integer array `nums` that may contain duplicates, return all possible unique subsets (the power set) in any order.',
      constraints: ['0 <= nums.length <= 12'],
      examples: [{ input: 'nums = [1, 2, 2]', output: '[[],[1],[1,2],[1,2,2],[2],[2,2]]' }],
      functionName: 'subsetsWithDup',
      starterCode: {
        python: `def subsetsWithDup(nums):\n    # Sort first; skip sibling duplicates with: if i > start and nums[i] == nums[i-1]: continue\n    pass\n`,
        javascript: `function subsetsWithDup(nums) {\n  // Sort numerically; skip sibling duplicates with: if (i > start && a[i] === a[i-1]) continue\n}\n`,
      },
      referenceSolution: {
        python: `def subsetsWithDup(nums):\n    nums.sort()\n    res = []\n    path = []\n    def dfs(start):\n        res.append(path[:])\n        for i in range(start, len(nums)):\n            if i > start and nums[i] == nums[i - 1]:\n                continue\n            path.append(nums[i])\n            dfs(i + 1)\n            path.pop()\n    dfs(0)\n    return res\n`,
        javascript: `function subsetsWithDup(nums) {\n  const a = [...nums].sort((x, y) => x - y);\n  const res = [], path = [];\n  function dfs(start) {\n    res.push([...path]);\n    for (let i = start; i < a.length; i++) {\n      if (i > start && a[i] === a[i - 1]) continue;\n      path.push(a[i]);\n      dfs(i + 1);\n      path.pop();\n    }\n  }\n  dfs(0);\n  return res;\n}\n`,
      },
      expectedComplexity: { time: 'O(N · 2^N)', space: 'O(N)' },
      shield1: [
        { id: 'bbk1-1', name: 'Classic [1,2,2]', args: [[1, 2, 2]], expected: [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]], comparator: 'unorderedNestedArrays' },
      ],
      shield2: [
        { id: 'bbk1-e1', name: 'Unsorted duplicates [2,1,2]', args: [[2, 1, 2]], expected: [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]], comparator: 'unorderedNestedArrays' },
        { id: 'bbk1-e2', name: 'Empty input', args: [[]], expected: [[]], comparator: 'unorderedNestedArrays' },
      ],
      shield3: [
        { id: 'bbk1-s1', name: '11-Element Duplicate Loom Stress', description: 'Pruned O(N·2^N)', generator: 'bounty-subsets-dup', n: 11, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'Sort `nums` first so duplicates sit side by side.',
        tier2Invariant: '`if i > start and nums[i] == nums[i - 1]: continue` skips duplicate SIBLING branches while still allowing `[2, 2]` deeper in the tree!',
        tier3Skeleton: {
          python: `def subsetsWithDup(nums):\n    nums.sort(); res, path = [], []\n    def dfs(start):\n        res.append(path[:])\n        for i in range(start, len(nums)):\n            if i > start and nums[i] == nums[i-1]: continue\n            path.append(nums[i]); dfs(i + 1); path.pop()\n    dfs(0); return res`,
          javascript: `function subsetsWithDup(nums) {\n  const a = [...nums].sort((x, y) => x - y), res = [], path = [];\n  function dfs(start) {\n    res.push([...path]);\n    for (let i = start; i < a.length; i++) {\n      if (i > start && a[i] === a[i-1]) continue;\n      path.push(a[i]); dfs(i + 1); path.pop();\n    }\n  }\n  dfs(0); return res;\n}`,
        },
        tier4Walkthrough: 'Always snapshot `path[:]` / `[...path]` when recording each subset!',
      },
      relevantSyntaxIds: ['syn-sort'],
      worldNuanceIds: ['py-backtrack-copy', 'js-backtrack-copy'],
    },
    {
      id: 'bounty-n-queens',
      bossName: 'Sovereign of Diagonals',
      bossTitle: 'Bounty II (Hard) • O(1) Diagonal Conflict Backtracking',
      lore: 'Track columns, `r - c`, and `r + c` in O(1) sets to command the chessboard.',
      problemTitle: 'N-Queens II (Count Solutions)',
      difficulty: 'Hard',
      statement:
        'Given an integer `n`, return the number of distinct ways to place `n` queens on an `n x n` chessboard such that no two queens attack each other (same row, column, or diagonal).',
      constraints: ['1 <= n <= 10'],
      examples: [{ input: 'n = 4', output: '2' }, { input: 'n = 1', output: '1' }],
      functionName: 'totalNQueens',
      starterCode: {
        python: `def totalNQueens(n):\n    # Place 1 queen per row; track cols, diag1 (r - c), diag2 (r + c)\n    pass\n`,
        javascript: `function totalNQueens(n) {\n  // Place 1 queen per row; track cols, diag1 (r - c), diag2 (r + c)\n}\n`,
      },
      referenceSolution: {
        python: `def totalNQueens(n):\n    cols, d1, d2 = set(), set(), set()\n    def dfs(r):\n        if r == n:\n            return 1\n        total = 0\n        for c in range(n):\n            if c in cols or (r - c) in d1 or (r + c) in d2:\n                continue\n            cols.add(c); d1.add(r - c); d2.add(r + c)\n            total += dfs(r + 1)\n            cols.remove(c); d1.remove(r - c); d2.remove(r + c)\n        return total\n    return dfs(0)\n`,
        javascript: `function totalNQueens(n) {\n  const cols = new Set(), d1 = new Set(), d2 = new Set();\n  function dfs(r) {\n    if (r === n) return 1;\n    let total = 0;\n    for (let c = 0; c < n; c++) {\n      if (cols.has(c) || d1.has(r - c) || d2.has(r + c)) continue;\n      cols.add(c); d1.add(r - c); d2.add(r + c);\n      total += dfs(r + 1);\n      cols.delete(c); d1.delete(r - c); d2.delete(r + c);\n    }\n    return total;\n  }\n  return dfs(0);\n}\n`,
      },
      expectedComplexity: { time: 'O(N!)', space: 'O(N)' },
      shield1: [
        { id: 'bbk2-1', name: '4-Queens', args: [4], expected: 2 },
        { id: 'bbk2-2', name: '8-Queens classic', args: [8], expected: 92 },
      ],
      shield2: [
        { id: 'bbk2-e1', name: '1-Queen', args: [1], expected: 1 },
        { id: 'bbk2-e2', name: '3-Queens (impossible)', args: [3], expected: 0 },
      ],
      shield3: [
        { id: 'bbk2-s1', name: '10-Queens Backtracking Stress', description: 'O(1) set-pruned N-Queens', generator: 'bounty-n-queens', n: 10, timeLimitMs: 220 },
      ],
      oracleHints: {
        tier1Signal: 'Place exactly ONE queen per row `r = 0..n-1` so row conflicts are impossible!',
        tier2Invariant: 'Every cell on a main diagonal shares `r - c`; every cell on an anti-diagonal shares `r + c`. Check & update 3 sets in O(1)!',
        tier3Skeleton: {
          python: `def totalNQueens(n):\n    cols, d1, d2 = set(), set(), set()\n    def dfs(r):\n        if r == n: return 1\n        # try c in range(n), guard cols/d1/d2, add -> recurse -> remove`,
          javascript: `function totalNQueens(n) {\n  const cols = new Set(), d1 = new Set(), d2 = new Set();\n  // recurse row r = 0..n-1 with O(1) Set conflict checks\n}`,
        },
        tier4Walkthrough: 'O(1) conflict checking via `cols`, `r - c`, and `r + c` makes 10-Queens finish in milliseconds.',
      },
      relevantSyntaxIds: ['syn-set'],
      worldNuanceIds: [],
    },
  ],

  graphs: [
    {
      id: 'bounty-rotting-oranges',
      bossName: 'Blight Wavefront',
      bossTitle: 'Bounty I • Multi-Source BFS',
      lore: 'Multiple blighted cores pulse simultaneously—seed ALL sources into the queue at minute 0!',
      problemTitle: 'Rotting Oranges (Multi-Source BFS)',
      difficulty: 'Medium',
      statement:
        'In a 2D `grid`, `0` = empty, `1` = fresh rune, `2` = blighted rune. Every minute, any fresh rune 4-adjacent to a blighted rune becomes blighted. Return the minimum minutes until no fresh rune remains, or `-1` if impossible.',
      constraints: ['1 <= rows, cols <= 100'],
      examples: [{ input: 'grid = [[2,1,1],[1,1,0],[0,1,1]]', output: '4' }],
      functionName: 'orangesRotting',
      starterCode: {
        python: `from collections import deque\n\ndef orangesRotting(grid):\n    # Push ALL initially blighted cells (2) into deque at t=0, count fresh (1)\n    pass\n`,
        javascript: `function orangesRotting(grid) {\n  // Push ALL initially blighted cells (2) into queue at t=0, count fresh (1)\n}\n`,
      },
      referenceSolution: {
        python: `from collections import deque\n\ndef orangesRotting(grid):\n    rows, cols = len(grid), len(grid[0])\n    q = deque()\n    fresh = 0\n    for r in range(rows):\n        for c in range(cols):\n            if grid[r][c] == 2:\n                q.append((r, c, 0))\n            elif grid[r][c] == 1:\n                fresh += 1\n    minutes = 0\n    while q:\n        r, c, t = q.popleft()\n        minutes = t\n        for dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):\n            nr, nc = r + dr, c + dc\n            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:\n                grid[nr][nc] = 2\n                fresh -= 1\n                q.append((nr, nc, t + 1))\n    return minutes if fresh == 0 else -1\n`,
        javascript: `function orangesRotting(grid) {\n  const rows = grid.length, cols = grid[0].length;\n  const q = [];\n  let fresh = 0;\n  for (let r = 0; r < rows; r++) {\n    for (let c = 0; c < cols; c++) {\n      if (grid[r][c] === 2) q.push([r, c, 0]);\n      else if (grid[r][c] === 1) fresh++;\n    }\n  }\n  const dirs = [[1,0],[-1,0],[0,1],[0,-1]];\n  let head = 0, minutes = 0;\n  while (head < q.length) {\n    const [r, c, t] = q[head++];\n    minutes = t;\n    for (const [dr, dc] of dirs) {\n      const nr = r + dr, nc = c + dc;\n      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {\n        grid[nr][nc] = 2;\n        fresh--;\n        q.push([nr, nc, t + 1]);\n      }\n    }\n  }\n  return fresh === 0 ? minutes : -1;\n}\n`,
      },
      expectedComplexity: { time: 'O(R · C)', space: 'O(R · C)' },
      shield1: [
        { id: 'bgr1-1', name: 'Spreads in 4 mins', args: [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], expected: 4 },
        { id: 'bgr1-2', name: 'Multi-source simultaneous spread', args: [[[2, 1, 1, 1, 2]]], expected: 2 },
      ],
      shield2: [
        { id: 'bgr1-e1', name: 'Unreachable fresh cell', args: [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], expected: -1 },
        { id: 'bgr1-e2', name: 'Zero fresh cells (returns 0!)', args: [[[0, 2]]], expected: 0 },
      ],
      shield3: [
        { id: 'bgr1-s1', name: '70×70 Multi-Source Blight Grid', description: 'O(R·C) simultaneous BFS', generator: 'bounty-rotting-oranges', n: 70, timeLimitMs: 120 },
      ],
      oracleHints: {
        tier1Signal: 'Seed EVERY `2` cell into the BFS queue BEFORE starting the loop so all waves expand in lockstep!',
        tier2Invariant: 'Track `fresh` count and decrement whenever converting `1 -> 2` on enqueue. Return `minutes if fresh == 0 else -1`.',
        tier3Skeleton: {
          python: `from collections import deque\ndef orangesRotting(grid):\n    # scan grid: enqueue (r,c,0) for all 2s, count 1s -> BFS`,
          javascript: `function orangesRotting(grid) {\n  // scan grid: push [r,c,0] for all 2s, count 1s -> BFS with head++\n}`,
        },
        tier4Walkthrough: 'Storing `(r, c, time)` in the queue handles the `fresh == 0` case cleanly without off-by-one minute errors.',
      },
      relevantSyntaxIds: ['syn-queue', 'syn-grid'],
      worldNuanceIds: ['py-pop-zero', 'js-array-shift'],
    },
  ],

  'shortest-paths': [
    {
      id: 'bounty-redundant-conn',
      bossName: 'Cycle Stitcher',
      bossTitle: 'Bounty I • Disjoint Set Union (Union-Find)',
      lore: 'An undirected tree gains one rogue edge—catch the exact link that closes the cycle in O(E·α(V)).',
      problemTitle: 'Redundant Connection (Union-Find)',
      difficulty: 'Medium',
      statement:
        'A tree of `n` nodes labeled `1..n` had one extra undirected edge added, creating a cycle. Given `edges` (`[u, v]`), return the first edge in `edges` that creates a cycle when added in order.',
      constraints: ['3 <= n <= 10,000', 'edges.length == n'],
      examples: [{ input: 'edges = [[1,2],[1,3],[2,3]]', output: '[2, 3]' }],
      functionName: 'findRedundantConnection',
      starterCode: {
        python: `def findRedundantConnection(edges):\n    # Disjoint Set Union (parent[] + path compression)\n    pass\n`,
        javascript: `function findRedundantConnection(edges) {\n  // Disjoint Set Union (parent[] + path compression)\n}\n`,
      },
      referenceSolution: {
        python: `def findRedundantConnection(edges):\n    n = len(edges)\n    parent = list(range(n + 1))\n    rank = [0] * (n + 1)\n    def find(x):\n        while parent[x] != x:\n            parent[x] = parent[parent[x]]\n            x = parent[x]\n        return x\n    for u, v in edges:\n        ru, rv = find(u), find(v)\n        if ru == rv:\n            return [u, v]\n        if rank[ru] < rank[rv]:\n            parent[ru] = rv\n        elif rank[ru] > rank[rv]:\n            parent[rv] = ru\n        else:\n            parent[rv] = ru\n            rank[ru] += 1\n    return []\n`,
        javascript: `function findRedundantConnection(edges) {\n  const n = edges.length;\n  const parent = Array.from({ length: n + 1 }, (_, i) => i);\n  const rank = new Array(n + 1).fill(0);\n  function find(x) {\n    while (parent[x] !== x) {\n      parent[x] = parent[parent[x]];\n      x = parent[x];\n    }\n    return x;\n  }\n  for (const [u, v] of edges) {\n    const ru = find(u), rv = find(v);\n    if (ru === rv) return [u, v];\n    if (rank[ru] < rank[rv]) parent[ru] = rv;\n    else if (rank[ru] > rank[rv]) parent[rv] = ru;\n    else { parent[rv] = ru; rank[ru]++; }\n  }\n  return [];\n}\n`,
      },
      expectedComplexity: { time: 'O(E · α(V))', space: 'O(V)' },
      shield1: [
        { id: 'bdsu-1', name: 'Triangle cycle', args: [[[1, 2], [1, 3], [2, 3]]], expected: [2, 3] },
        { id: 'bdsu-2', name: '5-node cycle', args: [[[1, 2], [2, 3], [3, 4], [1, 4], [1, 5]]], expected: [1, 4] },
      ],
      shield2: [
        { id: 'bdsu-e1', name: 'Cycle at very last edge', args: [[[1, 2], [2, 3], [3, 4], [4, 1]]], expected: [4, 1] },
      ],
      shield3: [
        { id: 'bdsu-s1', name: '10,000-Node DSU Chain Stress', description: 'Near-O(1) path-compressed Union-Find', generator: 'bounty-redundant-conn', n: 10000, timeLimitMs: 100 },
      ],
      oracleHints: {
        tier1Signal: 'Nodes are 1-indexed (`1..n`), so allocate `parent` of length `n + 1`!',
        tier2Invariant: 'Use iterative path halving (`parent[x] = parent[parent[x]]`) so `find()` never overflows recursion depth on 10,000-node chains.',
        tier3Skeleton: {
          python: `def findRedundantConnection(edges):\n    parent = list(range(len(edges) + 1))\n    def find(x):\n        while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]\n        return x\n    # if find(u) == find(v): return [u, v]`,
          javascript: `function findRedundantConnection(edges) {\n  const parent = Array.from({ length: edges.length + 1 }, (_, i) => i);\n  // iterative find(x) + union by rank\n}`,
        },
        tier4Walkthrough: 'Iterative path compression + union by rank keeps every operation amortized O(α(N)) ≈ O(1).',
      },
      relevantSyntaxIds: ['syn-loops'],
      worldNuanceIds: [],
    },
  ],

  'dp-1d-2d': [
    {
      id: 'bounty-lcs',
      bossName: 'Twin-Strand Weaver',
      bossTitle: 'Bounty I • 2D String Prefix DP',
      lore: 'Align two fractured runic scrolls to reveal their longest shared subsequence.',
      problemTitle: 'Longest Common Subsequence',
      difficulty: 'Medium',
      statement:
        'Given two strings `text1` and `text2`, return the length of their longest common subsequence (characters maintain relative order, not necessarily contiguous).',
      constraints: ['0 <= text1.length, text2.length <= 400'],
      examples: [{ input: 'text1 = "abcde", text2 = "ace"', output: '3', explanation: '"ace" has length 3.' }],
      functionName: 'longestCommonSubsequence',
      starterCode: {
        python: `def longestCommonSubsequence(text1, text2):\n    # 2D DP (or rolling 1D row): match -> 1 + diag, mismatch -> max(top, left)\n    pass\n`,
        javascript: `function longestCommonSubsequence(text1, text2) {\n  // 2D DP (or rolling 1D row): match -> 1 + diag, mismatch -> Math.max(top, left)\n}\n`,
      },
      referenceSolution: {
        python: `def longestCommonSubsequence(text1, text2):\n    m, n = len(text1), len(text2)\n    prev = [0] * (n + 1)\n    for i in range(1, m + 1):\n        cur = [0] * (n + 1)\n        c1 = text1[i - 1]\n        for j in range(1, n + 1):\n            if c1 == text2[j - 1]:\n                cur[j] = prev[j - 1] + 1\n            else:\n                cur[j] = prev[j] if prev[j] > cur[j - 1] else cur[j - 1]\n        prev = cur\n    return prev[n]\n`,
        javascript: `function longestCommonSubsequence(text1, text2) {\n  const m = text1.length, n = text2.length;\n  let prev = new Array(n + 1).fill(0);\n  for (let i = 1; i <= m; i++) {\n    const cur = new Array(n + 1).fill(0);\n    for (let j = 1; j <= n; j++) {\n      if (text1[i - 1] === text2[j - 1]) cur[j] = prev[j - 1] + 1;\n      else cur[j] = Math.max(prev[j], cur[j - 1]);\n    }\n    prev = cur;\n  }\n  return prev[n];\n}\n`,
      },
      expectedComplexity: { time: 'O(M · N)', space: 'O(N)' },
      shield1: [
        { id: 'bdp1-1', name: 'Classic ace', args: ['abcde', 'ace'], expected: 3 },
        { id: 'bdp1-2', name: 'Identical strings', args: ['abc', 'abc'], expected: 3 },
      ],
      shield2: [
        { id: 'bdp1-e1', name: 'Disjoint strings', args: ['abc', 'def'], expected: 0 },
        { id: 'bdp1-e2', name: 'Empty string', args: ['', 'abc'], expected: 0 },
      ],
      shield3: [
        { id: 'bdp1-s1', name: '260×260 2D Scroll Matrix Stress', description: 'Bottom-up O(M·N) DP', generator: 'bounty-lcs', n: 260, timeLimitMs: 150 },
      ],
      oracleHints: {
        tier1Signal: 'Define `dp[i][j]` = LCS length of `text1[:i]` and `text2[:j]` with 0-padded row 0 and column 0.',
        tier2Invariant: 'If `text1[i-1] == text2[j-1]`, take `1 + dp[i-1][j-1]`; else take `max(dp[i-1][j], dp[i][j-1])`. Avoid `[[0]*n]*m` shallow-copy bugs!',
        tier3Skeleton: {
          python: `def longestCommonSubsequence(text1, text2):\n    m, n = len(text1), len(text2)\n    dp = [[0]*(n+1) for _ in range(m+1)]\n    # fill i in 1..m, j in 1..n`,
          javascript: `function longestCommonSubsequence(text1, text2) {\n  const m = text1.length, n = text2.length;\n  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));\n  // fill i in 1..m, j in 1..n\n}`,
        },
        tier4Walkthrough: 'Compressing to `prev` and `cur` rows reduces memory from O(M·N) down to O(N).',
      },
      relevantSyntaxIds: ['syn-grid', 'syn-loops'],
      worldNuanceIds: ['py-2d-shallow', 'js-2d-fill-ref'],
    },
    {
      id: 'bounty-partition-subset',
      bossName: 'Balance Scale Warden',
      bossTitle: 'Bounty II • 0/1 Knapsack Backward Sweep',
      lore: 'Split the treasure into two equal halves—sweep capacity BACKWARD so no relic is used twice!',
      problemTitle: 'Partition Equal Subset Sum (0/1 Knapsack)',
      difficulty: 'Medium',
      statement:
        'Given an array of positive integers `nums`, return `true` if you can partition the array into two subsets with equal sum.',
      constraints: ['1 <= nums.length <= 200', '1 <= nums[i] <= 100'],
      examples: [{ input: 'nums = [1, 5, 11, 5]', output: 'true', explanation: '[1, 5, 5] and [11].' }],
      functionName: 'canPartition',
      starterCode: {
        python: `def canPartition(nums):\n    # If total sum is odd -> False; else 0/1 Knapsack target = total // 2 (loop BACKWARD!)\n    pass\n`,
        javascript: `function canPartition(nums) {\n  // If total sum is odd -> false; else 0/1 Knapsack target = total / 2 (loop BACKWARD!)\n}\n`,
      },
      referenceSolution: {
        python: `def canPartition(nums):\n    total = sum(nums)\n    if total % 2 != 0:\n        return False\n    target = total // 2\n    dp = [False] * (target + 1)\n    dp[0] = True\n    for x in nums:\n        for s in range(target, x - 1, -1):\n            if dp[s - x]:\n                dp[s] = True\n        if dp[target]:\n            return True\n    return dp[target]\n`,
        javascript: `function canPartition(nums) {\n  let total = 0;\n  for (const x of nums) total += x;\n  if (total % 2 !== 0) return false;\n  const target = total >> 1;\n  const dp = new Array(target + 1).fill(false);\n  dp[0] = true;\n  for (const x of nums) {\n    for (let s = target; s >= x; s--) {\n      if (dp[s - x]) dp[s] = true;\n    }\n    if (dp[target]) return true;\n  }\n  return dp[target];\n}\n`,
      },
      expectedComplexity: { time: 'O(N · Sum)', space: 'O(Sum)' },
      shield1: [
        { id: 'bdp2-1', name: 'Balanced partition', args: [[1, 5, 11, 5]], expected: true },
        { id: 'bdp2-2', name: 'Impossible even sum', args: [[1, 2, 3, 5]], expected: false },
      ],
      shield2: [
        { id: 'bdp2-e1', name: 'Single element (no reuse trap!)', args: [[2]], expected: false },
        { id: 'bdp2-e2', name: 'Needs backward loop ([2, 2, 3, 5] -> false)', args: [[2, 2, 3, 5]], expected: false },
      ],
      shield3: [
        { id: 'bdp2-s1', name: '160-Relic 0/1 Knapsack Stress', description: 'O(N·Sum) backward 1D DP', generator: 'bounty-partition-subset', n: 160, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'If `sum(nums)` is odd, equal split is immediately impossible. Otherwise find a subset summing to `total // 2`.',
        tier2Invariant: 'Loop `s` BACKWARD from `target` down to `x`! Looping forward lets a single element be reused multiple times (failing `[2]` -> `true`!).',
        tier3Skeleton: {
          python: `def canPartition(nums):\n    tot = sum(nums)\n    if tot % 2: return False\n    target = tot // 2; dp = [False]*(target+1); dp[0] = True\n    for x in nums:\n        for s in range(target, x - 1, -1):\n            if dp[s - x]: dp[s] = True\n    return dp[target]`,
          javascript: `function canPartition(nums) {\n  const tot = nums.reduce((a, b) => a + b, 0);\n  if (tot % 2) return false;\n  const target = tot / 2, dp = new Array(target + 1).fill(false); dp[0] = true;\n  for (const x of nums) for (let s = target; s >= x; s--) if (dp[s - x]) dp[s] = true;\n  return dp[target];\n}`,
        },
        tier4Walkthrough: 'This backward loop direction is the defining difference between 0/1 Knapsack and Unbounded Knapsack (Coin Change).',
      },
      relevantSyntaxIds: ['syn-loops'],
      worldNuanceIds: ['py-floor-div'],
    },
    {
      id: 'bounty-lis',
      bossName: 'Ascension Spire',
      bossTitle: 'Bounty III (Hard-Pace) • O(N log N) Patience Sorting',
      lore: 'Twenty thousand shards shatter O(N²) DP—combine minimal tails with Binary Search!',
      problemTitle: 'Longest Increasing Subsequence (O(N log N))',
      difficulty: 'Medium',
      statement:
        'Given an integer array `nums`, return the length of the longest strictly increasing subsequence in O(N log N) time.',
      constraints: ['0 <= nums.length <= 25,000'],
      examples: [{ input: 'nums = [10, 9, 2, 5, 3, 7, 101, 18]', output: '4', explanation: '[2, 3, 7, 101].' }],
      functionName: 'lengthOfLIS',
      starterCode: {
        python: `import bisect\n\ndef lengthOfLIS(nums):\n    # Maintain sorted tails[]; binary search first tails[i] >= x\n    pass\n`,
        javascript: `function lengthOfLIS(nums) {\n  // Maintain sorted tails[]; binary search first tails[i] >= x\n}\n`,
      },
      referenceSolution: {
        python: `import bisect\n\ndef lengthOfLIS(nums):\n    tails = []\n    for x in nums:\n        idx = bisect.bisect_left(tails, x)\n        if idx == len(tails):\n            tails.append(x)\n        else:\n            tails[idx] = x\n    return len(tails)\n`,
        javascript: `function lengthOfLIS(nums) {\n  const tails = [];\n  for (const x of nums) {\n    let lo = 0, hi = tails.length;\n    while (lo < hi) {\n      const mid = (lo + hi) >> 1;\n      if (tails[mid] < x) lo = mid + 1;\n      else hi = mid;\n    }\n    if (lo === tails.length) tails.push(x);\n    else tails[lo] = x;\n  }\n  return tails.length;\n}\n`,
      },
      expectedComplexity: { time: 'O(N log N)', space: 'O(N)' },
      shield1: [
        { id: 'bdp3-1', name: 'Classic LIS', args: [[10, 9, 2, 5, 3, 7, 101, 18]], expected: 4 },
        { id: 'bdp3-2', name: 'Mixed valleys', args: [[0, 1, 0, 3, 2, 3]], expected: 4 },
      ],
      shield2: [
        { id: 'bdp3-e1', name: 'All equal (must be STRICTLY increasing)', args: [[7, 7, 7, 7]], expected: 1 },
        { id: 'bdp3-e2', name: 'Empty array', args: [[]], expected: 0 },
      ],
      shield3: [
        { id: 'bdp3-s1', name: '18,000-Element Patience Sort Stress', description: 'Breaks O(N²) DP; passes O(N log N) tails+BS', generator: 'bounty-lis', n: 18000, timeLimitMs: 120 },
      ],
      oracleHints: {
        tier1Signal: '`tails[k]` stores the SMALLEST possible tail of any increasing subsequence of length `k + 1`. Because `tails` is always strictly sorted, Binary Search applies!',
        tier2Invariant: 'Use `bisect_left` (lower bound `tails[mid] >= x`), NOT `bisect_right`, so equal elements replace rather than extend!',
        tier3Skeleton: {
          python: `import bisect\ndef lengthOfLIS(nums):\n    tails = []\n    for x in nums:\n        i = bisect.bisect_left(tails, x)\n        if i == len(tails): tails.append(x)\n        else: tails[i] = x\n    return len(tails)`,
          javascript: `function lengthOfLIS(nums) {\n  const tails = [];\n  for (const x of nums) {\n    // lower-bound binary search on tails for first >= x\n  }\n  return tails.length;\n}`,
        },
        tier4Walkthrough: 'Replacing a larger tail with a smaller `x` never reduces the best length so far and strictly makes future extensions easier.',
      },
      relevantSyntaxIds: ['syn-binary-search'],
      worldNuanceIds: ['both-bs-overflow'],
    },
  ],
};
