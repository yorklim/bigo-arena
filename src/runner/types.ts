import type { ExecutionOutcome, Problem } from '../domain/types.ts';

export interface CodeRunner {
  run(
    code: string,
    problem: Problem,
    onStatus?: (message: string) => void
  ): Promise<ExecutionOutcome>;
}
