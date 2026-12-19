import {
  BossEncounter,
  BossRunResult,
  ComplexitySamplePoint,
  CustomCaseResult,
  ShieldCaseResult,
  ShieldResult,
} from '../types/game';
import { compareResults, formatValue } from './comparator';
import { generateScaleCase } from './scaleGenerators';
import { buildComplexityProfile } from './complexityClassifier';

interface WorkerPayload {
  type?: 'boss' | 'custom';
  code: string;
  boss: BossEncounter;
  customArgs?: unknown[];
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function compileJsFunction(
  code: string,
  fnName: string,
  fakeConsole: { log: (...a: unknown[]) => void; warn: (...a: unknown[]) => void; error: (...a: unknown[]) => void }
): { fn?: (...args: unknown[]) => unknown; error?: string } {
  try {
    const factory = new Function(
      'console',
      `"use strict";\n${code}\n; return (typeof ${fnName} === "function" ? ${fnName} : null);`
    );
    const fn = factory(fakeConsole);
    if (typeof fn !== 'function') {
      return { error: `Expected function \`${fnName}\` to be defined.` };
    }
    return { fn };
  } catch (err) {
    return { error: err instanceof Error ? `${err.name}: ${err.message}` : String(err) };
  }
}

export function evaluateJavaScriptCustomCase(
  code: string,
  boss: BossEncounter,
  customArgs: unknown[]
): CustomCaseResult {
  const stdout: string[] = [];
  const fakeConsole = {
    log: (...args: unknown[]) => {
      if (stdout.length < 60) stdout.push(args.map((a) => (typeof a === 'string' ? a : formatValue(a, 200))).join(' '));
    },
    warn: (...args: unknown[]) => {
      if (stdout.length < 60) stdout.push('[warn] ' + args.map(String).join(' '));
    },
    error: (...args: unknown[]) => {
      if (stdout.length < 60) stdout.push('[error] ' + args.map(String).join(' '));
    },
  };
  const silentConsole = { log: () => {}, warn: () => {}, error: () => {} };

  const userCompiled = compileJsFunction(code, boss.functionName, fakeConsole);
  if (!userCompiled.fn) {
    return { ok: false, matchesOracle: false, durationMs: 0, stdout, error: userCompiled.error };
  }
  const refCompiled = compileJsFunction(boss.referenceSolution.javascript, boss.functionName, silentConsole);

  let oracleVal: unknown;
  let oracleOk = false;
  if (refCompiled.fn) {
    try {
      oracleVal = refCompiled.fn(...deepClone(customArgs));
      oracleOk = true;
    } catch {
      oracleOk = false;
    }
  }

  const t0 = performance.now();
  try {
    const userVal = userCompiled.fn(...deepClone(customArgs));
    const durationMs = Math.round((performance.now() - t0) * 100) / 100;
    const comparator = boss.shield1[0]?.comparator || 'deepEqual';
    const matchesOracle = oracleOk ? compareResults(userVal, oracleVal, comparator) : true;
    return {
      ok: true,
      userOutput: formatValue(userVal, 260),
      oracleOutput: oracleOk ? formatValue(oracleVal, 260) : '(Oracle N/A for this input)',
      matchesOracle,
      durationMs,
      stdout,
    };
  } catch (err) {
    const durationMs = Math.round((performance.now() - t0) * 100) / 100;
    return {
      ok: false,
      oracleOutput: oracleOk ? formatValue(oracleVal, 260) : undefined,
      matchesOracle: false,
      durationMs,
      stdout,
      error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
    };
  }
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

  const compiled = compileJsFunction(code, boss.functionName, fakeConsole);
  if (!compiled.fn) {
    return {
      allPassed: false,
      shields: [
        { shield: 1, label: 'Correctness', passed: false, cases: [], totalMs: 0 },
        { shield: 2, label: 'Edge Cases', passed: false, cases: [], totalMs: 0 },
        { shield: 3, label: 'Scale / Big-O', passed: false, cases: [], totalMs: 0 },
      ],
      stdout,
      fatalError: compiled.error,
      detectedNuanceIds: [],
    };
  }
  const userFn = compiled.fn;

  const runSuite = (shield: 1 | 2, label: string, cases: BossEncounter['shield1']): ShieldResult => {
    const results: ShieldCaseResult[] = [];
    let totalMs = 0;
    for (const tc of cases) {
      const start = performance.now();
      try {
        const actual = userFn(...deepClone(tc.args));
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

  const s3Cases: ShieldCaseResult[] = [];
  let s3Total = 0;
  let complexityProfile;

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

    // 3-Point Empirical Big-O Curve Sampling (N/10, N/3, N)
    const sampleSizes =
      spec.n >= 30
        ? [Math.max(4, Math.floor(spec.n / 10)), Math.max(8, Math.floor(spec.n / 3)), spec.n]
        : [spec.n];
    const samples: ComplexitySamplePoint[] = [];

    for (let si = 0; si < sampleSizes.length - 1; si++) {
      const sn = sampleSizes[si];
      try {
        const subGen = generateScaleCase(spec.generator, sn);
        const st = performance.now();
        userFn(...deepClone(subGen.args));
        const dur = Math.round((performance.now() - st) * 100) / 100;
        samples.push({ n: sn, durationMs: dur });
      } catch {
        // Skip failed subsample
      }
    }

    const generated = generateScaleCase(spec.generator, spec.n);
    const start = performance.now();
    try {
      const actual = userFn(...deepClone(generated.args));
      const durationMs = Math.round((performance.now() - start) * 100) / 100;
      s3Total += durationMs;
      samples.push({ n: spec.n, durationMs });
      complexityProfile = buildComplexityProfile(samples);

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
    complexityProfile,
  };
}

if (typeof self !== 'undefined' && typeof (self as unknown as DedicatedWorkerGlobalScope).postMessage === 'function') {
  const workerScope = self as unknown as DedicatedWorkerGlobalScope;
  workerScope.onmessage = (event: MessageEvent<WorkerPayload>) => {
    const { type, code, boss, customArgs } = event.data;
    if (type === 'custom' && customArgs) {
      const customResult = evaluateJavaScriptCustomCase(code, boss, customArgs);
      workerScope.postMessage({ type: 'customResult', customResult });
      return;
    }
    const result = evaluateJavaScriptBoss(code, boss);
    workerScope.postMessage({ type: 'result', result });
  };
}
