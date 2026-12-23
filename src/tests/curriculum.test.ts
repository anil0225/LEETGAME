import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import {
  ALL_BOSS_ENTRIES,
  ALL_WORLDS,
  LANGUAGE_NUANCES,
  SYNTAX_CARDS,
  SYNTAX_DRILLS,
  WORLD_MAP,
} from '../content/curriculum';
import { evaluateJavaScriptBoss, evaluateJavaScriptCustomCase } from '../runners/jsWorker';
import { compareResults } from '../runners/comparator';
import { generateScaleCase } from '../runners/scaleGenerators';
import { buildComplexityProfile } from '../runners/complexityClassifier';
import { detectCodeNuances } from '../lib/nuanceDetector';
import { computeRustPercent, nextStabilityDays } from '../lib/rust';
import { generateCheatCodexMarkdown } from '../lib/cheatSheetExport';
import {
  generateSeededSequence,
  getDailyBlitzNumber,
  parseBlitzChallengeParams,
} from '../lib/dailySeed';
import {
  formatBossVictoryShareText,
  formatDailyBlitzShareText,
  formatMockInterviewShareText,
} from '../lib/shareCards';
import { useGameStore } from '../store/gameStore';

describe('LeetGame v2 Curriculum & DAG Integrity', () => {
  it('contains 21 Worlds/Gauntlets, 44 total dual-language Bosses, 24 Nuances, and 10 Syntax Drills', () => {
    expect(ALL_WORLDS.length).toBe(21);
    expect(ALL_WORLDS.filter((w) => w.isFogGauntlet).length).toBe(4);
    expect(ALL_BOSS_ENTRIES.length).toBe(44);
    expect(LANGUAGE_NUANCES.length).toBeGreaterThanOrEqual(24);
    expect(SYNTAX_DRILLS.length).toBe(10);
  });

  it('has valid prerequisites and 3 diagnosis scenarios per world', () => {
    for (const w of ALL_WORLDS) {
      for (const req of w.prerequisites) {
        expect(WORLD_MAP[req], `Missing prerequisite ${req} for ${w.id}`).toBeDefined();
      }
      expect(w.diagnosisScenarios.length).toBe(3);
    }
  });
});

describe('All 44 Bosses & Bounties — JavaScript Reference Solutions (Shields 1, 2 & 3)', () => {
  for (const { world, boss, isBounty } of ALL_BOSS_ENTRIES) {
    it(`${world.id}${isBounty ? `/${boss.id}` : ''}: ${boss.problemTitle} passes all 3 shields in JS`, () => {
      const res = evaluateJavaScriptBoss(boss.referenceSolution.javascript, boss);
      expect(res.fatalError).toBeUndefined();
      expect(res.shields[0].passed, `Shield 1 failed for ${boss.id}`).toBe(true);
      expect(res.shields[1].passed, `Shield 2 failed for ${boss.id}`).toBe(true);
      expect(res.shields[2].passed, `Shield 3 failed for ${boss.id}: ${JSON.stringify(res.shields[2])}`).toBe(true);
      expect(res.allPassed).toBe(true);
    });
  }
});

describe('All 44 Bosses & Bounties — Python 3 Reference Solutions (Shields 1, 2 & 3)', () => {
  for (const { world, boss, isBounty } of ALL_BOSS_ENTRIES) {
    it(`${world.id}${isBounty ? `/${boss.id}` : ''}: ${boss.problemTitle} passes all 3 shields in Python 3`, () => {
      const scaleCases = boss.shield3.map((spec) => {
        const gen = generateScaleCase(spec.generator, spec.n);
        return {
          id: spec.id,
          args: gen.args,
          expected: gen.expected,
          comparator: gen.comparator || 'deepEqual',
        };
      });
      const allCases = [
        ...boss.shield1.map((c) => ({ id: c.id, args: c.args, expected: c.expected, comparator: c.comparator || 'deepEqual' })),
        ...boss.shield2.map((c) => ({ id: c.id, args: c.args, expected: c.expected, comparator: c.comparator || 'deepEqual' })),
        ...scaleCases,
      ];

      const pyScript = `
import json, sys, copy
payload = json.loads(sys.stdin.read())
ns = {}
exec(payload["code"], ns)
fn = ns[payload["fn"]]
out = []
for c in payload["cases"]:
    res = fn(*copy.deepcopy(c["args"]))
    out.append({"id": c["id"], "actual": res})
print(json.dumps(out))
`;

      const stdout = execFileSync('python3', ['-c', pyScript], {
        input: JSON.stringify({
          code: boss.referenceSolution.python,
          fn: boss.functionName,
          cases: allCases.map((c) => ({ id: c.id, args: c.args })),
        }),
        encoding: 'utf-8',
        maxBuffer: 20 * 1024 * 1024,
      });

      const results = JSON.parse(stdout) as { id: string; actual: unknown }[];
      expect(results.length).toBe(allCases.length);
      for (let i = 0; i < allCases.length; i++) {
        const ok = compareResults(results[i].actual, allCases[i].expected, allCases[i].comparator);
        expect(ok, `Python case ${allCases[i].id} failed for ${boss.id}`).toBe(true);
      }
    });
  }
});

