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

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (key: string, value: unknown) => void;
    get: (key: string) => unknown;
    delete: (key: string) => void;
  };
}

interface WorkerPayload {
  type?: 'boss' | 'custom';
  code: string;
  boss: BossEncounter;
  customArgs?: unknown[];
}

let pyodidePromise: Promise<PyodideInstance> | null = null;

async function ensurePyodide(postStatus: (status: string) => void): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    postStatus('Loading Python 3.12 (Pyodide WASM) core...');
    pyodidePromise = (async () => {
      const modUrl = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.mjs';
      const mod = await import(/* @vite-ignore */ modUrl);
      const py = (await mod.loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/',
      })) as PyodideInstance;
      postStatus('Python WASM ready');
      return py;
    })();
  }
  return pyodidePromise;
}

const PY_HARNESS = `
import json, time, io, contextlib, copy

def __leetgame_run__(user_code, fn_name, cases_json):
    stdout_buf = io.StringIO()
    ns = {}
    try:
        with contextlib.redirect_stdout(stdout_buf):
            exec(user_code, ns)
    except Exception as e:
        return json.dumps({
            "fatalError": f"{type(e).__name__}: {e}",
            "stdout": stdout_buf.getvalue().splitlines()[:60],
            "results": []
        })
    fn = ns.get(fn_name)
    if not callable(fn):
        return json.dumps({
            "fatalError": f"Expected function \`{fn_name}\` to be defined.",
            "stdout": stdout_buf.getvalue().splitlines()[:60],
            "results": []
        })

    cases = json.loads(cases_json)
    out = []
    for c in cases:
        t0 = time.perf_counter()
        try:
            args = copy.deepcopy(c["args"])
            with contextlib.redirect_stdout(stdout_buf):
                val = fn(*args)
            dt = round((time.perf_counter() - t0) * 1000.0, 2)
            out.append({"id": c["id"], "ok": True, "actual": val, "durationMs": dt})
        except Exception as e:
            dt = round((time.perf_counter() - t0) * 1000.0, 2)
            out.append({"id": c["id"], "ok": False, "error": f"{type(e).__name__}: {e}", "durationMs": dt})
    return json.dumps({
        "fatalError": None,
        "stdout": stdout_buf.getvalue().splitlines()[:60],
        "results": out
    })
`;

interface PyRawResponse {
  fatalError: string | null;
  stdout: string[];
  results: { id: string; ok: boolean; actual?: unknown; error?: string; durationMs: number }[];
}

const workerScope = self as unknown as DedicatedWorkerGlobalScope;

