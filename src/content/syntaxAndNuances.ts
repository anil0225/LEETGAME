import { LanguageNuance, SyntaxCard } from '../types/game';

export const SYNTAX_CARDS: SyntaxCard[] = [
  {
    id: 'syn-loops',
    category: 'Foundations',
    title: 'Index & Value Loops',
    summary: 'Iterate with index + value, or iterate in reverse.',
    python: {
      code: `for i, val in enumerate(nums):\n    pass\n# Reverse:\nfor i in range(len(nums) - 1, -1, -1):\n    pass`,
      note: 'enumerate() gives (index, value) cleanly; range(n-1, -1, -1) stops at 0.',
    },
    javascript: {
      code: `for (let i = 0; i < nums.length; i++) {\n  const val = nums[i];\n}\n// Reverse:\nfor (let i = nums.length - 1; i >= 0; i--) {}`,
      note: 'Prefer classic for-loop over forEach when you need early return/break.',
    },
  },
  {
    id: 'syn-hashmap',
    category: 'Hash & Sets',
    title: 'Hash Map / Frequency Counter',
    summary: 'O(1) key-value lookup, counting, and complement tracking.',
    python: {
      code: `seen = {}\nseen[x] = seen.get(x, 0) + 1\n# Or: from collections import Counter, defaultdict\nfreq = defaultdict(int)\nfreq[x] += 1`,
      note: 'dict.get(k, 0) avoids KeyError; defaultdict(list) is great for adjacency lists.',
    },
    javascript: {
      code: `const seen = new Map();\nseen.set(x, (seen.get(x) || 0) + 1);\nif (seen.has(target)) return seen.get(target);`,
      note: 'Always use Map (not plain {}) for numeric keys or frequent deletes—Map keeps key types intact.',
    },
  },
  {
    id: 'syn-set',
    category: 'Hash & Sets',
    title: 'Hash Set Membership',
    summary: 'O(1) existence check and deduplication.',
    python: {
      code: `visited = set()\nvisited.add(x)\nif x in visited:\n    visited.remove(x)  # or .discard(x)`,
      note: 'discard(x) never throws if x is missing; tuples (r, c) are hashable set keys!',
    },
    javascript: {
      code: `const visited = new Set();\nvisited.add(x);\nif (visited.has(x)) visited.delete(x);\n// Note: use visited.size (NOT .length)`,
      note: 'For grid coords (r, c), encode as `${r},${c}` or r * cols + c since JS arrays compare by reference.',
    },
  },
  {
    id: 'syn-pointers',
    category: 'Pointers & Slices',
    title: 'Two Pointers & Window Bounds',
    summary: 'Initialize left/right boundaries and swap elements.',
    python: {
      code: `left, right = 0, len(arr) - 1\nwhile left < right:\n    arr[left], arr[right] = arr[right], arr[left]\n    left += 1\n    right -= 1`,
      note: 'Python tuple unpacking swaps in one line without a temp variable.',
    },
    javascript: {
      code: `let left = 0, right = arr.length - 1;\nwhile (left < right) {\n  [arr[left], arr[right]] = [arr[right], arr[left]];\n  left++; right--;\n}`,
      note: 'Destructuring swap [a, b] = [b, a] is clean; watch window length = right - left + 1.',
    },
  },
  {
    id: 'syn-binary-search',
    category: 'Pointers & Slices',
    title: 'Binary Search Midpoint',
    summary: 'Compute midpoint cleanly without float issues.',
    python: {
      code: `lo, hi = 0, len(nums) - 1\nwhile lo <= hi:\n    mid = (lo + hi) // 2`,
      note: 'Always use // (integer floor division); single / produces a float in Python 3!',
    },
    javascript: {
      code: `let lo = 0, hi = nums.length - 1;\nwhile (lo <= hi) {\n  const mid = lo + Math.floor((hi - lo) / 2);\n}`,
      note: 'Avoid (lo + hi) >> 1 when values exceed 2^31 - 1; Math.floor((lo + hi) / 2) is safe up to 2^53.',
    },
  },
  {
    id: 'syn-stack',
    category: 'Stacks & Queues',
    title: 'Stack (LIFO)',
    summary: 'Push, peek top, and pop in O(1).',
    python: {
      code: `stack = []\nstack.append(val)\ntop = stack[-1]\npopped = stack.pop()`,
      note: 'Check `while stack and stack[-1] < cur:` before indexing stack[-1].',
    },
    javascript: {
      code: `const stack = [];\nstack.push(val);\nconst top = stack[stack.length - 1];\nconst popped = stack.pop();`,
      note: 'Or stack.at(-1) in ES2022+. Always guard stack.length > 0.',
    },
  },
  {
    id: 'syn-queue',
    category: 'Stacks & Queues',
    title: 'Queue (FIFO) for BFS',
    summary: 'O(1) dequeue for level-order BFS traversals.',
    python: {
      code: `from collections import deque\nq = deque([start])\nwhile q:\n    cur = q.popleft()\n    q.append(nxt)`,
      note: 'NEVER use list.pop(0) in BFS — it is O(N) per pop! Always use deque.popleft().',
    },
    javascript: {
      code: `const q = [start];\nlet head = 0;\nwhile (head < q.length) {\n  const cur = q[head++];\n  q.push(nxt);\n}`,
      note: 'Index pointer `head++` gives true O(1) dequeue in JS without O(N) Array.shift()!',
    },
  },
  {
    id: 'syn-heap',
    category: 'Heaps',
    title: 'Priority Queue / Min-Heap',
    summary: 'Extract minimum (or maximum) in O(log N).',
    python: {
      code: `import heapq\nh = []\nheapq.heappush(h, (dist, node))\nd, u = heapq.heappop(h)\n# Max-heap trick: negate values (-val)`,
      note: 'Python heapq is a Min-Heap. Push (-val) for a Max-Heap and negate on pop.',
    },
    javascript: {
      code: `class MinHeap {\n  constructor() { this.a = []; }\n  push(x) { const a=this.a; a.push(x); let i=a.length-1;\n    while(i>0){const p=(i-1)>>1; if(a[p][0]<=a[i][0])break; [a[p],a[i]]=[a[i],a[p]]; i=p;} }\n  pop() { const a=this.a, top=a[0], last=a.pop(); if(a.length){a[0]=last; let i=0;\n    while(true){let s=i,l=2*i+1,r=2*i+2; if(l<a.length&&a[l][0]<a[s][0])s=l;\n    if(r<a.length&&a[r][0]<a[s][0])s=r; if(s===i)break; [a[i],a[s]]=[a[s],a[i]]; i=s;}} return top; }\n}`,
      note: 'JS has no built-in heap—keep this 10-line MinHeap idiom in your pocket!',
    },
  },
  {
    id: 'syn-sort',
    category: 'Sorting',
    title: 'Numeric & Custom Key Sorting',
    summary: 'Sort numbers ascending/descending or intervals by start.',
    python: {
      code: `nums.sort()  # in-place O(N log N)\nnums.sort(reverse=True)\nintervals.sort(key=lambda x: (x[0], -x[1]))`,
      note: 'Python Timsort is stable and numeric by default.',
    },
    javascript: {
      code: `nums.sort((a, b) => a - b); // ascending!\nnums.sort((a, b) => b - a); // descending\nintervals.sort((a, b) => a[0] - b[0]);`,
      note: 'CRITICAL: JS .sort() without a comparator sorts as STRINGS ("10" < "2")!',
    },
  },
  {
    id: 'syn-grid',
    category: 'Trees & Graphs',
    title: '2D Grid Creation & 4-Way Neighbors',
    summary: 'Safely allocate R x C matrices and walk up/down/left/right.',
    python: {
      code: `rows, cols = len(grid), len(grid[0])\ndp = [[0] * cols for _ in range(rows)]\nfor dr, dc in ((1,0), (-1,0), (0,1), (0,-1)):\n    nr, nc = r + dr, c + dc`,
      note: 'NEVER write [[0]*cols]*rows — all rows would reference the exact same list!',
    },
    javascript: {
      code: `const rows = grid.length, cols = grid[0].length;\nconst dp = Array.from({ length: rows }, () => Array(cols).fill(0));\nconst dirs = [[1,0],[-1,0],[0,1],[0,-1]];`,
      note: 'Avoid Array(rows).fill(Array(cols).fill(0)) — same shared-reference bug!',
    },
  },
  {
    id: 'syn-math',
    category: 'DP & Math',
    title: 'Infinity, Ceil Division & Math',
    summary: 'Sentinel values for DP/Dijkstra and integer ceiling division.',
    python: {
      code: `INF = float('inf')\n# Ceiling division a / b:\nceil_div = (a + b - 1) // b\nbest = max(best, candidate)`,
      note: '(a + b - 1) // b avoids floating-point precision loss for huge integers.',
    },
    javascript: {
      code: `const INF = Infinity;\nconst ceilDiv = Math.ceil(a / b);\nconst best = Math.max(a, b);`,
      note: 'Avoid Math.max(...hugeArray) — spreading >65k items can cause Maximum call stack exceeded!',
    },
  },
  {
    id: 'syn-bits',
    category: 'Bits',
    title: 'Bitwise XOR, Masks & Shifts',
    summary: 'Cancel duplicates with XOR, test/set kth bit.',
    python: {
      code: `acc = 0\nfor x in nums:\n    acc ^= x\nis_set = (mask >> k) & 1\nmask |= (1 << k)`,
      note: 'x ^ x == 0 and x ^ 0 == x; order does not matter (commutative & associative).',
    },
    javascript: {
      code: `let acc = 0;\nfor (const x of nums) acc ^= x;\nconst isSet = (mask >> k) & 1;\nmask |= (1 << k);`,
      note: 'JS bitwise ops operate on signed 32-bit integers (watch k >= 31).',
    },
  },
];

