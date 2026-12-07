import { describe, expect, it } from 'vitest';
import { hasRole } from './constants.js';

describe('hasRole', () => {
  it('allows equal or higher roles', () => {
    expect(hasRole('admin', 'moderator')).toBe(true);
    expect(hasRole('creator', 'creator')).toBe(true);
  });

  it('rejects lower roles', () => {
    expect(hasRole('user', 'creator')).toBe(false);
    expect(hasRole('moderator', 'admin')).toBe(false);
  });
});
