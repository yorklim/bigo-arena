import type { ExecutionOutcome, Problem } from '../domain/types.ts';
import type { CodeRunner } from './types.ts';

let cachedWorker: Worker | null = null;

export const pythonRunner: CodeRunner = {
  run(
    code: string,
    problem: Problem,
    onStatus?: (message: string) => void
  ): Promise<ExecutionOutcome> {
    onStatus?.('Preparing Python WebAssembly sandbox...');

    return new Promise((resolve) => {
      if (!cachedWorker) {
        cachedWorker = new Worker(new URL('./pythonWorker.ts', import.meta.url), {
          type: 'module',
        });
      }
      const worker = cachedWorker;

      let timer = window.setTimeout(() => {
        worker.terminate();
        cachedWorker = null;
        resolve({
          allPassed: false,
          testResults: [],
          timedOut: true,
          opSamples: [],
          stdout: [],
        });
      }, 25000);

      worker.onmessage = (
        event: MessageEvent<
          | { type: 'status'; status: string }
          | { type: 'result'; outcome: ExecutionOutcome }
        >
      ) => {
        const msg = event.data;
        if (msg.type === 'status') {
          onStatus?.(msg.status);
          if (msg.status.startsWith('Running tests')) {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
              worker.terminate();
              cachedWorker = null;
              resolve({
                allPassed: false,
                testResults: [],
                timedOut: true,
                opSamples: [],
                stdout: [],
              });
            }, 6000);
          }
          return;
        }
        window.clearTimeout(timer);
        resolve(msg.outcome);
      };

      worker.onerror = (err) => {
        window.clearTimeout(timer);
        worker.terminate();
        cachedWorker = null;
        resolve({
          allPassed: false,
          testResults: [],
          compileError: err.message || 'Python worker error.',
          opSamples: [],
          stdout: [],
        });
      };

      worker.postMessage({ code, problem });
    });
  },
};
