import { BossEncounter, BossRunResult, ShieldCaseResult, ShieldResult } from '../types/game';
import { compareResults, formatValue } from './comparator';
import { generateScaleCase } from './scaleGenerators';

interface WorkerPayload {
  code: string;
  boss: BossEncounter;
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

export function evaluateJavaScriptBoss(code: string, boss: BossEncounter): BossRunResult {
  const stdout: string[] = [];
  const fakeConsole = {
    log: (...args: unknown[]) => {
      if (stdout.length < 60) {
        stdout.push(args.map((a) => (typeof a === 'string' ? a : formatValue(a, 200))).join(' '));
      }
    },
    warn: (...args: unknown[]) => {
      if (stdout.length < 60) stdout.push('[warn] ' + args.map(String).join(' '));
    },
    error: (...args: unknown[]) => {
      if (stdout.length < 60) stdout.push('[error] ' + args.map(String).join(' '));
    },
  };

  let userFn: (...args: unknown[]) => unknown;
  try {
    const factory = new Function(
      'console',
      `"use strict";\n${code}\n; return (typeof ${boss.functionName} === "function" ? ${boss.functionName} : null);`
    );
    const fn = factory(fakeConsole);
    if (typeof fn !== 'function') {
      return {
        allPassed: false,
        shields: [
          { shield: 1, label: 'Correctness', passed: false, cases: [], totalMs: 0 },
          { shield: 2, label: 'Edge Cases', passed: false, cases: [], totalMs: 0 },
          { shield: 3, label: 'Scale / Big-O', passed: false, cases: [], totalMs: 0 },
        ],
        stdout,
        fatalError: `Expected function \`${boss.functionName}\` to be defined.`,
        detectedNuanceIds: [],
      };
    }
    userFn = fn;
  } catch (err) {
    return {
      allPassed: false,
      shields: [
        { shield: 1, label: 'Correctness', passed: false, cases: [], totalMs: 0 },
        { shield: 2, label: 'Edge Cases', passed: false, cases: [], totalMs: 0 },
        { shield: 3, label: 'Scale / Big-O', passed: false, cases: [], totalMs: 0 },
      ],
      stdout,
      fatalError: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
      detectedNuanceIds: [],
    };
  }

  const runSuite = (
    shield: 1 | 2,
    label: string,
    cases: BossEncounter['shield1']
  ): ShieldResult => {
    const results: ShieldCaseResult[] = [];
    let totalMs = 0;
    for (const tc of cases) {
      const start = performance.now();
      try {
        const clonedArgs = deepClone(tc.args);
        const actual = userFn(...clonedArgs);
        const durationMs = Math.round((performance.now() - start) * 100) / 100;
        totalMs += durationMs;
        const passed = compareResults(actual, tc.expected, tc.comparator || 'deepEqual');
        results.push({
          id: tc.id,
          name: tc.name,
          passed,
          durationMs,
          expected: formatValue(tc.expected),
          actual: formatValue(actual),
        });
      } catch (err) {
        const durationMs = Math.round((performance.now() - start) * 100) / 100;
        totalMs += durationMs;
        results.push({
          id: tc.id,
          name: tc.name,
          passed: false,
          durationMs,
          error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
        });
      }
    }
    return {
      shield,
      label,
      passed: results.length > 0 && results.every((r) => r.passed),
      cases: results,
      totalMs: Math.round(totalMs * 100) / 100,
    };
  };

  const s1 = runSuite(1, 'Correctness', boss.shield1);
  const s2 = runSuite(2, 'Edge Cases', boss.shield2);

  // Shield 3: Scale / Big-O stress tests (only run if shields 1 & 2 pass, or run safely to show feedback)
  const s3Cases: ShieldCaseResult[] = [];
  let s3Total = 0;
  for (const spec of boss.shield3) {
    if (!s1.passed || !s2.passed) {
      s3Cases.push({
        id: spec.id,
        name: `${spec.name} (N=${spec.n})`,
        passed: false,
        durationMs: 0,
        error: 'Break Shields 1 & 2 first to unlock Scale stress verification.',
      });
      continue;
    }
    const generated = generateScaleCase(spec.generator, spec.n);
    const start = performance.now();
    try {
      const actual = userFn(...deepClone(generated.args));
      const durationMs = Math.round((performance.now() - start) * 100) / 100;
      s3Total += durationMs;
      const valueOk = compareResults(actual, generated.expected, generated.comparator || 'deepEqual');
      const timeOk = durationMs <= spec.timeLimitMs;
      const passed = valueOk && timeOk;
      s3Cases.push({
        id: spec.id,
        name: `${spec.name} (N=${spec.n})`,
        passed,
        durationMs,
        expected: valueOk ? undefined : formatValue(generated.expected),
        actual: valueOk ? undefined : formatValue(actual),
        error:
          valueOk && !timeOk
            ? `Time Limit Exceeded: ${durationMs}ms > ${spec.timeLimitMs}ms budget (optimize complexity!)`
            : undefined,
      });
    } catch (err) {
      const durationMs = Math.round((performance.now() - start) * 100) / 100;
      s3Total += durationMs;
      s3Cases.push({
        id: spec.id,
        name: `${spec.name} (N=${spec.n})`,
        passed: false,
        durationMs,
        error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
      });
    }
  }

  const s3: ShieldResult = {
    shield: 3,
    label: 'Scale / Big-O',
    passed: s3Cases.length > 0 && s3Cases.every((r) => r.passed),
    cases: s3Cases,
    totalMs: Math.round(s3Total * 100) / 100,
  };

  return {
    allPassed: s1.passed && s2.passed && s3.passed,
    shields: [s1, s2, s3],
    stdout,
    detectedNuanceIds: [],
  };
}

// Worker listener when executed inside a Web Worker context
if (typeof self !== 'undefined' && typeof (self as unknown as DedicatedWorkerGlobalScope).postMessage === 'function') {
  const workerScope = self as unknown as DedicatedWorkerGlobalScope;
  workerScope.onmessage = (event: MessageEvent<WorkerPayload>) => {
    const { code, boss } = event.data;
    const result = evaluateJavaScriptBoss(code, boss);
    workerScope.postMessage({ type: 'result', result });
  };
}
