import { describe, expect, it } from 'vitest';
import { cn } from './cn.js';

describe('cn', () => {
  it('joins truthy class names and skips falsy values', () => {
    expect(cn('ui-btn', false && 'hidden', null, undefined, '', 'ui-btn-primary')).toBe(
      'ui-btn ui-btn-primary',
    );
  });
});
