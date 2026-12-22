export interface ConstraintRow {
  nRange: string;
  targetBigO: string;
  patterns: string;
  signal: string;
}

export interface DataStructureRow {
  structure: string;
  access: string;
  search: string;
  insert: string;
  delete: string;
  space: string;
  builtins: string;
}

export interface DecisionBranch {
  ifYouSee: string;
  usePattern: string;
  why: string;
  anchorWorld: string;
}

export interface TraversalRow {
  name: string;
  time: string;
  space: string;
  bestFor: string;
  notes: string;
}

export interface CoreTemplate {
  id: string;
  title: string;
  whenToUse: string;
  complexity: string;
  python: string;
  javascript: string;
}

export const CONSTRAINT_TO_BIG_O: ConstraintRow[] = [
  {
    nRange: 'N ≤ 10–12',
    targetBigO: 'O(N!) or O(2^N · N)',
    patterns: 'Backtracking, Permutations, N-Queens, TSP',
    signal: 'Generate all permutations / arrangements / board placements',
  },
  {
    nRange: 'N ≤ 20–24',
    targetBigO: 'O(2^N) or O(2^N · N)',
    patterns: 'Subsets Backtracking, Bitmask DP, Meet-in-the-Middle',
    signal: 'Choose / skip each element, small state bitmask',
  },
  {
    nRange: 'N ≤ 100–400',
    targetBigO: 'O(N³)',
    patterns: 'Interval DP, Floyd-Warshall, 3D DP',
    signal: 'All-pairs shortest paths or splitting ranges [i..k..j]',
  },
  {
    nRange: 'N ≤ 1,500–5,000',
    targetBigO: 'O(N²)',
    patterns: '2D Grid/String DP (LCS, Edit Distance), Nested Pairs',
    signal: 'Two strings of length ≤ 2,000 or pairwise comparison',
  },
  {
    nRange: 'N ≤ 10^5 – 5·10^5',
    targetBigO: 'O(N log N) or O(N)',
    patterns: 'Hash Map, Two Pointers, Sliding Window, Monotonic Stack, Heap, Sorting, Greedy, BFS/DFS',
    signal: 'Most common interview sweet spot — O(N²) will TLE Shield III!',
  },
  {
    nRange: 'N ≤ 10^6 – 10^7',
    targetBigO: 'O(N)',
    patterns: 'Linear scan, Prefix Sum, Counting Sort, Bitwise XOR, Kadane',
    signal: 'Even O(N log N) sorting may be too slow; avoid extra passes',
  },
  {
    nRange: 'N ≥ 10^9 (up to 10^18)',
    targetBigO: 'O(log N) or O(1)',
    patterns: 'Binary Search on Answer, Fast Power, Math / Bitwise Formula',
    signal: 'Monotonic feasibility predicate or closed-form math',
  },
];

