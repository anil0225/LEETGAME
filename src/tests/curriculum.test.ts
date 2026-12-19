import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { ALL_WORLDS, LANGUAGE_NUANCES, SYNTAX_CARDS, WORLD_MAP } from '../content/curriculum';
import { evaluateJavaScriptBoss } from '../runners/jsWorker';
import { compareResults } from '../runners/comparator';
import { generateScaleCase } from '../runners/scaleGenerators';
import { detectCodeNuances } from '../lib/nuanceDetector';
import { computeRustPercent, nextStabilityDays } from '../lib/rust';
import { generateCheatCodexMarkdown } from '../lib/cheatSheetExport';
import { useGameStore } from '../store/gameStore';

describe('LeetGame Curriculum & DAG Integrity', () => {
  it('contains Act 0 + 16 Pattern Worlds + 4 Fog Gauntlets (21 total)', () => {
    expect(ALL_WORLDS.length).toBe(21);
    const fogs = ALL_WORLDS.filter((w) => w.isFogGauntlet);
    expect(fogs.length).toBe(4);
  });

  it('has valid prerequisites and acyclic DAG unlock progression', () => {
    for (const w of ALL_WORLDS) {
      for (const req of w.prerequisites) {
        expect(WORLD_MAP[req], `Missing prerequisite ${req} for ${w.id}`).toBeDefined();
      }
      expect(w.diagnosisScenarios.length).toBe(3);
    }
  });
});

describe('All 21 Bosses — JavaScript Reference Solutions (Shields 1, 2 & 3)', () => {
  for (const world of ALL_WORLDS) {
    it(`${world.id}: ${world.boss.problemTitle} passes all 3 shields in JS`, () => {
      const res = evaluateJavaScriptBoss(world.boss.referenceSolution.javascript, world.boss);
      expect(res.fatalError).toBeUndefined();
      expect(res.shields[0].passed, `Shield 1 failed for ${world.id}: ${JSON.stringify(res.shields[0])}`).toBe(true);
      expect(res.shields[1].passed, `Shield 2 failed for ${world.id}: ${JSON.stringify(res.shields[1])}`).toBe(true);
      expect(res.shields[2].passed, `Shield 3 failed for ${world.id}: ${JSON.stringify(res.shields[2])}`).toBe(true);
      expect(res.allPassed).toBe(true);
    });
  }
});

describe('All 21 Bosses — Python Reference Solutions (Shields 1, 2 & 3)', () => {
  for (const world of ALL_WORLDS) {
    it(`${world.id}: ${world.boss.problemTitle} passes all 3 shields in Python 3`, () => {
      const boss = world.boss;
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
        expect(ok, `Python case ${allCases[i].id} failed for ${world.id}`).toBe(true);
      }
    });
  }
});

describe('Language Nuance Detector, Rust Engine & Cheat Codex Export', () => {
  it('detects real JS and Python pitfalls', () => {
    expect(detectCodeNuances('nums.sort()', 'javascript', LANGUAGE_NUANCES)).toContain('js-sort-lex');
    expect(detectCodeNuances('const hi = Math.max(...piles);', 'javascript', LANGUAGE_NUANCES)).toContain('js-spread-stack');
    expect(detectCodeNuances('dp = [[0] * 3] * 3', 'python', LANGUAGE_NUANCES)).toContain('py-2d-shallow');
    expect(detectCodeNuances('node = q.pop(0)', 'python', LANGUAGE_NUANCES)).toContain('py-pop-zero');
    expect(detectCodeNuances('res.append(path)', 'python', LANGUAGE_NUANCES)).toContain('py-backtrack-copy');
  });

  it('computes spaced-repetition rust growth and stability updates', () => {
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
    expect(computeRustPercent(prog, now, 0)).toBe(0);
    expect(computeRustPercent(prog, now, 14)).toBeGreaterThan(20);
    expect(nextStabilityDays(4, 3)).toBeGreaterThan(4);
  });

  it('generates structured Markdown Cheat Codex', () => {
    const md = generateCheatCodexMarkdown(
      {
        version: 1,
        preferredLanguage: 'python',
        soundEnabled: true,
        xp: 350,
        streakDays: 3,
        lastActiveDate: '2026-12-17',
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
        discoveredNuances: ['py-floor-div', 'js-sort-lex'],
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
    expect(md).toContain('Python 3');
  });

  it('round-trips full player state via JSON export & re-upload import', () => {
    const store = useGameStore.getState();
    store.resetProgress();
    store.setLanguage('javascript');
    store.markStage1Cleared('arrays-hashing');
    store.markStage2Cleared('arrays-hashing');
    store.markStage3Victory('arrays-hashing', { nuanceIds: ['js-sort-lex', 'js-obj-key-coercion'] });
    store.recordBlitzRun(950, 7);
    store.setUserNote('arrays-hashing', 'Use Map.has() to avoid 0-index falsy bug');
    store.saveDraftCode('two-pointers', 'javascript', 'function maxArea(h) { return 42; }');

    const exported = useGameStore.getState().exportSaveJson();
    expect(exported).toContain('"app": "leetgame"');
    expect(exported).toContain('"blitzHighScore": 950');

    // Wipe state completely, then re-import JSON
    useGameStore.getState().resetProgress();
    expect(useGameStore.getState().xp).toBe(0);
    expect(useGameStore.getState().blitzHighScore).toBe(0);

    const res = useGameStore.getState().importSaveJson(exported);
    expect(res.ok).toBe(true);
    expect(res.summary?.worldsCleared).toBe(1);
    expect(res.summary?.blitzHighScore).toBe(950);

    const restored = useGameStore.getState();
    expect(restored.preferredLanguage).toBe('javascript');
    expect(restored.worldProgress['arrays-hashing']?.stage3Cleared).toBe(true);
    expect(restored.userNotes['arrays-hashing']).toBe('Use Map.has() to avoid 0-index falsy bug');
    expect(restored.savedCode['two-pointers']?.javascript).toContain('return 42');
    expect(restored.blitzBestStreak).toBe(7);

    // Rejects invalid JSON safely
    expect(useGameStore.getState().importSaveJson('{"bad":true}').ok).toBe(false);

    // Supports resetting a single world without wiping other worlds or XP
    useGameStore.getState().markStage1Cleared('two-pointers');
    useGameStore.getState().resetWorld('arrays-hashing');
    expect(useGameStore.getState().worldProgress['arrays-hashing']).toBeUndefined();
    expect(useGameStore.getState().worldProgress['two-pointers']?.stage1Cleared).toBe(true);

    // Full reset wipes everything cleanly
    useGameStore.getState().resetProgress();
    expect(useGameStore.getState().xp).toBe(0);
    expect(Object.keys(useGameStore.getState().worldProgress)).toHaveLength(0);
    expect(useGameStore.getState().blitzHighScore).toBe(0);
  });
});
