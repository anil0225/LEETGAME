import { BossEncounter, BossRunResult, Language, LanguageNuance } from '../types/game';
import { detectCodeNuances } from '../lib/nuanceDetector';

let jsWorker: Worker | null = null;
let pyWorker: Worker | null = null;
let pyLoadedOnce = false;

function getJsWorker(): Worker {
  if (!jsWorker) {
    jsWorker = new Worker(new URL('./jsWorker.ts', import.meta.url), { type: 'module' });
  }
  return jsWorker;
}

function getPyWorker(): Worker {
  if (!pyWorker) {
    pyWorker = new Worker(new URL('./pyWorker.ts', import.meta.url), { type: 'module' });
  }
  return pyWorker;
}

export function runBossCode(
  boss: BossEncounter,
  language: Language,
  code: string,
  nuances: LanguageNuance[],
  onStatus?: (status: string) => void
): Promise<BossRunResult> {
  const detectedNuanceIds = detectCodeNuances(code, language, nuances);

  return new Promise((resolve) => {
    const isPy = language === 'python';
    const worker = isPy ? getPyWorker() : getJsWorker();
    const timeoutMs = isPy ? (pyLoadedOnce ? 8000 : 35000) : 4000;

    let finished = false;
    const timer = window.setTimeout(() => {
      if (finished) return;
      finished = true;
      worker.terminate();
      if (isPy) {
        pyWorker = null;
        pyLoadedOnce = false;
      } else {
        jsWorker = null;
      }
      resolve({
        allPassed: false,
        shields: [
          { shield: 1, label: 'Correctness', passed: false, cases: [], totalMs: 0 },
          { shield: 2, label: 'Edge Cases', passed: false, cases: [], totalMs: 0 },
          { shield: 3, label: 'Scale / Big-O', passed: false, cases: [], totalMs: 0 },
        ],
        stdout: [],
        fatalError: `Execution timed out after ${timeoutMs / 1000}s (possible infinite loop or O(2^N) / O(N^2) blowup). Worker terminated safely.`,
        detectedNuanceIds,
      });
    }, timeoutMs);

    const handleMessage = (event: MessageEvent<{ type: string; status?: string; result?: BossRunResult }>) => {
      if (event.data.type === 'status' && event.data.status) {
        if (event.data.status.includes('ready')) pyLoadedOnce = true;
        onStatus?.(event.data.status);
        return;
      }
      if (event.data.type === 'result' && event.data.result) {
        if (finished) return;
        finished = true;
        if (isPy && !event.data.result.fatalError?.includes('Pyodide')) {
          pyLoadedOnce = true;
        }
        window.clearTimeout(timer);
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        resolve({
          ...event.data.result,
          detectedNuanceIds,
        });
      }
    };

    const handleError = (err: ErrorEvent) => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      worker.terminate();
      if (isPy) pyWorker = null;
      else jsWorker = null;
      resolve({
        allPassed: false,
        shields: [
          { shield: 1, label: 'Correctness', passed: false, cases: [], totalMs: 0 },
          { shield: 2, label: 'Edge Cases', passed: false, cases: [], totalMs: 0 },
          { shield: 3, label: 'Scale / Big-O', passed: false, cases: [], totalMs: 0 },
        ],
        stdout: [],
        fatalError: `Worker error: ${err.message}`,
        detectedNuanceIds,
      });
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    onStatus?.(isPy ? 'Running in Python WASM...' : 'Running in JS Sandbox Worker...');
    worker.postMessage({ code, boss });
  });
}