export const DATA_STRUCTURE_COMPLEXITY: DataStructureRow[] = [
  {
    structure: 'Dynamic Array / List',
    access: 'O(1)',
    search: 'O(N)',
    insert: 'O(1) end / O(N) mid',
    delete: 'O(1) end / O(N) mid',
    space: 'O(N)',
    builtins: 'Py: list | JS: Array',
  },
  {
    structure: 'Hash Map / Hash Set',
    access: 'N/A',
    search: 'O(1) avg',
    insert: 'O(1) avg',
    delete: 'O(1) avg',
    space: 'O(N)',
    builtins: 'Py: dict, set, Counter | JS: Map, Set',
  },
  {
    structure: 'Stack / Queue / Deque',
    access: 'O(1) ends',
    search: 'O(N)',
    insert: 'O(1)',
    delete: 'O(1)',
    space: 'O(N)',
    builtins: 'Py: collections.deque | JS: Array + head ptr',
  },
  {
    structure: 'Binary Heap (PQ)',
    access: 'O(1) min/max',
    search: 'O(N)',
    insert: 'O(log N)',
    delete: 'O(log N) pop top',
    space: 'O(N)',
    builtins: 'Py: heapq (min-heap) | JS: custom MinHeap',
  },
  {
    structure: 'Linked List (Singly/Doubly)',
    access: 'O(N)',
    search: 'O(N)',
    insert: 'O(1) w/ ref',
    delete: 'O(1) w/ ref',
    space: 'O(N)',
    builtins: 'Doubly Linked List + Map → O(1) LRU Cache',
  },
  {
    structure: 'Trie (Prefix Tree)',
    access: 'O(L)',
    search: 'O(L)',
    insert: 'O(L)',
    delete: 'O(L)',
    space: 'O(Σ · total chars)',
    builtins: 'Nested dict / Map by char; L = word length',
  },
  {
    structure: 'Disjoint Set (Union-Find)',
    access: 'N/A',
    search: 'O(α(N)) ≈ O(1)',
    insert: 'O(α(N)) ≈ O(1)',
    delete: 'N/A',
    space: 'O(N)',
    builtins: 'parent[] + rank[] w/ path compression',
  },
  {
    structure: 'Adjacency List Graph',
    access: 'O(deg(v))',
    search: 'O(V + E)',
    insert: 'O(1) edge',
    delete: 'O(deg(v))',
    space: 'O(V + E)',
    builtins: 'Py: defaultdict(list) | JS: Map / Array[]',
  },
];

export const PATTERN_DECISION_TREE: DecisionBranch[] = [
  {
    ifYouSee: 'Sorted array + target pair / triplet / palindrome',
    usePattern: 'Two Pointers',
    why: 'Converging L & R pointers shrink search space in O(N) time and O(1) space.',
    anchorWorld: 'Two Pointers',
  },
  {
    ifYouSee: 'Contiguous subarray / substring with min/max length or sum',
    usePattern: 'Sliding Window',
    why: 'Expand R to satisfy condition, shrink L while valid — each index moves at most once.',
    anchorWorld: 'Sliding Window',
  },
  {
    ifYouSee: 'Fast lookup of complement, duplicate, anagram, or frequency',
    usePattern: 'Hash Map / Set',
    why: 'Trades O(N) memory to eliminate inner O(N) scans down to O(1) lookup.',
    anchorWorld: 'Arrays & Hashing',
  },
  {
    ifYouSee: 'Next greater/smaller element, span, or histogram area',
    usePattern: 'Monotonic Stack',
    why: 'Maintains increasing/decreasing candidates so each element pushes & pops once → O(N).',
    anchorWorld: 'Stacks & Monotonic',
  },
  {
    ifYouSee: 'Sorted input OR "minimize the maximum / feasible K"',
    usePattern: 'Binary Search (Index or Answer)',
    why: 'Monotonic True/False boundary cuts space in half each step → O(log N).',
    anchorWorld: 'Binary Search',
  },
  {
    ifYouSee: 'Top-K elements, Kth largest, merge K sorted streams, running median',
    usePattern: 'Heap / Priority Queue',
    why: 'Bounded size-K heap keeps operations O(log K) instead of full O(N log N) sort.',
    anchorWorld: 'Heaps & Priority Queues',
  },
  {
    ifYouSee: 'Overlapping ranges, meeting rooms, or static range sums',
    usePattern: 'Sort Intervals / Prefix Sums',
    why: 'Sorting by start aligns merges; prefix[r+1] - prefix[l] answers sums in O(1).',
    anchorWorld: 'Prefix Sums & Intervals',
  },
  {
    ifYouSee: 'Linked list cycle, midpoint, or O(1) LRU eviction',
    usePattern: 'Fast/Slow Pointers or DLL + Map',
    why: 'Floyd tortoise/hare finds cycles in O(1) space; DLL+Map enables O(1) move-to-front.',
    anchorWorld: 'Linked Lists',
  },
  {
    ifYouSee: 'Unweighted shortest path / level-by-level spread (grid or graph)',
    usePattern: 'BFS (Queue)',
    why: 'First time a node is dequeued guarantees minimum edge distance.',
    anchorWorld: 'Graphs (BFS / DFS)',
  },
  {
    ifYouSee: 'Weighted shortest path (non-negative) or dependency order / cycle',
    usePattern: 'Dijkstra (Min-Heap) / Topo Sort (Kahn)',
    why: 'Greedy min-heap expands settled shortest distances; indegree-0 queue detects DAG cycles.',
    anchorWorld: 'Shortest Paths & Union-Find',
  },
  {
    ifYouSee: 'Find ALL combinations, subsets, permutations, or valid boards (N ≤ 20)',
    usePattern: 'Backtracking (Choose → Explore → Unchoose)',
    why: 'Explores decision tree with early pruning when constraints are violated.',
    anchorWorld: 'Backtracking',
  },
  {
    ifYouSee: 'Count ways or min/max value with overlapping subproblems',
    usePattern: 'Dynamic Programming (1D / 2D)',
    why: 'Define crisp state dp[i] (or dp[i][j]) + recurrence + base case to avoid exponential re-work.',
    anchorWorld: 'Dynamic Programming',
  },
];

