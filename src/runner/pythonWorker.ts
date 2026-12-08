import { classifyComplexity, classifySpaceComplexity } from '../domain/complexity.ts';
import type {
  ExecutionOutcome,
  OpSample,
  Problem,
  SpaceSample,
  TestCaseResult,
} from '../domain/types.ts';
import { PYTHON_HARNESS } from './pythonHarness.ts';

interface WorkerRequest {
  code: string;
  problem: Problem;
}

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (key: string, value: unknown) => void;
    delete: (key: string) => void;
  };
}

let pyodidePromise: Promise<PyodideInstance> | null = null;
let harnessLoaded = false;

async function getPyodide(): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    self.postMessage({
      type: 'status',
      status: 'Loading Python WebAssembly runtime (Pyodide)...',
    });
    pyodidePromise = (async () => {
      const pyodideUrl = 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.mjs';
      const mod = (await import(/* webpackIgnore: true */ pyodideUrl)) as {
        loadPyodide: (opts: { indexURL: string }) => Promise<PyodideInstance>;
      };
      return mod.loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.4/full/',
      });
    })();
  }
  return pyodidePromise;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { code, problem } = event.data;
  try {
    const py = await getPyodide();
    if (!harnessLoaded) {
      await py.runPythonAsync(PYTHON_HARNESS);
      harnessLoaded = true;
    }

    self.postMessage({ type: 'status', status: 'Running tests and Big-O op counter...' });

    py.globals.set('__user_code', code);
    py.globals.set('__problem_json', JSON.stringify(problem));
    const raw = (await py.runPythonAsync('_run_battle(__user_code, __problem_json)')) as string;
    py.globals.delete('__user_code');
    py.globals.delete('__problem_json');

    const parsed = JSON.parse(raw) as {
      allPassed: boolean;
      testResults: TestCaseResult[];
      compileError?: string;
      opSamples: OpSample[];
      spaceSamples?: SpaceSample[];
      stdout: string[];
    };

    if (!parsed.allPassed) {
      const outcome: ExecutionOutcome = { ...parsed };
      self.postMessage({ type: 'result', outcome });
      return;
    }

    const cls = classifyComplexity(parsed.opSamples);
    const detectedSpaceComplexity =
      parsed.spaceSamples && parsed.spaceSamples.length >= 2
        ? classifySpaceComplexity(parsed.spaceSamples)
        : undefined;
    const outcome: ExecutionOutcome = {
      ...parsed,
      detectedComplexity: cls.complexity,
      detectedSpaceComplexity,
      fitConfidence: cls.confidence,
    };
    self.postMessage({ type: 'result', outcome });
  } catch (err) {
    const outcome: ExecutionOutcome = {
      allPassed: false,
      testResults: [],
      compileError: err instanceof Error ? err.message : 'Python worker failed.',
      opSamples: [],
      stdout: [],
    };
    self.postMessage({ type: 'result', outcome });
  }
};
