import { describe, expect, it } from 'vitest';
import { makeCode } from '../../src/utils/code.js';

describe('makeCode', () => {
  it('generates a 7-character base62 code by default', () => {
    const code = makeCode();
    expect(code).toMatch(/^[0-9A-Za-z]{7}$/);
  });

  it('respects a custom length', () => {
    expect(makeCode(10)).toMatch(/^[0-9A-Za-z]{10}$/);
  });

  it('generates distinct codes across a sample', () => {
    const codes = new Set(Array.from({ length: 500 }, () => makeCode()));
    expect(codes.size).toBe(500);
  });
});