export const SORTING_AND_TRAVERSAL_REF: TraversalRow[] = [
  {
    name: 'Built-in Sort (Timsort / V8)',
    time: 'O(N log N)',
    space: 'O(N) / O(log N)',
    bestFor: 'General sorting, interval merging, greedy prep',
    notes: 'JS Trap: ALWAYS pass (a, b) => a - b for numbers!',
  },
  {
    name: 'Counting / Bucket Sort',
    time: 'O(N + K)',
    space: 'O(N + K)',
    bestFor: 'Top-K frequent elements, small bounded integers/chars',
    notes: 'Beats O(N log N) when value range K is small.',
  },
  {
    name: 'Tree DFS (Pre / In / Post)',
    time: 'O(N)',
    space: 'O(H) stack',
    bestFor: 'Inorder = sorted BST; Postorder = height/diameter/bottom-up',
    notes: 'H = log N (balanced) to N (skewed).',
  },
  {
    name: 'Tree / Graph BFS',
    time: 'O(V + E)',
    space: 'O(V)',
    bestFor: 'Shortest unweighted path, right-side view, multi-source spread',
    notes: 'Mark visited ON ENQUEUE (not dequeue) to prevent duplicates.',
  },
  {
    name: 'Dijkstra Shortest Path',
    time: 'O((V + E) log V)',
    space: 'O(V + E)',
    bestFor: 'Weighted graphs with non-negative edge weights',
    notes: 'Skip stale heap entries when dist > best[u].',
  },
  {
    name: 'Topological Sort (Kahn BFS)',
    time: 'O(V + E)',
    space: 'O(V + E)',
    bestFor: 'Course schedule, build order, directed cycle detection',
    notes: 'Visited count < V means a directed cycle exists.',
  },
];

