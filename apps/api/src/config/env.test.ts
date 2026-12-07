import { describe, expect, it } from 'vitest';
import { parseEnv } from './env.js';

describe('parseEnv', () => {
  it('splits the allowed origins', () => {
    const env = parseEnv({ ...process.env, WEB_ORIGINS: 'http://a.test, http://b.test' });
    expect(env.WEB_ORIGINS).toEqual(['http://a.test', 'http://b.test']);
  });

  it('names the bad variable without printing its value', () => {
    const bad = () => parseEnv({ ...process.env, DATABASE_URL: 'hunter2' });
    expect(bad).toThrow(/DATABASE_URL/);
    expect(bad).not.toThrow(/hunter2/);
  });
});