export const LANGUAGE_NUANCES: LanguageNuance[] = [
  {
    id: 'py-floor-div',
    language: 'python',
    category: 'Math & Division',
    title: 'Python `/` is Float; `//` Floors Toward -∞',
    worldId: 'basics-forge',
    trapCode: `mid = (lo + hi) / 2   # Float! TypeError on list index\n-3 // 2               # Equals -2, NOT -1`,
    safeCode: `mid = (lo + hi) // 2  # Integer index\nint(-3 / 2)           # Truncates toward 0 -> -1`,
    explanation:
      'In Python 3, `/` always returns a float (crashing list indexing). Use `//` for non-negative indices, and `int(a / b)` if you need truncation toward zero on negative numbers.',
    detectRegex: '\\bmid\\s*=\\s*[^\\n]*\\/\\s*2(?!\\s*\\/)',
  },
  {
    id: 'js-sort-lex',
    language: 'javascript',
    category: 'Sorting',
    title: 'JS `.sort()` Sorts Lexicographically by Default!',
    worldId: 'basics-forge',
    trapCode: `[10, 2, 1, 20].sort()  // [1, 10, 2, 20] !!`,
    safeCode: `[10, 2, 1, 20].sort((a, b) => a - b)  // [1, 2, 10, 20]`,
    explanation:
      'JavaScript converts elements to strings before sorting when no comparator is provided. Always pass `(a, b) => a - b` for numeric sorting!',
    detectRegex: '\\.sort\\(\\s*\\)',
  },
  {
    id: 'js-obj-key-coercion',
    language: 'javascript',
    category: 'Hash Maps',
    title: 'Plain JS Objects Coerce Keys to Strings (Prefer `Map`)',
    worldId: 'arrays-hashing',
    trapCode: `const m = {}; m[2] = 0;\nif (m[2]) { /* Falsy! Index 0 is skipped! */ }`,
    safeCode: `const m = new Map(); m.set(2, 0);\nif (m.has(2)) { /* Works even when value is 0! */ }`,
    explanation:
      'Checking `if (seen[comp])` fails when the stored index is `0` (falsy in JS)! Always use `new Map()` with `.has()` or `comp in seen`.',
    detectRegex: 'if\\s*\\(\\s*(seen|map|memo|dict)\\[[^\\]]+\\]\\s*\\)',
  },
  {
    id: 'py-dict-zero-falsy',
    language: 'python',
    category: 'Hash Maps',
    title: 'Checking `if seen.get(k):` Fails When Value Is `0`',
    worldId: 'arrays-hashing',
    trapCode: `if seen.get(comp):  # False when index is 0!`,
    safeCode: `if comp in seen:    # Always True even if seen[comp] == 0`,
    explanation:
      'Index `0` is falsy in Python too! Always check membership with `if comp in seen:` instead of `if seen.get(comp):`.',
    detectRegex: 'if\\s+[a-zA-Z_]\\w*\\.get\\([^)]+\\)\\s*:',
  },
  {
    id: 'py-pop-zero',
    language: 'python',
    category: 'Queues & BFS',
    title: '`list.pop(0)` Is O(N), Turning O(N) BFS Into O(N²)!',
    worldId: 'graphs',
    trapCode: `q = [start]\nwhile q:\n    node = q.pop(0)  # Shifts entire list every time!`,
    safeCode: `from collections import deque\nq = deque([start])\nwhile q:\n    node = q.popleft()  # True O(1)!`,
    explanation:
      'Removing index 0 from a Python list shifts all remaining elements left in O(N). Always use `collections.deque` and `.popleft()` for queues.',
    detectRegex: '\\.pop\\(\\s*0\\s*\\)',
  },
  {
    id: 'js-array-shift',
    language: 'javascript',
    category: 'Queues & BFS',
    title: '`Array.shift()` Is O(N) in JS — Use a Head Pointer',
    worldId: 'graphs',
    trapCode: `const q = [start];\nwhile (q.length) {\n  const cur = q.shift(); // O(N) per dequeue!\n}`,
    safeCode: `const q = [start];\nlet head = 0;\nwhile (head < q.length) {\n  const cur = q[head++]; // O(1)!\n}`,
    explanation:
      '`Array.shift()` re-indexes the entire array every iteration. Using an incrementing `head` pointer gives true O(1) BFS queue performance.',
    detectRegex: '\\.shift\\(\\s*\\)',
  },
  {
    id: 'py-2d-shallow',
    language: 'python',
    category: '2D Arrays & DP',
    title: '`[[0] * cols] * rows` Shares the Same Row Reference!',
    worldId: 'dp-1d-2d',
    trapCode: `dp = [[0] * 3] * 3\ndp[0][0] = 9  # Mutates ALL 3 rows -> [[9,0,0],[9,0,0],[9,0,0]]!`,
    safeCode: `dp = [[0] * 3 for _ in range(3)]\ndp[0][0] = 9  # Only row 0 changes`,
    explanation:
      'Multiplying a list of lists copies the *reference* to the inner list. Always construct 2D grids with a list comprehension.',
    detectRegex: '\\[\\s*\\[[^\\]]+\\]\\s*\\*\\s*[^\\]]+\\]\\s*\\*',
  },
  {
    id: 'js-2d-fill-ref',
    language: 'javascript',
    category: '2D Arrays & DP',
    title: '`Array(r).fill(Array(c).fill(0))` Shares One Row!',
    worldId: 'dp-1d-2d',
    trapCode: `const dp = Array(3).fill(Array(3).fill(0));\ndp[0][0] = 9; // Mutates every row!`,
    safeCode: `const dp = Array.from({ length: 3 }, () => Array(3).fill(0));`,
    explanation:
      '`Array.fill(obj)` fills every slot with the exact same object reference. Always use `Array.from({ length: r }, () => ...)` for 2D arrays.',
    detectRegex: '\\.fill\\(\\s*(new\\s+)?Array\\(',
  },
  {
    id: 'js-spread-stack',
    language: 'javascript',
    category: 'Scale & Runtime',
    title: '`Math.max(...largeArray)` Crashes the Call Stack on Large N!',
    worldId: 'binary-search',
    trapCode: `const hi = Math.max(...piles); // RangeError when piles.length > 65,000!`,
    safeCode: `let hi = 0;\nfor (const p of piles) if (p > hi) hi = p;`,
    explanation:
      'Spreading a large array into function arguments (`Math.max(...arr)`) exceeds JS engine argument stack limits on Shield 3 scale tests. Use a simple loop instead.',
    detectRegex: 'Math\\.(max|min)\\(\\s*\\.\\.\\.',
  },
  {
    id: 'py-backtrack-copy',
    language: 'python',
    category: 'Backtracking',
    title: 'Appending `path` Directly Saves a Mutable Reference!',
    worldId: 'backtracking',
    trapCode: `res.append(path)     # Later path.pop() empties res too!`,
    safeCode: `res.append(path[:])  # Or list(path) — snapshots a copy`,
    explanation:
      'In backtracking you mutate `path` in-place via `.append()` and `.pop()`. Always snapshot a shallow copy (`path[:]` or `[...path]`) when saving a valid result.',
    detectRegex: 'res\\.append\\(\\s*path\\s*\\)',
  },
  {
    id: 'js-backtrack-copy',
    language: 'javascript',
    category: 'Backtracking',
    title: 'Pushing `path` Directly Saves a Mutable Reference!',
    worldId: 'backtracking',
    trapCode: `res.push(path);       // Later path.pop() wipes out res!`,
    safeCode: `res.push([...path]);  // Snapshots a fresh copy`,
    explanation:
      'Because arrays are passed by reference, pushing `path` directly means subsequent `path.pop()` calls empty the saved results. Always push `[...path]`.',
    detectRegex: 'res\\.push\\(\\s*path\\s*\\)',
  },
  {
    id: 'py-heap-max',
    language: 'python',
    category: 'Heaps',
    title: 'Python `heapq` Is Always a Min-Heap (Negate for Max-Heap)',
    worldId: 'heaps',
    trapCode: `# Looking for heapq.maxheap() -> doesn't exist!`,
    safeCode: `heapq.heappush(h, -val)\nlargest = -heapq.heappop(h)`,
    explanation:
      'Python’s standard `heapq` only implements a Min-Heap. For Top-K largest, keep a Min-Heap of size K; for a true Max-Heap, negate numbers on push/pop.',
  },
  {
    id: 'js-map-bracket',
    language: 'javascript',
    category: 'Hash Maps',
    title: 'Using `map[k]` on a JS `Map` Writes an Object Property, Not a Map Entry!',
    worldId: 'prefix-intervals',
    trapCode: `const freq = new Map();\nfreq[prefix] = 1; // freq.get(prefix) is STILL undefined!`,
    safeCode: `const freq = new Map();\nfreq.set(prefix, (freq.get(prefix) || 0) + 1);`,
    explanation:
      'A JavaScript `Map` requires `.get()`, `.set()`, and `.has()`. Bracket syntax `freq[k]` silently attaches properties to the wrapper object instead of the Map.',
    detectRegex: 'new\\s+Map\\([\\s\\S]{0,120}\\b(freq|map|seen|counts)\\[',
  },
  {
    id: 'py-mutable-default',
    language: 'python',
    category: 'Functions',
    title: 'Never Use Mutable Default Arguments Like `def dfs(path=[])`',
    worldId: 'backtracking',
    trapCode: `def dfs(i, path=[]):  # Shared across every call!`,
    safeCode: `def dfs(i, path=None):\n    if path is None: path = []`,
    explanation:
      'Python evaluates default arguments once at function definition time, so a default list leaks stale items across calls.',
    detectRegex: 'def\\s+\\w+\\([^)]*=\\s*(\\[\\s*\\]|\\{\\s*\\})',
  },
  {
    id: 'both-sliding-shrink',
    language: 'both',
    category: 'Sliding Window',
    title: 'Use `while` (Not `if`) When Shrinking an Invalid Sliding Window',
    worldId: 'sliding-window',
    trapCode: `if window_invalid:\n    left += 1  # Window may STILL be invalid!`,
    safeCode: `while window_invalid:\n    # remove arr[left]\n    left += 1`,
    explanation:
      'A single right expansion can require multiple left-pointer shrinks to restore the window invariant. Always loop with `while` unless window size is strictly fixed.',
  },
  {
    id: 'both-bs-overflow',
    language: 'both',
    category: 'Binary Search',
    title: 'Infinite Loop Trap When `lo = mid` Instead of `lo = mid + 1`',
    worldId: 'binary-search',
    trapCode: `while lo < hi:\n    mid = (lo + hi) // 2\n    if ok(mid): lo = mid  # Hangs forever when hi == lo + 1!`,
    safeCode: `while lo < hi:\n    mid = (lo + hi) // 2\n    if ok(mid): hi = mid\n    else: lo = mid + 1`,
    explanation:
      'When `lo + 1 == hi`, floor midpoint equals `lo`. Setting `lo = mid` never shrinks the interval! Either pair `hi = mid / lo = mid + 1` or use upper-mid `(lo + hi + 1) // 2`.',
  },
];
