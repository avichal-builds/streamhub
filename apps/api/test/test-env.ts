import { loadEnvFile } from '../src/config/env.js';

/** Points the app at the test database. Refuses to run against anything else. */
export function useTestEnv(): void {
  loadEnvFile();
  const url = process.env.DATABASE_URL_TEST;
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('DATABASE_URL_TEST must point to a database whose name ends in "_test"');
  }
  process.env.DATABASE_URL = url;
  process.env.NODE_ENV = 'test';
  process.env.LOG_LEVEL = 'silent';
}