export const CORE_INTERVIEW_TEMPLATES: CoreTemplate[] = [
  {
    id: 'tpl-binary-search',
    title: 'Binary Search on Answer (Leftmost Feasible)',
    whenToUse: 'Monotonic predicate ok(mid): find smallest valid value in [lo, hi].',
    complexity: 'O(log(hi - lo) · cost(ok))',
    python: `lo, hi = min_val, max_val
while lo < hi:
    mid = lo + (hi - lo) // 2
    if is_feasible(mid):
        hi = mid          # keep mid, try smaller
    else:
        lo = mid + 1      # mid failed, search right
return lo`,
    javascript: `let lo = minVal, hi = maxVal;
while (lo < hi) {
  const mid = lo + Math.floor((hi - lo) / 2);
  if (isFeasible(mid)) hi = mid;
  else lo = mid + 1;
}
return lo;`,
  },
  {
    id: 'tpl-sliding-window',
    title: 'Variable-Size Sliding Window',
    whenToUse: 'Longest/shortest contiguous subarray or substring meeting a condition.',
    complexity: 'O(N) Time • O(K) Space',
    python: `left = 0
best = 0
counts = {}
for right, ch in enumerate(s):
    counts[ch] = counts.get(ch, 0) + 1
    while window_invalid(counts):
        counts[s[left]] -= 1
        if counts[s[left]] == 0:
            del counts[s[left]]
        left += 1
    best = max(best, right - left + 1)
return best`,
    javascript: `let left = 0, best = 0;
const counts = new Map();
for (let right = 0; right < s.length; right++) {
  counts.set(s[right], (counts.get(s[right]) || 0) + 1);
  while (windowInvalid(counts)) {
    const c = counts.get(s[left]) - 1;
    if (c === 0) counts.delete(s[left]);
    else counts.set(s[left], c);
    left++;
  }
  best = Math.max(best, right - left + 1);
}
return best;`,
  },
  {
    id: 'tpl-monotonic-stack',
    title: 'Monotonic Decreasing Stack (Next Greater)',
    whenToUse: 'Find next warmer day / next greater element / span in O(N).',
    complexity: 'O(N) Time • O(N) Space',
    python: `ans = [-1] * len(nums)
stack = []  # stores indices with decreasing values
for i, val in enumerate(nums):
    while stack and nums[stack[-1]] < val:
        idx = stack.pop()
        ans[idx] = val
    stack.append(i)
return ans`,
    javascript: `const ans = new Array(nums.length).fill(-1);
const stack = []; // indices with decreasing values
for (let i = 0; i < nums.length; i++) {
  while (stack.length && nums[stack[stack.length - 1]] < nums[i]) {
    ans[stack.pop()] = nums[i];
  }
  stack.push(i);
}
return ans;`,
  },
  {
    id: 'tpl-grid-bfs',
    title: 'Multi-Source / Grid Shortest Path BFS',
    whenToUse: 'Minimum steps in 2D grid (islands, rotting oranges, mazes).',
    complexity: 'O(R · C) Time • O(R · C) Space',
    python: `from collections import deque
R, C = len(grid), len(grid[0])
q = deque([(sr, sc, 0)])
seen = {(sr, sc)}
while q:
    r, c, dist = q.popleft()
    for dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):
        nr, nc = r + dr, c + dc
        if 0 <= nr < R and 0 <= nc < C and (nr, nc) not in seen and grid[nr][nc] != '#':
            seen.add((nr, nc))
            q.append((nr, nc, dist + 1))`,
    javascript: `const R = grid.length, C = grid[0].length;
const q = [[sr, sc, 0]];
let head = 0; // O(1) dequeue!
const seen = new Set([\`\${sr},\${sc}\`]);
const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
while (head < q.length) {
  const [r, c, dist] = q[head++];
  for (const [dr, dc] of dirs) {
    const nr = r + dr, nc = c + dc, key = \`\${nr},\${nc}\`;
    if (nr >= 0 && nr < R && nc >= 0 && nc < C && !seen.has(key) && grid[nr][nc] !== '#') {
      seen.add(key);
      q.push([nr, nc, dist + 1]);
    }
  }
}`,
  },
  {
    id: 'tpl-backtracking',
    title: 'Backtracking (Subsets / Combination Sum)',
    whenToUse: 'Explore all valid choices with pruning and duplicate skipping.',
    complexity: 'O(2^N · N)',
    python: `nums.sort()
res, path = [], []
def dfs(start, rem):
    if rem == 0:
        res.append(path.copy())
        return
    for i in range(start, len(nums)):
        if i > start and nums[i] == nums[i - 1]:
            continue  # skip duplicate branch
        if nums[i] > rem:
            break     # prune sorted tail
        path.append(nums[i])
        dfs(i + 1, rem - nums[i])
        path.pop()
dfs(0, target)
return res`,
    javascript: `nums.sort((a, b) => a - b);
const res = [], path = [];
function dfs(start, rem) {
  if (rem === 0) { res.push([...path]); return; }
  for (let i = start; i < nums.length; i++) {
    if (i > start && nums[i] === nums[i - 1]) continue;
    if (nums[i] > rem) break;
    path.push(nums[i]);
    dfs(i + 1, rem - nums[i]);
    path.pop();
  }
}
dfs(0, target);
return res;`,
  },
];