workerScope.onmessage = async (event: MessageEvent<WorkerPayload>) => {
  const { type, code, boss, customArgs } = event.data;
  const postStatus = (status: string) => workerScope.postMessage({ type: 'status', status });

  try {
    const py = await ensurePyodide(postStatus);
    await py.runPythonAsync(PY_HARNESS);

    const runBatch = async (
      srcCode: string,
      cases: { id: string; args: unknown[] }[]
    ): Promise<PyRawResponse> => {
      py.globals.set('__lg_code__', srcCode);
      py.globals.set('__lg_fn__', boss.functionName);
      py.globals.set('__lg_cases__', JSON.stringify(cases));
      const raw = (await py.runPythonAsync(
        '__leetgame_run__(__lg_code__, __lg_fn__, __lg_cases__)'
      )) as string;
      return JSON.parse(raw) as PyRawResponse;
    };

    if (type === 'custom' && customArgs) {
      postStatus('Running Custom Case vs Python Reference Oracle...');
      const userRes = await runBatch(code, [{ id: 'custom', args: customArgs }]);
      const refRes = await runBatch(boss.referenceSolution.python, [{ id: 'oracle', args: customArgs }]);
      const u = userRes.results[0];
      const o = refRes.results[0];
      const comparator = boss.shield1[0]?.comparator || 'deepEqual';
      const customResult: CustomCaseResult = userRes.fatalError
        ? { ok: false, matchesOracle: false, durationMs: 0, stdout: userRes.stdout, error: userRes.fatalError }
        : !u || !u.ok
          ? {
              ok: false,
              oracleOutput: o?.ok ? formatValue(o.actual, 260) : undefined,
              matchesOracle: false,
              durationMs: u?.durationMs || 0,
              stdout: userRes.stdout,
              error: u?.error || 'Execution error',
            }
          : {
              ok: true,
              userOutput: formatValue(u.actual, 260),
              oracleOutput: o?.ok ? formatValue(o.actual, 260) : '(Oracle N/A)',
              matchesOracle: o?.ok ? compareResults(u.actual, o.actual, comparator) : true,
              durationMs: u.durationMs,
              stdout: userRes.stdout,
            };
      workerScope.postMessage({ type: 'customResult', customResult });
      return;
    }

    postStatus('Running Shields 1 & 2 in Python...');
    const batch12 = await runBatch(code, [
      ...boss.shield1.map((c) => ({ id: c.id, args: c.args })),
      ...boss.shield2.map((c) => ({ id: c.id, args: c.args })),
    ]);

    if (batch12.fatalError) {
      const failResult: BossRunResult = {
        allPassed: false,
        shields: [
          { shield: 1, label: 'Correctness', passed: false, cases: [], totalMs: 0 },
          { shield: 2, label: 'Edge Cases', passed: false, cases: [], totalMs: 0 },
          { shield: 3, label: 'Scale / Big-O', passed: false, cases: [], totalMs: 0 },
        ],
        stdout: batch12.stdout,
        fatalError: batch12.fatalError,
        detectedNuanceIds: [],
      };
      workerScope.postMessage({ type: 'result', result: failResult });
      return;
    }

    const resMap = new Map(batch12.results.map((r) => [r.id, r]));

    const mapShield = (shield: 1 | 2, label: string, suite: BossEncounter['shield1']): ShieldResult => {
      let totalMs = 0;
      const cases: ShieldCaseResult[] = suite.map((tc) => {
        const r = resMap.get(tc.id);
        if (!r) return { id: tc.id, name: tc.name, passed: false, durationMs: 0, error: 'Not executed' };
        totalMs += r.durationMs;
        if (!r.ok) return { id: tc.id, name: tc.name, passed: false, durationMs: r.durationMs, error: r.error };
        const passed = compareResults(r.actual, tc.expected, tc.comparator || 'deepEqual');
        return {
          id: tc.id,
          name: tc.name,
          passed,
          durationMs: r.durationMs,
          expected: formatValue(tc.expected),
          actual: formatValue(r.actual),
        };
      });
      return {
        shield,
        label,
        passed: cases.length > 0 && cases.every((c) => c.passed),
        cases,
        totalMs: Math.round(totalMs * 100) / 100,
      };
    };

    const s1 = mapShield(1, 'Correctness', boss.shield1);
    const s2 = mapShield(2, 'Edge Cases', boss.shield2);

    const s3Cases: ShieldCaseResult[] = [];
    let s3Total = 0;
    const allStdout = [...batch12.stdout];
    let complexityProfile;

    if (s1.passed && s2.passed) {
      postStatus('Profiling Shield 3 (3-Point Big-O Curve)...');
      for (const spec of boss.shield3) {
        const samples: ComplexitySamplePoint[] = [];
        if (spec.n >= 30) {
          for (const sn of [Math.max(4, Math.floor(spec.n / 10)), Math.max(8, Math.floor(spec.n / 3))]) {
            const subGen = generateScaleCase(spec.generator, sn);
            const subRes = await runBatch(code, [{ id: `sub-${sn}`, args: subGen.args }]);
            if (subRes.results[0]?.ok) {
              samples.push({ n: sn, durationMs: subRes.results[0].durationMs });
            }
          }
        }
        const generated = generateScaleCase(spec.generator, spec.n);
        const res = await runBatch(code, [{ id: spec.id, args: generated.args }]);
        allStdout.push(...res.stdout);
        const r = res.results[0];
        if (!r || !r.ok) {
          s3Cases.push({
            id: spec.id,
            name: `${spec.name} (N=${spec.n})`,
            passed: false,
            durationMs: r?.durationMs || 0,
            error: r?.error || res.fatalError || 'Execution failed',
          });
          continue;
        }
        s3Total += r.durationMs;
        samples.push({ n: spec.n, durationMs: r.durationMs });
        complexityProfile = buildComplexityProfile(samples);

        const valueOk = compareResults(r.actual, generated.expected, generated.comparator || 'deepEqual');
        const pyBudget = Math.max(spec.timeLimitMs * 3.5, 450);
        const timeOk = r.durationMs <= pyBudget;
        s3Cases.push({
          id: spec.id,
          name: `${spec.name} (N=${spec.n})`,
          passed: valueOk && timeOk,
          durationMs: r.durationMs,
          expected: valueOk ? undefined : formatValue(generated.expected),
          actual: valueOk ? undefined : formatValue(r.actual),
          error:
            valueOk && !timeOk
              ? `Time Limit Exceeded: ${r.durationMs}ms > ${Math.round(pyBudget)}ms Python WASM budget`
              : undefined,
        });
      }
    } else {
      for (const spec of boss.shield3) {
        s3Cases.push({
          id: spec.id,
          name: `${spec.name} (N=${spec.n})`,
          passed: false,
          durationMs: 0,
          error: 'Break Shields 1 & 2 first to unlock Scale stress verification.',
        });
      }
    }

    const s3: ShieldResult = {
      shield: 3,
      label: 'Scale / Big-O',
      passed: s3Cases.length > 0 && s3Cases.every((c) => c.passed),
      cases: s3Cases,
      totalMs: Math.round(s3Total * 100) / 100,
    };

    const result: BossRunResult = {
      allPassed: s1.passed && s2.passed && s3.passed,
      shields: [s1, s2, s3],
      stdout: allStdout.slice(0, 60),
      detectedNuanceIds: [],
      complexityProfile,
    };
    workerScope.postMessage({ type: 'result', result });
  } catch (err) {
    pyodidePromise = null;
    const msg = `Python runtime error: ${err instanceof Error ? err.message : String(err)}.`;
    if (type === 'custom') {
      workerScope.postMessage({
        type: 'customResult',
        customResult: { ok: false, matchesOracle: false, durationMs: 0, stdout: [], error: msg },
      });
      return;
    }
    workerScope.postMessage({
      type: 'result',
      result: {
        allPassed: false,
        shields: [
          { shield: 1, label: 'Correctness', passed: false, cases: [], totalMs: 0 },
          { shield: 2, label: 'Edge Cases', passed: false, cases: [], totalMs: 0 },
          { shield: 3, label: 'Scale / Big-O', passed: false, cases: [], totalMs: 0 },
        ],
        stdout: [],
        fatalError: msg,
        detectedNuanceIds: [],
      },
    });
  }
};
