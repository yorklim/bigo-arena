import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

for (const file of ['e2e-test.db', 'e2e-test.db-shm', 'e2e-test.db-wal']) {
  rmSync(resolve(process.cwd(), file), { force: true });
}

const child = spawn(
  process.execPath,
  ['./node_modules/next/dist/bin/next', 'dev', '--port', '3005', '--hostname', '127.0.0.1'],
  {
    stdio: 'inherit',
    env: process.env,
  }
);

const forwardSignal = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on('SIGINT', () => forwardSignal('SIGINT'));
process.on('SIGTERM', () => forwardSignal('SIGTERM'));

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
