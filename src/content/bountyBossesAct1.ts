import { BossEncounter, WorldId } from '../types/game';

export const BOUNTY_BOSSES_ACT1: Partial<Record<WorldId, BossEncounter[]>> = {
  'arrays-hashing': [
    {
      id: 'bounty-group-anagrams',
      bossName: 'Anagram Chimera',
      bossTitle: 'Bounty I • Canonical Signature Master',
      lore: 'Thousands of scrambled glyphs demand O(N·K) canonical bucketing.',
      problemTitle: 'Group Anagrams',
      difficulty: 'Medium',
      statement:
        'Given an array of lowercase strings `strs`, group all anagrams together and return the grouped arrays in any order.',
      constraints: ['0 <= strs.length <= 10,000', '0 <= strs[i].length <= 30'],
      examples: [
        { input: 'strs = ["eat","tea","tan","ate","nat","bat"]', output: '[["eat","tea","ate"],["tan","nat"],["bat"]]' },
      ],
      functionName: 'groupAnagrams',
      starterCode: {
        python: `def groupAnagrams(strs):\n    # Map canonical signature (sorted string or 26-count tuple) -> group\n    pass\n`,
        javascript: `function groupAnagrams(strs) {\n  // Map canonical signature -> group array\n}\n`,
      },
      referenceSolution: {
        python: `from collections import defaultdict\n\ndef groupAnagrams(strs):\n    groups = defaultdict(list)\n    for s in strs:\n        key = ''.join(sorted(s))\n        groups[key].append(s)\n    return list(groups.values())\n`,
        javascript: `function groupAnagrams(strs) {\n  const groups = new Map();\n  for (const s of strs) {\n    const key = s.split('').sort().join('');\n    if (!groups.has(key)) groups.set(key, []);\n    groups.get(key).push(s);\n  }\n  return Array.from(groups.values());\n}\n`,
      },
      expectedComplexity: { time: 'O(N · K log K)', space: 'O(N · K)' },
      shield1: [
        {
          id: 'bg1-1',
          name: 'Classic groups',
          args: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']],
          expected: [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']],
          comparator: 'unorderedNestedArrays',
        },
      ],
      shield2: [
        { id: 'bg1-e1', name: 'Empty strings', args: [['', '']], expected: [['', '']], comparator: 'unorderedNestedArrays' },
        { id: 'bg1-e2', name: 'Empty array', args: [[]], expected: [], comparator: 'unorderedNestedArrays' },
      ],
      shield3: [
        { id: 'bg1-s1', name: '6,000-Word Anagram Stress', description: 'Hash-bucket O(N·K log K)', generator: 'bounty-group-anagrams', n: 6000, timeLimitMs: 180 },
      ],
      oracleHints: {
        tier1Signal: 'Two strings are anagrams iff their sorted characters (or 26-letter frequency counts) match identically.',
        tier2Invariant: 'Use a Map/defaultdict keyed by `"".join(sorted(s))` (or 26-count signature) -> list of original words.',
        tier3Skeleton: {
          python: `from collections import defaultdict\ndef groupAnagrams(strs):\n    g = defaultdict(list)\n    for s in strs: g[''.join(sorted(s))].append(s)\n    return list(g.values())`,
          javascript: `function groupAnagrams(strs) {\n  const g = new Map();\n  for (const s of strs) {\n    const k = s.split('').sort().join('');\n    if (!g.has(k)) g.set(k, []);\n    g.get(k).push(s);\n  }\n  return [...g.values()];\n}`,
        },
        tier4Walkthrough: 'Canonical signature bucketing solves equivalence partitioning in linear groups without pairwise comparisons.',
      },
      relevantSyntaxIds: ['syn-hashmap', 'syn-sort'],
      worldNuanceIds: ['js-obj-key-coercion'],
    },
    {
      id: 'bounty-longest-consecutive',
      bossName: 'Runic Chainbreaker',
      bossTitle: 'Bounty II • O(N) Sequence Start Detector',
      lore: 'Sorting is too slow for the Lattice—find the longest consecutive run in strict O(N).',
      problemTitle: 'Longest Consecutive Sequence',
      difficulty: 'Medium',
      statement:
        'Given an unsorted array of integers `nums`, return the length of the longest consecutive elements sequence in O(N) time.',
      constraints: ['0 <= nums.length <= 30,000', '-10^9 <= nums[i] <= 10^9'],
      examples: [{ input: 'nums = [100, 4, 200, 1, 3, 2]', output: '4', explanation: '1, 2, 3, 4 has length 4.' }],
      functionName: 'longestConsecutive',
      starterCode: {
        python: `def longestConsecutive(nums):\n    # Put nums in a set; only walk forward when (x - 1) is NOT in the set!\n    pass\n`,
        javascript: `function longestConsecutive(nums) {\n  // Put nums in a Set; only walk forward when !set.has(x - 1)!\n}\n`,
      },
      referenceSolution: {
        python: `def longestConsecutive(nums):\n    s = set(nums)\n    best = 0\n    for x in s:\n        if x - 1 not in s:\n            cur = x\n            while cur in s:\n                cur += 1\n            if cur - x > best:\n                best = cur - x\n    return best\n`,
        javascript: `function longestConsecutive(nums) {\n  const s = new Set(nums);\n  let best = 0;\n  for (const x of s) {\n    if (!s.has(x - 1)) {\n      let cur = x;\n      while (s.has(cur)) cur++;\n      if (cur - x > best) best = cur - x;\n    }\n  }\n  return best;\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(N)' },
      shield1: [
        { id: 'bg2-1', name: 'Standard sequence', args: [[100, 4, 200, 1, 3, 2]], expected: 4 },
        { id: 'bg2-2', name: 'Duplicates & negatives', args: [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]], expected: 9 },
      ],
      shield2: [
        { id: 'bg2-e1', name: 'Empty array', args: [[]], expected: 0 },
        { id: 'bg2-e2', name: 'Negative sequence', args: [[-3, -2, -1, 10]], expected: 3 },
      ],
      shield3: [
        { id: 'bg2-s1', name: '25,000-Element Unsorted Run', description: 'Strict O(N) Hash Set', generator: 'bounty-longest-consecutive', n: 25000, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'Iterate over the deduplicated Hash Set `s`, NEVER the raw array (duplicates would repeat work!).',
        tier2Invariant: 'Only start counting upward from `x` if `x - 1` is NOT in `s`. Then every element is visited at most twice -> O(N)!',
        tier3Skeleton: {
          python: `def longestConsecutive(nums):\n    s = set(nums); best = 0\n    for x in s:\n        if x - 1 not in s:\n            y = x\n            while y in s: y += 1\n            best = max(best, y - x)\n    return best`,
          javascript: `function longestConsecutive(nums) {\n  const s = new Set(nums); let best = 0;\n  for (const x of s) if (!s.has(x - 1)) {\n    let y = x; while (s.has(y)) y++;\n    best = Math.max(best, y - x);\n  }\n  return best;\n}`,
        },
        tier4Walkthrough: 'Iterating over `s` (not `nums`) prevents O(N²) worst-case when all numbers are identical duplicates.',
      },
      relevantSyntaxIds: ['syn-set', 'syn-loops'],
      worldNuanceIds: ['py-dict-zero-falsy'],
    },
  ],

  'two-pointers': [
    {
      id: 'bounty-three-sum',
      bossName: 'Triad Arbiter',
      bossTitle: 'Bounty I • Duplicate-Free Triplet Hunter',
      lore: 'Fix one anchor, converge two pointers, and skip twin ghosts.',
      problemTitle: '3Sum',
      difficulty: 'Medium',
      statement:
        'Given an integer array `nums`, return all unique triplets `[a, b, c]` (distinct indices) such that `a + b + c == 0`. No duplicate triplets allowed.',
      constraints: ['0 <= nums.length <= 1,500'],
      examples: [{ input: 'nums = [-1, 0, 1, 2, -1, -4]', output: '[[-1, -1, 2], [-1, 0, 1]]' }],
      functionName: 'threeSum',
      starterCode: {
        python: `def threeSum(nums):\n    # Sort numerically, fix i, run converging L/R while skipping duplicates\n    pass\n`,
        javascript: `function threeSum(nums) {\n  // Sort numerically (a - b), fix i, run converging L/R while skipping duplicates\n}\n`,
      },
      referenceSolution: {
        python: `def threeSum(nums):\n    nums.sort()\n    n = len(nums)\n    res = []\n    for i in range(n - 2):\n        if i > 0 and nums[i] == nums[i - 1]:\n            continue\n        if nums[i] > 0:\n            break\n        l, r = i + 1, n - 1\n        while l < r:\n            s = nums[i] + nums[l] + nums[r]\n            if s == 0:\n                res.append([nums[i], nums[l], nums[r]])\n                l += 1\n                r -= 1\n                while l < r and nums[l] == nums[l - 1]: l += 1\n                while l < r and nums[r] == nums[r + 1]: r -= 1\n            elif s < 0:\n                l += 1\n            else:\n                r -= 1\n    return res\n`,
        javascript: `function threeSum(nums) {\n  const a = [...nums].sort((x, y) => x - y);\n  const res = [];\n  for (let i = 0; i < a.length - 2; i++) {\n    if (i > 0 && a[i] === a[i - 1]) continue;\n    if (a[i] > 0) break;\n    let l = i + 1, r = a.length - 1;\n    while (l < r) {\n      const s = a[i] + a[l] + a[r];\n      if (s === 0) {\n        res.push([a[i], a[l], a[r]]);\n        l++; r--;\n        while (l < r && a[l] === a[l - 1]) l++;\n        while (l < r && a[r] === a[r + 1]) r--;\n      } else if (s < 0) l++;\n      else r--;\n    }\n  }\n  return res;\n}\n`,
      },
      expectedComplexity: { time: 'O(N²)', space: 'O(1)' },
      shield1: [
        { id: 'bt1-1', name: 'Classic triplets', args: [[-1, 0, 1, 2, -1, -4]], expected: [[-1, -1, 2], [-1, 0, 1]], comparator: 'unorderedNestedArrays' },
      ],
      shield2: [
        { id: 'bt1-e1', name: 'All zeros', args: [[0, 0, 0, 0]], expected: [[0, 0, 0]], comparator: 'unorderedNestedArrays' },
        { id: 'bt1-e2', name: 'Too few elements', args: [[0, 1]], expected: [], comparator: 'unorderedNestedArrays' },
      ],
      shield3: [
        { id: 'bt1-s1', name: '500-Element Triplet Stress', description: 'O(N²) sorted two-pointer sweep', generator: 'bounty-three-sum', n: 500, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'Sort first! Remember in JS you MUST pass `(a, b) => a - b` (especially with negative numbers!).',
        tier2Invariant: 'Skip duplicate anchors (`i > 0 && a[i] == a[i-1]`) AND skip duplicate `l` / `r` values right after recording a hit.',
        tier3Skeleton: {
          python: `def threeSum(nums):\n    nums.sort(); res = []\n    for i in range(len(nums) - 2):\n        if i > 0 and nums[i] == nums[i - 1]: continue\n        l, r = i + 1, len(nums) - 1\n        # converging loop skipping duplicates`,
          javascript: `function threeSum(nums) {\n  const a = [...nums].sort((x, y) => x - y);\n  const res = [];\n  for (let i = 0; i < a.length - 2; i++) {\n    if (i > 0 && a[i] === a[i - 1]) continue;\n    let l = i + 1, r = a.length - 1;\n    // converging loop\n  }\n  return res;\n}`,
        },
        tier4Walkthrough: 'Early break when `a[i] > 0` because three positive sorted numbers can never sum to 0.',
      },
      relevantSyntaxIds: ['syn-sort', 'syn-pointers'],
      worldNuanceIds: ['js-sort-lex'],
    },
    {
      id: 'bounty-trap-water',
      bossName: 'Deluge Monolith',
      bossTitle: 'Bounty II (Hard) • O(1)-Space Hydrostatic Master',
      lore: 'Rain floods the obsidian canyon—compute every trapped drop in one converging pass.',
      problemTitle: 'Trapping Rain Water',
      difficulty: 'Hard',
      statement:
        'Given `n` non-negative integers `height` representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.',
      constraints: ['0 <= height.length <= 30,000', '0 <= height[i] <= 10^5'],
      examples: [{ input: 'height = [0,1,0,2,1,0,1,3,2,1,2,1]', output: '6' }],
      functionName: 'trap',
      starterCode: {
        python: `def trap(height):\n    # Converge L and R tracking leftMax and rightMax in O(1) space\n    pass\n`,
        javascript: `function trap(height) {\n  // Converge L and R tracking leftMax and rightMax in O(1) space\n}\n`,
      },
      referenceSolution: {
        python: `def trap(height):\n    l, r = 0, len(height) - 1\n    lmax = rmax = water = 0\n    while l < r:\n        if height[l] < height[r]:\n            if height[l] >= lmax: lmax = height[l]\n            else: water += lmax - height[l]\n            l += 1\n        else:\n            if height[r] >= rmax: rmax = height[r]\n            else: water += rmax - height[r]\n            r -= 1\n    return water\n`,
        javascript: `function trap(height) {\n  let l = 0, r = height.length - 1, lmax = 0, rmax = 0, water = 0;\n  while (l < r) {\n    if (height[l] < height[r]) {\n      if (height[l] >= lmax) lmax = height[l];\n      else water += lmax - height[l];\n      l++;\n    } else {\n      if (height[r] >= rmax) rmax = height[r];\n      else water += rmax - height[r];\n      r--;\n    }\n  }\n  return water;\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(1)' },
      shield1: [
        { id: 'bt2-1', name: 'Classic elevation map', args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
        { id: 'bt2-2', name: 'Deep basin', args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
      ],
      shield2: [
        { id: 'bt2-e1', name: 'Empty / flat', args: [[]], expected: 0 },
        { id: 'bt2-e2', name: 'Monotonic slope (no basin)', args: [[1, 2, 3, 4, 5]], expected: 0 },
      ],
      shield3: [
        { id: 'bt2-s1', name: '25,000-Bar Monsoon Stress', description: 'O(N) Time / O(1) Space', generator: 'bounty-trap-water', n: 25000, timeLimitMs: 100 },
      ],
      oracleHints: {
        tier1Signal: 'Water at index `i` is `min(maxLeft, maxRight) - height[i]`.',
        tier2Invariant: 'If `height[l] < height[r]`, then `lmax` is guaranteed <= the true right wall, so water at `l` depends ONLY on `lmax`!',
        tier3Skeleton: {
          python: `def trap(height):\n    l, r = 0, len(height) - 1\n    lmax = rmax = water = 0\n    while l < r:\n        if height[l] < height[r]:\n            lmax = max(lmax, height[l]); water += lmax - height[l]; l += 1\n        else:\n            rmax = max(rmax, height[r]); water += rmax - height[r]; r -= 1\n    return water`,
          javascript: `function trap(height) {\n  let l = 0, r = height.length - 1, lmax = 0, rmax = 0, water = 0;\n  while (l < r) {\n    if (height[l] < height[r]) { lmax = Math.max(lmax, height[l]); water += lmax - height[l]; l++; }\n    else { rmax = Math.max(rmax, height[r]); water += rmax - height[r]; r--; }\n  }\n  return water;\n}`,
        },
        tier4Walkthrough: 'Moving whichever side has the smaller bar guarantees a taller wall exists on the opposite side, letting us settle trapped water in O(1) space.',
      },
      relevantSyntaxIds: ['syn-pointers', 'syn-math'],
      worldNuanceIds: [],
    },
  ],

  'sliding-window': [
    {
      id: 'bounty-min-subarray-len',
      bossName: 'Aperture Tightener',
      bossTitle: 'Bounty I • Minimal Valid Window',
      lore: 'Expand to meet the threshold, then shrink relentlessly to the tightest span.',
      problemTitle: 'Minimum Size Subarray Sum',
      difficulty: 'Medium',
      statement:
        'Given an integer `target` and an array of positive integers `nums`, return the minimal length of a contiguous subarray whose sum is `>= target`. If no such subarray exists, return `0`.',
      constraints: ['1 <= target <= 10^9', '1 <= nums.length <= 30,000', 'nums[i] > 0'],
      examples: [{ input: 'target = 7, nums = [2,3,1,2,4,3]', output: '2', explanation: '[4, 3] has sum 7 and minimal length 2.' }],
      functionName: 'minSubArrayLen',
      starterCode: {
        python: `def minSubArrayLen(target, nums):\n    # Expand R; while window_sum >= target, record min len and shrink L\n    pass\n`,
        javascript: `function minSubArrayLen(target, nums) {\n  // Expand R; while windowSum >= target, record min len and shrink L\n}\n`,
      },
      referenceSolution: {
        python: `def minSubArrayLen(target, nums):\n    left = cur = 0\n    best = float('inf')\n    for right, x in enumerate(nums):\n        cur += x\n        while cur >= target:\n            if right - left + 1 < best:\n                best = right - left + 1\n            cur -= nums[left]\n            left += 1\n    return 0 if best == float('inf') else best\n`,
        javascript: `function minSubArrayLen(target, nums) {\n  let left = 0, cur = 0, best = Infinity;\n  for (let right = 0; right < nums.length; right++) {\n    cur += nums[right];\n    while (cur >= target) {\n      best = Math.min(best, right - left + 1);\n      cur -= nums[left++];\n    }\n  }\n  return best === Infinity ? 0 : best;\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(1)' },
      shield1: [
        { id: 'bsw1-1', name: 'Classic target 7', args: [7, [2, 3, 1, 2, 4, 3]], expected: 2 },
        { id: 'bsw1-2', name: 'Single match', args: [4, [1, 4, 4]], expected: 1 },
      ],
      shield2: [
        { id: 'bsw1-e1', name: 'Impossible sum', args: [100, [1, 2, 3, 4]], expected: 0 },
        { id: 'bsw1-e2', name: 'Whole array needed', args: [10, [1, 2, 3, 4]], expected: 4 },
      ],
      shield3: [
        { id: 'bsw1-s1', name: '25,000-Element Positive Window', description: 'O(N) amortized shrink', generator: 'bounty-min-subarray-len', n: 25000, timeLimitMs: 100 },
      ],
      oracleHints: {
        tier1Signal: 'All elements are POSITIVE -> expanding R strictly increases sum, shrinking L strictly decreases sum!',
        tier2Invariant: 'Use `while cur >= target:` (NOT `if`) to shrink L as far as possible while recording `right - left + 1`.',
        tier3Skeleton: {
          python: `def minSubArrayLen(target, nums):\n    l = cur = 0; best = float('inf')\n    for r, x in enumerate(nums):\n        cur += x\n        while cur >= target:\n            best = min(best, r - l + 1); cur -= nums[l]; l += 1\n    return 0 if best == float('inf') else best`,
          javascript: `function minSubArrayLen(target, nums) {\n  let l = 0, cur = 0, best = Infinity;\n  for (let r = 0; r < nums.length; r++) {\n    cur += nums[r];\n    while (cur >= target) { best = Math.min(best, r - l + 1); cur -= nums[l++]; }\n  }\n  return best === Infinity ? 0 : best;\n}`,
        },
        tier4Walkthrough: 'Each element enters and leaves the window at most once -> strict O(N) time, O(1) space.',
      },
      relevantSyntaxIds: ['syn-pointers', 'syn-math'],
      worldNuanceIds: ['both-sliding-shrink'],
    },
    {
      id: 'bounty-min-window-substr',
      bossName: 'Sovereign of Need & Have',
      bossTitle: 'Bounty II (Hard) • Minimum Window Substring',
      lore: 'One of the most feared interview bosses—tame it with Need/Have counters in O(N + M).',
      problemTitle: 'Minimum Window Substring',
      difficulty: 'Hard',
      statement:
        'Given strings `s` and `t`, return the shortest substring of `s` that contains every character in `t` (including duplicate counts). Return `""` if no such substring exists.',
      constraints: ['0 <= s.length, t.length <= 30,000'],
      examples: [{ input: 's = "ADOBECODEBANC", t = "ABC"', output: '"BANC"' }],
      functionName: 'minWindow',
      starterCode: {
        python: `def minWindow(s, t):\n    # Track need frequency map + formed/required counters\n    pass\n`,
        javascript: `function minWindow(s, t) {\n  // Track need frequency Map + formed/required counters\n}\n`,
      },
      referenceSolution: {
        python: `from collections import Counter\n\ndef minWindow(s, t):\n    if not s or not t or len(t) > len(s):\n        return ""\n    need = Counter(t)\n    required = len(need)\n    have = {}\n    formed = 0\n    left = 0\n    best = (float('inf'), 0, 0)\n    for right, ch in enumerate(s):\n        if ch in need:\n            have[ch] = have.get(ch, 0) + 1\n            if have[ch] == need[ch]:\n                formed += 1\n        while formed == required:\n            if right - left + 1 < best[0]:\n                best = (right - left + 1, left, right + 1)\n            lc = s[left]\n            if lc in need:\n                if have[lc] == need[lc]:\n                    formed -= 1\n                have[lc] -= 1\n            left += 1\n    return "" if best[0] == float('inf') else s[best[1]:best[2]]\n`,
        javascript: `function minWindow(s, t) {\n  if (!s || !t || t.length > s.length) return '';\n  const need = new Map();\n  for (const ch of t) need.set(ch, (need.get(ch) || 0) + 1);\n  const required = need.size;\n  const have = new Map();\n  let formed = 0, left = 0, bestLen = Infinity, bestL = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (need.has(ch)) {\n      const nv = (have.get(ch) || 0) + 1;\n      have.set(ch, nv);\n      if (nv === need.get(ch)) formed++;\n    }\n    while (formed === required) {\n      if (right - left + 1 < bestLen) { bestLen = right - left + 1; bestL = left; }\n      const lc = s[left];\n      if (need.has(lc)) {\n        if (have.get(lc) === need.get(lc)) formed--;\n        have.set(lc, have.get(lc) - 1);\n      }\n      left++;\n    }\n  }\n  return bestLen === Infinity ? '' : s.slice(bestL, bestL + bestLen);\n}\n`,
      },
      expectedComplexity: { time: 'O(N + M)', space: 'O(Σ)' },
      shield1: [
        { id: 'bsw2-1', name: 'Classic BANC window', args: ['ADOBECODEBANC', 'ABC'], expected: 'BANC' },
        { id: 'bsw2-2', name: 'Duplicate requirement', args: ['AAABBC', 'AABC'], expected: 'AABBC' },
      ],
      shield2: [
        { id: 'bsw2-e1', name: 'Impossible (missing duplicate)', args: ['a', 'aa'], expected: '' },
        { id: 'bsw2-e2', name: 'Exact match', args: ['a', 'a'], expected: 'a' },
      ],
      shield3: [
        { id: 'bsw2-s1', name: '20,000-Char Minimum Window Stress', description: 'O(N + M) formed counter', generator: 'bounty-min-window-substr', n: 20000, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'Instead of comparing two frequency maps in O(Σ) every step, track a single integer `formed` counting how many DISTINCT needed chars hit their target count!',
        tier2Invariant: 'Increment `formed` ONLY when `have[ch] == need[ch]`; decrement `formed` right before `have[lc]` drops below `need[lc]`.',
        tier3Skeleton: {
          python: `from collections import Counter\ndef minWindow(s, t):\n    need = Counter(t); req = len(need); have = {}; formed = 0; l = 0\n    # expand r, update have/formed; while formed == req, record best and shrink l`,
          javascript: `function minWindow(s, t) {\n  const need = new Map(); for (const c of t) need.set(c, (need.get(c)||0)+1);\n  // track have Map, formed === need.size, shrink left while valid\n}`,
        },
        tier4Walkthrough: 'Tracking `formed == required` keeps validity checking O(1) per character, turning a Hard problem into clean O(N + M) sliding window.',
      },
      relevantSyntaxIds: ['syn-hashmap', 'syn-pointers'],
      worldNuanceIds: ['both-sliding-shrink', 'js-map-bracket'],
    },
  ],

  'prefix-intervals': [
    {
      id: 'bounty-product-except-self',
      bossName: 'Mirror Multiplier',
      bossTitle: 'Bounty I • Division-Free Prefix × Suffix',
      lore: 'Division is forbidden in the Vault—multiply everything left and everything right.',
      problemTitle: 'Product of Array Except Self',
      difficulty: 'Medium',
      statement:
        'Given an integer array `nums`, return an array `answer` where `answer[i]` equals the product of all elements of `nums` except `nums[i]`, in O(N) time without using division.',
      constraints: ['2 <= nums.length <= 30,000', '-30 <= nums[i] <= 30'],
      examples: [{ input: 'nums = [1, 2, 3, 4]', output: '[24, 12, 8, 6]' }],
      functionName: 'productExceptSelf',
      starterCode: {
        python: `def productExceptSelf(nums):\n    # Pass 1: store prefix products; Pass 2: multiply by running suffix\n    pass\n`,
        javascript: `function productExceptSelf(nums) {\n  // Pass 1: store prefix products; Pass 2: multiply by running suffix\n}\n`,
      },
      referenceSolution: {
        python: `def productExceptSelf(nums):\n    n = len(nums)\n    ans = [1] * n\n    pref = 1\n    for i in range(n):\n        ans[i] = pref\n        pref *= nums[i]\n    suff = 1\n    for i in range(n - 1, -1, -1):\n        ans[i] *= suff\n        suff *= nums[i]\n    return ans\n`,
        javascript: `function productExceptSelf(nums) {\n  const n = nums.length;\n  const ans = new Array(n).fill(1);\n  let pref = 1;\n  for (let i = 0; i < n; i++) { ans[i] = pref; pref *= nums[i]; }\n  let suff = 1;\n  for (let i = n - 1; i >= 0; i--) { ans[i] *= suff; suff *= nums[i]; }\n  return ans;\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(1) extra' },
      shield1: [
        { id: 'bp1-1', name: 'Classic [1,2,3,4]', args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      ],
      shield2: [
        { id: 'bp1-e1', name: 'Contains zero', args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
        { id: 'bp1-e2', name: 'Two zeros', args: [[0, 2, 0, 4]], expected: [0, 0, 0, 0] },
      ],
      shield3: [
        { id: 'bp1-s1', name: '25,000-Element Prefix×Suffix Stress', description: 'Two linear passes', generator: 'bounty-product-except-self', n: 25000, timeLimitMs: 100 },
      ],
      oracleHints: {
        tier1Signal: 'The product of all elements except `nums[i]` equals `(product of 0..i-1) * (product of i+1..n-1)`.',
        tier2Invariant: 'Write left prefix products into `ans[i]` going left-to-right, then multiply by a running `suffix` variable going right-to-left!',
        tier3Skeleton: {
          python: `def productExceptSelf(nums):\n    ans = [1] * len(nums); p = 1\n    for i in range(len(nums)): ans[i] = p; p *= nums[i]\n    s = 1\n    for i in range(len(nums) - 1, -1, -1): ans[i] *= s; s *= nums[i]\n    return ans`,
          javascript: `function productExceptSelf(nums) {\n  const ans = new Array(nums.length).fill(1); let p = 1;\n  for (let i = 0; i < nums.length; i++) { ans[i] = p; p *= nums[i]; }\n  let s = 1;\n  for (let i = nums.length - 1; i >= 0; i--) { ans[i] *= s; s *= nums[i]; }\n  return ans;\n}`,
        },
        tier4Walkthrough: 'Handles zeros naturally without division-by-zero edge cases and uses O(1) extra space beyond the output array.',
      },
      relevantSyntaxIds: ['syn-loops'],
      worldNuanceIds: [],
    },
    {
      id: 'bounty-merge-intervals',
      bossName: 'Epoch Fusionist',
      bossTitle: 'Bounty II • Sorted Interval Sweep',
      lore: 'Overlapping time-shards fracture the ledger—sort by start and fuse colliding epochs.',
      problemTitle: 'Merge Intervals',
      difficulty: 'Medium',
      statement:
        'Given an array of intervals `[start, end]`, merge all overlapping intervals and return an array of the non-overlapping intervals covering the same ranges.',
      constraints: ['0 <= intervals.length <= 15,000'],
      examples: [{ input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' }],
      functionName: 'mergeIntervals',
      starterCode: {
        python: `def mergeIntervals(intervals):\n    # Sort by start time, then merge into output if cur[0] <= out[-1][1]\n    pass\n`,
        javascript: `function mergeIntervals(intervals) {\n  // Sort by start time (a[0] - b[0]), then merge overlapping ranges\n}\n`,
      },
      referenceSolution: {
        python: `def mergeIntervals(intervals):\n    if not intervals:\n        return []\n    intervals.sort(key=lambda x: x[0])\n    out = [intervals[0][:]]\n    for s, e in intervals[1:]:\n        if s <= out[-1][1]:\n            if e > out[-1][1]:\n                out[-1][1] = e\n        else:\n            out.append([s, e])\n    return out\n`,
        javascript: `function mergeIntervals(intervals) {\n  if (!intervals.length) return [];\n  const sorted = intervals.map((x) => [x[0], x[1]]).sort((a, b) => a[0] - b[0]);\n  const out = [sorted[0]];\n  for (let i = 1; i < sorted.length; i++) {\n    const [s, e] = sorted[i];\n    const last = out[out.length - 1];\n    if (s <= last[1]) last[1] = Math.max(last[1], e);\n    else out.push([s, e]);\n  }\n  return out;\n}\n`,
      },
      expectedComplexity: { time: 'O(N log N)', space: 'O(N)' },
      shield1: [
        { id: 'bp2-1', name: 'Standard merge', args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
        { id: 'bp2-2', name: 'Unsorted & contained interval', args: [[[1, 10], [2, 5], [0, 1]]], expected: [[0, 10]] },
      ],
      shield2: [
        { id: 'bp2-e1', name: 'Empty input', args: [[]], expected: [] },
        { id: 'bp2-e2', name: 'Touching boundaries [1,4],[4,5]', args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
      ],
      shield3: [
        { id: 'bp2-s1', name: '12,000-Interval Sweep Stress', description: 'O(N log N) sort + linear fuse', generator: 'bounty-merge-intervals', n: 12000, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'Sort intervals by their start time `x[0]` first so all overlapping intervals become adjacent!',
        tier2Invariant: 'When `s <= out[-1][1]`, remember `out[-1][1] = max(out[-1][1], e)`—do NOT blindly overwrite `out[-1][1] = e` (breaks `[1,10]` + `[2,5]`)!',
        tier3Skeleton: {
          python: `def mergeIntervals(intervals):\n    if not intervals: return []\n    intervals.sort(key=lambda x: x[0])\n    out = [intervals[0][:]]\n    for s, e in intervals[1:]:\n        if s <= out[-1][1]: out[-1][1] = max(out[-1][1], e)\n        else: out.append([s, e])\n    return out`,
          javascript: `function mergeIntervals(intervals) {\n  if (!intervals.length) return [];\n  const a = [...intervals].sort((x, y) => x[0] - y[0]);\n  const out = [[a[0][0], a[0][1]]];\n  for (let i = 1; i < a.length; i++) {\n    if (a[i][0] <= out[out.length-1][1]) out[out.length-1][1] = Math.max(out[out.length-1][1], a[i][1]);\n    else out.push([a[i][0], a[i][1]]);\n  }\n  return out;\n}`,
        },
        tier4Walkthrough: 'Always take `max(lastEnd, e)` when merging so a shorter nested interval doesn’t shrink the merged upper bound.',
      },
      relevantSyntaxIds: ['syn-sort', 'syn-stack'],
      worldNuanceIds: ['js-sort-lex'],
    },
  ],

  'stacks-monotonic': [
    {
      id: 'bounty-valid-parens',
      bossName: 'Bracket Sentinel',
      bossTitle: 'Bounty I • Strict LIFO Nesting Guard',
      lore: 'Every opened sigil must close in reverse order—no dangling brackets left behind.',
      problemTitle: 'Valid Parentheses',
      difficulty: 'Easy',
      statement:
        'Given a string `s` containing only `(`, `)`, `{`, `}`, `[`, `]`, return `true` if every open bracket is closed by the same type in exact LIFO nesting order.',
      constraints: ['0 <= s.length <= 20,000'],
      examples: [{ input: 's = "([{}])"', output: 'true' }, { input: 's = "([)]"', output: 'false' }],
      functionName: 'isValid',
      starterCode: {
        python: `def isValid(s):\n    # Push openers; match closers against stack top; verify stack empty at end\n    pass\n`,
        javascript: `function isValid(s) {\n  // Push openers; match closers against stack top; verify stack empty at end\n}\n`,
      },
      referenceSolution: {
        python: `def isValid(s):\n    pairs = {')': '(', ']': '[', '}': '{'}\n    st = []\n    for ch in s:\n        if ch in pairs:\n            if not st or st.pop() != pairs[ch]:\n                return False\n        else:\n            st.append(ch)\n    return len(st) == 0\n`,
        javascript: `function isValid(s) {\n  const pairs = { ')': '(', ']': '[', '}': '{' };\n  const st = [];\n  for (const ch of s) {\n    if (pairs[ch]) {\n      if (!st.length || st.pop() !== pairs[ch]) return false;\n    } else st.push(ch);\n  }\n  return st.length === 0;\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(N)' },
      shield1: [
        { id: 'bst1-1', name: 'Nested valid', args: ['([{}])'], expected: true },
        { id: 'bst1-2', name: 'Interleaved invalid', args: ['([)]'], expected: false },
      ],
      shield2: [
        { id: 'bst1-e1', name: 'Empty string', args: [''], expected: true },
        { id: 'bst1-e2', name: 'Leading closer', args: [']'], expected: false },
        { id: 'bst1-e3', name: 'Unclosed openers', args: ['((('], expected: false },
      ],
      shield3: [
        { id: 'bst1-s1', name: '20,000-Bracket Deep Nesting', description: 'O(N) LIFO stack', generator: 'bounty-valid-parens', n: 20000, timeLimitMs: 100 },
      ],
      oracleHints: {
        tier1Signal: 'Map each closing bracket to its matching opener: `{")": "(", "]": "[", "}": "{"}`.',
        tier2Invariant: 'Don’t forget two edge cases: popping from an empty stack (`"]"`), and returning `len(stack) == 0` at the end (`"((("`)!',
        tier3Skeleton: {
          python: `def isValid(s):\n    pairs = {')':'(', ']':'[', '}':'{'}; st = []\n    for ch in s:\n        if ch in pairs:\n            if not st or st.pop() != pairs[ch]: return False\n        else: st.append(ch)\n    return not st`,
          javascript: `function isValid(s) {\n  const p = { ')':'(', ']':'[', '}':'{' }, st = [];\n  for (const c of s) {\n    if (p[c]) { if (!st.length || st.pop() !== p[c]) return false; }\n    else st.push(c);\n  }\n  return st.length === 0;\n}`,
        },
        tier4Walkthrough: 'Clean O(N) single pass using a lookup dictionary for closing brackets.',
      },
      relevantSyntaxIds: ['syn-stack', 'syn-hashmap'],
      worldNuanceIds: [],
    },
    {
      id: 'bounty-largest-rect',
      bossName: 'Histogram Titan',
      bossTitle: 'Bounty II (Hard) • Monotonic Increasing Sentinel',
      lore: 'Every bar expands left and right until a shorter bar halts it—compute the max rectangle in O(N).',
      problemTitle: 'Largest Rectangle in Histogram',
      difficulty: 'Hard',
      statement:
        'Given an array of non-negative integers `heights` representing histogram bar heights of width 1, return the area of the largest rectangle in the histogram.',
      constraints: ['0 <= heights.length <= 25,000', '0 <= heights[i] <= 10^4'],
      examples: [{ input: 'heights = [2, 1, 5, 6, 2, 3]', output: '10', explanation: 'Bars 5 and 6 form 5 × 2 = 10.' }],
      functionName: 'largestRectangleArea',
      starterCode: {
        python: `def largestRectangleArea(heights):\n    # Monotonic increasing stack of indices + trailing sentinel 0\n    pass\n`,
        javascript: `function largestRectangleArea(heights) {\n  // Monotonic increasing stack of indices + trailing sentinel 0\n}\n`,
      },
      referenceSolution: {
        python: `def largestRectangleArea(heights):\n    st = [-1]\n    best = 0\n    for i, h in enumerate(heights + [0]):\n        while len(st) > 1 and heights[st[-1]] > h:\n            height = heights[st.pop()]\n            width = i - st[-1] - 1\n            if height * width > best:\n                best = height * width\n        st.append(i)\n    return best\n`,
        javascript: `function largestRectangleArea(heights) {\n  const st = [-1];\n  let best = 0;\n  const n = heights.length;\n  for (let i = 0; i <= n; i++) {\n    const h = i === n ? 0 : heights[i];\n    while (st.length > 1 && heights[st[st.length - 1]] > h) {\n      const height = heights[st.pop()];\n      const width = i - st[st.length - 1] - 1;\n      if (height * width > best) best = height * width;\n    }\n    st.push(i);\n  }\n  return best;\n}\n`,
      },
      expectedComplexity: { time: 'O(N)', space: 'O(N)' },
      shield1: [
        { id: 'bst2-1', name: 'Classic histogram', args: [[2, 1, 5, 6, 2, 3]], expected: 10 },
        { id: 'bst2-2', name: 'Two bars', args: [[2, 4]], expected: 4 },
      ],
      shield2: [
        { id: 'bst2-e1', name: 'Empty', args: [[]], expected: 0 },
        { id: 'bst2-e2', name: 'All equal bars', args: [[5, 5, 5, 5]], expected: 20 },
      ],
      shield3: [
        { id: 'bst2-s1', name: '20,000-Bar Histogram Stress', description: 'O(N) monotonic increasing stack', generator: 'bounty-largest-rect', n: 20000, timeLimitMs: 120 },
      ],
      oracleHints: {
        tier1Signal: 'Seed the stack with sentinel `-1` and append a virtual bar of height `0` at index `n` to flush all remaining bars cleanly!',
        tier2Invariant: 'When `heights[st[-1]] > h`, pop `mid = st.pop()`. Its right bound is `i` and its left bound is the NEW `st[-1]`, so `width = i - st[-1] - 1`!',
        tier3Skeleton: {
          python: `def largestRectangleArea(heights):\n    st = [-1]; best = 0\n    for i, h in enumerate(heights + [0]):\n        while len(st) > 1 and heights[st[-1]] > h:\n            ht = heights[st.pop()]; best = max(best, ht * (i - st[-1] - 1))\n        st.append(i)\n    return best`,
          javascript: `function largestRectangleArea(heights) {\n  const st = [-1]; let best = 0;\n  for (let i = 0; i <= heights.length; i++) {\n    const h = i === heights.length ? 0 : heights[i];\n    while (st.length > 1 && heights[st[st.length-1]] > h) {\n      const ht = heights[st.pop()];\n      best = Math.max(best, ht * (i - st[st.length-1] - 1));\n    }\n    st.push(i);\n  }\n  return best;\n}`,
        },
        tier4Walkthrough: 'The `-1` left sentinel and trailing `0` right sentinel eliminate every messy post-loop cleanup branch.',
      },
      relevantSyntaxIds: ['syn-stack'],
      worldNuanceIds: [],
    },
  ],

  'binary-search': [
    {
      id: 'bounty-search-rotated',
      bossName: 'Pivot Eclipse',
      bossTitle: 'Bounty I • Rotated Half-Space Bisector',
      lore: 'A sorted array was shattered and spun—yet one half always stays unbroken.',
      problemTitle: 'Search in Rotated Sorted Array',
      difficulty: 'Medium',
      statement:
        'Given a strictly distinct sorted array `nums` rotated at an unknown pivot, and an integer `target`, return the index of `target` in O(log N) time, or `-1` if not found.',
      constraints: ['0 <= nums.length <= 30,000', 'All values distinct'],
      examples: [{ input: 'nums = [4,5,6,7,0,1,2], target = 0', output: '4' }],
      functionName: 'searchRotated',
      starterCode: {
        python: `def searchRotated(nums, target):\n    # Identify which half [lo..mid] or [mid..hi] is sorted and check target range\n    pass\n`,
        javascript: `function searchRotated(nums, target) {\n  // Identify which half [lo..mid] or [mid..hi] is sorted and check target range\n}\n`,
      },
      referenceSolution: {
        python: `def searchRotated(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[lo] <= nums[mid]:\n            if nums[lo] <= target < nums[mid]:\n                hi = mid - 1\n            else:\n                lo = mid + 1\n        else:\n            if nums[mid] < target <= nums[hi]:\n                lo = mid + 1\n            else:\n                hi = mid - 1\n    return -1\n`,
        javascript: `function searchRotated(nums, target) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = lo + Math.floor((hi - lo) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[lo] <= nums[mid]) {\n      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;\n      else lo = mid + 1;\n    } else {\n      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;\n      else hi = mid - 1;\n    }\n  }\n  return -1;\n}\n`,
      },
      expectedComplexity: { time: 'O(log N)', space: 'O(1)' },
      shield1: [
        { id: 'bbs1-1', name: 'Target in right rotated half', args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
        { id: 'bbs1-2', name: 'Target missing', args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
      ],
      shield2: [
        { id: 'bbs1-e1', name: 'Two elements rotated', args: [[3, 1], 1], expected: 1 },
        { id: 'bbs1-e2', name: 'Single element', args: [[1], 0], expected: -1 },
      ],
      shield3: [
        { id: 'bbs1-s1', name: '30,000-Element Rotated Probe', description: 'O(log N) binary search', generator: 'bounty-search-rotated', n: 30000, timeLimitMs: 80 },
      ],
      oracleHints: {
        tier1Signal: 'At `mid`, check `nums[lo] <= nums[mid]` (note `<=` for 2-element arrays where `lo == mid`!).',
        tier2Invariant: 'If left half is sorted, check `nums[lo] <= target < nums[mid]`; otherwise check `nums[mid] < target <= nums[hi]`.',
        tier3Skeleton: {
          python: `def searchRotated(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target: return mid\n        if nums[lo] <= nums[mid]: ...\n        else: ...`,
          javascript: `function searchRotated(nums, target) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = lo + Math.floor((hi - lo) / 2);\n    if (nums[mid] === target) return mid;\n    // check sorted half\n  }\n  return -1;\n}`,
        },
        tier4Walkthrough: 'Using `<=` in `nums[lo] <= nums[mid]` prevents off-by-one bugs on `[3, 1]` when `lo == mid`.',
      },
      relevantSyntaxIds: ['syn-binary-search'],
      worldNuanceIds: ['py-floor-div', 'both-bs-overflow'],
    },
    {
      id: 'bounty-ship-packages',
      bossName: 'Aether Freighter',
      bossTitle: 'Bounty II • Capacity Answer-Space Bisection',
      lore: 'Cargo must ship strictly in order—bisect `[max(w), sum(w)]` to find minimum hull capacity.',
      problemTitle: 'Capacity To Ship Packages Within D Days',
      difficulty: 'Medium',
      statement:
        'Packages have weights `weights[i]` and must be shipped in order within `days` days. Return the least ship weight capacity so all packages can be shipped within `days` days.',
      constraints: ['1 <= days <= weights.length <= 20,000'],
      examples: [{ input: 'weights = [1,2,3,4,5,6,7,8,9,10], days = 5', output: '15' }],
      functionName: 'shipWithinDays',
      starterCode: {
        python: `def shipWithinDays(weights, days):\n    # Binary search capacity in [max(weights), sum(weights)]\n    pass\n`,
        javascript: `function shipWithinDays(weights, days) {\n  // Binary search capacity in [max(weights), sum(weights)]\n}\n`,
      },
      referenceSolution: {
        python: `def shipWithinDays(weights, days):\n    lo, hi = max(weights), sum(weights)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        need, cur = 1, 0\n        for w in weights:\n            if cur + w > mid:\n                need += 1\n                cur = 0\n            cur += w\n        if need <= days:\n            hi = mid\n        else:\n            lo = mid + 1\n    return lo\n`,
        javascript: `function shipWithinDays(weights, days) {\n  let lo = 0, hi = 0;\n  for (const w of weights) { if (w > lo) lo = w; hi += w; }\n  while (lo < hi) {\n    const mid = lo + Math.floor((hi - lo) / 2);\n    let need = 1, cur = 0;\n    for (const w of weights) {\n      if (cur + w > mid) { need++; cur = 0; }\n      cur += w;\n    }\n    if (need <= days) hi = mid;\n    else lo = mid + 1;\n  }\n  return lo;\n}\n`,
      },
      expectedComplexity: { time: 'O(N log S)', space: 'O(1)' },
      shield1: [
        { id: 'bbs2-1', name: 'Classic 1..10 in 5 days', args: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5], expected: 15 },
        { id: 'bbs2-2', name: '3 days', args: [[3, 2, 2, 4, 1, 4], 3], expected: 6 },
      ],
      shield2: [
        { id: 'bbs2-e1', name: '1 day (must carry all)', args: [[5, 5, 5], 1], expected: 15 },
        { id: 'bbs2-e2', name: 'days == len (must carry max)', args: [[1, 2, 10], 3], expected: 10 },
      ],
      shield3: [
        { id: 'bbs2-s1', name: '12,000-Package Capacity Stress', description: 'O(N log S) binary search', generator: 'bounty-ship-packages', n: 12000, timeLimitMs: 140 },
      ],
      oracleHints: {
        tier1Signal: 'Lower bound is `max(weights)` (must fit the heaviest package!), upper bound is `sum(weights)` (all in 1 day).',
        tier2Invariant: 'Greedily pack packages into the current day; start a new day (`need += 1, cur = 0`) whenever `cur + w > mid`.',
        tier3Skeleton: {
          python: `def shipWithinDays(weights, days):\n    lo, hi = max(weights), sum(weights)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        # count days needed at capacity mid\n    return lo`,
          javascript: `function shipWithinDays(weights, days) {\n  let lo = 0, hi = 0;\n  for (const w of weights) { if (w > lo) lo = w; hi += w; }\n  while (lo < hi) {\n    const mid = lo + Math.floor((hi - lo) / 2);\n    // count days needed at capacity mid\n  }\n  return lo;\n}`,
        },
        tier4Walkthrough: 'Always seed `need = 1` (not 0) because the first day is in progress as soon as we start loading.',
      },
      relevantSyntaxIds: ['syn-binary-search', 'syn-math'],
      worldNuanceIds: ['js-spread-stack', 'both-bs-overflow'],
    },
  ],
};
