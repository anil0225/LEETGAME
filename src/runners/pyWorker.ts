import { BossEncounter, BossRunResult, ShieldCaseResult, ShieldResult } from '../types/game';
import { compareResults, formatValue } from './comparator';
import { generateScaleCase } from './scaleGenerators';

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (key: string, value: unknown) => void;
    get: (key: string) => unknown;
    delete: (key: string) => void;
  };
}

interface WorkerPayload {
  code: string;
  boss: BossEncounter;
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
import json, time, io, contextlib, traceback, copy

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
  const { code, boss } = event.data;
  const postStatus = (status: string) => workerScope.postMessage({ type: 'status', status });

  try {
    const py = await ensurePyodide(postStatus);
    postStatus('Running Shields 1 & 2 in Python...');
    await py.runPythonAsync(PY_HARNESS);

    const runBatch = async (
      cases: { id: string; args: unknown[] }[]
    ): Promise<PyRawResponse> => {
      py.globals.set('__lg_code__', code);
      py.globals.set('__lg_fn__', boss.functionName);
      py.globals.set('__lg_cases__', JSON.stringify(cases));
      const raw = (await py.runPythonAsync(
        '__leetgame_run__(__lg_code__, __lg_fn__, __lg_cases__)'
      )) as string;
      return JSON.parse(raw) as PyRawResponse;
    };

    const batch12 = await runBatch([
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

    const mapShield = (
      shield: 1 | 2,
      label: string,
      suite: BossEncounter['shield1']
    ): ShieldResult => {
      let totalMs = 0;
      const cases: ShieldCaseResult[] = suite.map((tc) => {
        const r = resMap.get(tc.id);
        if (!r) {
          return { id: tc.id, name: tc.name, passed: false, durationMs: 0, error: 'Not executed' };
        }
        totalMs += r.durationMs;
        if (!r.ok) {
          return { id: tc.id, name: tc.name, passed: false, durationMs: r.durationMs, error: r.error };
        }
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

    if (s1.passed && s2.passed) {
      postStatus('Testing Shield 3 (Scale / Big-O)...');
      for (const spec of boss.shield3) {
        const generated = generateScaleCase(spec.generator, spec.n);
        const res = await runBatch([{ id: spec.id, args: generated.args }]);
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
        const valueOk = compareResults(r.actual, generated.expected, generated.comparator || 'deepEqual');
        // Allow slightly wider budget for Python WASM overhead (~3.5x JS budget)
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
              ? `Time Limit Exceeded: ${r.durationMs}ms > ${Math.round(pyBudget)}ms Python WASM budget (optimize complexity!)`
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
    };
    workerScope.postMessage({ type: 'result', result });
  } catch (err) {
    pyodidePromise = null;
    const result: BossRunResult = {
      allPassed: false,
      shields: [
        { shield: 1, label: 'Correctness', passed: false, cases: [], totalMs: 0 },
        { shield: 2, label: 'Edge Cases', passed: false, cases: [], totalMs: 0 },
        { shield: 3, label: 'Scale / Big-O', passed: false, cases: [], totalMs: 0 },
      ],
      stdout: [],
      fatalError: `Python runtime error: ${err instanceof Error ? err.message : String(err)}. (Pyodide WASM requires an internet connection on first load—or switch to JavaScript for instant offline execution.)`,
      detectedNuanceIds: [],
    };
    workerScope.postMessage({ type: 'result', result });
  }
};
