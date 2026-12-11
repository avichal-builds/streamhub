import { describe, expect, it } from 'vitest';
import { AUTHOR } from './author';

describe('AUTHOR links', () => {
  it('uses https and the right hosts', () => {
    expect(new URL(AUTHOR.linkedin).protocol).toBe('https:');
    expect(new URL(AUTHOR.linkedin).hostname).toBe('www.linkedin.com');
    // An empty portfolio hides its button; a filled one must be https.
    if (AUTHOR.portfolio) expect(new URL(AUTHOR.portfolio).protocol).toBe('https:');
  });
});
