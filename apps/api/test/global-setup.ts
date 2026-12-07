import { execFileSync } from 'node:child_process';
import { useTestEnv } from './test-env.js';

/** Brings the test database up to date before any test runs. */
export default function setup(): void {
  useTestEnv();
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    stdio: 'pipe',
    env: process.env,
  });
}