describe('v2 Mastery Systems — Profiler, Custom Oracle, Re-Forge Gate & Save Compat', () => {
  it('classifies linear vs quadratic empirical complexity scaling', () => {
    const linear = buildComplexityProfile([
      { n: 1000, durationMs: 1.0 },
      { n: 3300, durationMs: 3.1 },
      { n: 10000, durationMs: 9.8 },
    ]);
    expect(linear.estimatedClass).toContain('Linear');

    const quad = buildComplexityProfile([
      { n: 1000, durationMs: 2.0 },
      { n: 3300, durationMs: 22.0 },
      { n: 10000, durationMs: 200.0 },
    ]);
    expect(quad.estimatedClass).toContain('Quadratic');
  });

  it('runs Custom Testcase Auto-Oracle accurately against reference solution', () => {
    const twoSumBoss = WORLD_MAP['arrays-hashing'].boss;
    const good = evaluateJavaScriptCustomCase(twoSumBoss.referenceSolution.javascript, twoSumBoss, [[5, 9, 1, 7], 8]);
    expect(good.ok).toBe(true);
    expect(good.matchesOracle).toBe(true);

    const bad = evaluateJavaScriptCustomCase('function twoSum(nums, target) { return [0, 0]; }', twoSumBoss, [[5, 9, 1, 7], 8]);
    expect(bad.ok).toBe(true);
    expect(bad.matchesOracle).toBe(false);
  });

  it('enforces Tier-4 Study Mode -> Seal & Re-Forge gate', () => {
    const st = useGameStore.getState();
    st.resetProgress();
    st.recordHintUsed('arrays-hashing', 4);
    expect(useGameStore.getState().worldProgress['arrays-hashing']?.needsReforgeRetry).toBe(true);

    const blocked = useGameStore.getState().markStage3Victory('arrays-hashing', {});
    expect(blocked.reforgeRequired).toBe(true);
    expect(useGameStore.getState().worldProgress['arrays-hashing']?.stage3Cleared).toBe(false);

    useGameStore.getState().sealAndStartReforge('arrays-hashing');
    const cleared = useGameStore.getState().markStage3Victory('arrays-hashing', {});
    expect(cleared.reforgeRequired).toBe(false);
    expect(useGameStore.getState().worldProgress['arrays-hashing']?.stage3Cleared).toBe(true);
  });

  it('detects JS & Python nuances, computes FSRS rust, and exports Cheat Codex', () => {
    expect(detectCodeNuances('nums.sort()', 'javascript', LANGUAGE_NUANCES)).toContain('js-sort-lex');
    expect(detectCodeNuances('seen.has([r, c])', 'javascript', LANGUAGE_NUANCES)).toContain('js-set-array-ref');
    expect(detectCodeNuances('dp = [[0] * 3] * 3', 'python', LANGUAGE_NUANCES)).toContain('py-2d-shallow');
    expect(detectCodeNuances('node = q.pop(0)', 'python', LANGUAGE_NUANCES)).toContain('py-pop-zero');

    const now = Date.now();
    const prog = {
      stage1Cleared: true,
      stage2Cleared: true,
      stage3Cleared: true,
      stars: 3,
      highestHintUsed: 0,
      needsReforgeRetry: false,
      usedBossSkip: false,
      lastPracticedAt: now,
      stabilityDays: 4,
      reviewCount: 1,
    };
    expect(computeRustPercent(prog, now, 14)).toBeGreaterThan(20);
    expect(nextStabilityDays(4, 3)).toBeGreaterThan(4);

    const md = generateCheatCodexMarkdown(
      {
        version: 2,
        preferredLanguage: 'python',
        soundEnabled: true,
        xp: 350,
        streakDays: 3,
        lastActiveDate: '2026-12-18',
        worldProgress: { 'arrays-hashing': prog },
        discoveredNuances: ['py-floor-div'],
        userNotes: { 'arrays-hashing': 'Always check comp in seen before insert!' },
        savedCode: {},
        simulatedDaysOffset: 0,
      },
      ALL_WORLDS,
      LANGUAGE_NUANCES,
      SYNTAX_CARDS,
      'python'
    );
    expect(md).toContain('Arrays & Hashing');
    expect(md).toContain('Always check comp in seen before insert!');
  });

  it('imports legacy v1 JSON saves cleanly and supports bounty + reset flows', () => {
    const legacyV1Save = JSON.stringify({
      version: 1,
      preferredLanguage: 'javascript',
      soundEnabled: true,
      xp: 420,
      streakDays: 2,
      lastActiveDate: '2026-12-18',
      worldProgress: {
        'arrays-hashing': {
          stage1Cleared: true,
          stage2Cleared: true,
          stage3Cleared: true,
          stars: 3,
          highestHintUsed: 0,
          needsReforgeRetry: false,
          usedBossSkip: false,
          lastPracticedAt: Date.now(),
          stabilityDays: 8,
          reviewCount: 1,
        },
      },
      discoveredNuances: ['js-sort-lex'],
      userNotes: {},
      savedCode: {},
      simulatedDaysOffset: 0,
    });

    const res = useGameStore.getState().importSaveJson(legacyV1Save);
    expect(res.ok).toBe(true);
    expect(useGameStore.getState().xp).toBe(420);
    expect(useGameStore.getState().interviewHistory).toEqual([]);

    // Claim a bonus bounty & verify round-trip
    useGameStore.getState().markStage3Victory('arrays-hashing', { bountyId: 'bounty-group-anagrams' });
    expect(useGameStore.getState().worldProgress['arrays-hashing']?.bountyStars?.['bounty-group-anagrams']).toBe(3);

    const exportedV2 = useGameStore.getState().exportSaveJson();
    useGameStore.getState().resetProgress();
    expect(useGameStore.getState().xp).toBe(0);
    expect(useGameStore.getState().importSaveJson(exportedV2).ok).toBe(true);
    expect(useGameStore.getState().worldProgress['arrays-hashing']?.bountyStars?.['bounty-group-anagrams']).toBe(3);

    useGameStore.getState().resetWorld('arrays-hashing');
    expect(useGameStore.getState().worldProgress['arrays-hashing']).toBeUndefined();
  });

  it('exports Cheat Codex Markdown with fenced multiline code blocks, Study Mode 21 patterns, and Big-O tables', () => {
    useGameStore.getState().resetProgress();
    const md = generateCheatCodexMarkdown(
      useGameStore.getState(),
      ALL_WORLDS,
      LANGUAGE_NUANCES,
      SYNTAX_CARDS,
      'python',
      { studyModeAll: true }
    );
    expect(md).toContain('Complete Pattern Grimoire (21/21 Worlds)');
    expect(md).toContain('```python\n');
    expect(md).not.toContain(' ; ');
    expect(md).toContain('Input Constraint (N) → Target Big-O Reference');
    expect(md).toContain('Data Structures Complexity Reference');
  });

  it('generates deterministic Daily Blitz sequences per UTC date and parses friend challenge URLs', () => {
    const deck = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const seq1 = generateSeededSequence(deck, '2026-12-22', 25);
    const seq2 = generateSeededSequence(deck, '2026-12-22', 25);
    const seqOther = generateSeededSequence(deck, '2026-12-23', 25);

    expect(seq1).toEqual(seq2);
    expect(seq1).not.toEqual(seqOther);
    for (let i = 1; i < seq1.length; i++) {
      expect(seq1[i]).not.toBe(seq1[i - 1]);
    }
    expect(getDailyBlitzNumber('2026-12-01')).toBe(1);
    expect(getDailyBlitzNumber('2026-12-22')).toBe(22);

    const parsed = parseBlitzChallengeParams('?blitz=2026-12-22&target=2450&from=Alex');
    expect(parsed).toEqual({
      dateKey: '2026-12-22',
      blitzNumber: 22,
      targetScore: 2450,
      fromName: 'Alex',
    });
    expect(parseBlitzChallengeParams('')).toBeNull();
  });

  it('formats spoiler-free share cards for Daily Blitz, Boss Victory, and Mock Interview', () => {
    const blitzCard = formatDailyBlitzShareText({
      blitzNumber: 22,
      dateKey: '2026-12-22',
      score: 2450,
      maxStreak: 14,
      heartsLeft: 2,
      outcomes: ['hit', 'hit', 'miss', 'hit'],
      isDaily: true,
    });
    expect(blitzCard).toContain('LEETGAME Daily Blitz #22');
    expect(blitzCard).toContain('🟢🟢🔴🟢');
    expect(blitzCard).toContain('❤️❤️🖤');
    expect(blitzCard).toContain('blitz=2026-12-22&target=2450');

    const bossCard = formatBossVictoryShareText({
      problemTitle: 'Two Sum',
      starsEarned: 3,
      estimatedComplexity: 'O(N)',
      scaleMs: 5.6,
      language: 'python',
      hintsUsed: 0,
    });
    expect(bossCard).toContain('Boss Slain: Two Sum ★★★');
    expect(bossCard).toContain('🟩 Correctness | 🟦 Edge Cases | 🟪 Big-O: O(N) (5.6ms)');

    const mockCard = formatMockInterviewShareText({
      verdict: 'Strong Hire',
      score: 94,
      solvedCount: 2,
      totalProblems: 2,
      track: 'standard',
      strictMode: true,
    });
    expect(mockCard).toContain('Strong Hire (94/100)');
    expect(mockCard).toContain('Solved: 2/2 Blind Problems');
  });
});
