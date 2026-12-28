import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../../src/schemas/auth.schema.js';
import { createUrlSchema } from '../../src/schemas/url.schema.js';

describe('Zod schemas', () => {
  describe('createUrlSchema', () => {
    it('accepts valid http and https URLs and optional ISO datetime', () => {
      expect(createUrlSchema.parse({ longUrl: '  https://example.com/path  ' })).toEqual({
        longUrl: 'https://example.com/path',
      });
      expect(
        createUrlSchema.parse({
          longUrl: 'http://example.com',
          expiresAt: '2030-01-01T00:00:00.000Z',
        }),
      ).toEqual({
        longUrl: 'http://example.com',
        expiresAt: '2030-01-01T00:00:00.000Z',
      });
    });

    it('rejects non-http(s) protocols', () => {
      expect(createUrlSchema.safeParse({ longUrl: 'javascript:alert(1)' }).success).toBe(false);
      expect(createUrlSchema.safeParse({ longUrl: 'ftp://example.com/file' }).success).toBe(false);
      expect(createUrlSchema.safeParse({ longUrl: 'data:text/html,<h1>hi</h1>' }).success).toBe(false);
    });

    it('rejects URLs longer than 2048 characters', () => {
      const tooLong = `https://example.com/${'a'.repeat(2040)}`;
      expect(tooLong.length).toBeGreaterThan(2048);
      expect(createUrlSchema.safeParse({ longUrl: tooLong }).success).toBe(false);
    });

    it('rejects invalid expiresAt format', () => {
      expect(
        createUrlSchema.safeParse({ longUrl: 'https://example.com', expiresAt: '2030-01-01' }).success,
      ).toBe(false);
      expect(
        createUrlSchema.safeParse({ longUrl: 'https://example.com', expiresAt: 'not-a-date' }).success,
      ).toBe(false);
    });
  });

  describe('auth schemas', () => {
    it('normalizes email in registerSchema and enforces password bounds', () => {
      expect(
        registerSchema.parse({ email: '  Alice@Example.COM ', password: 'password123' }),
      ).toEqual({
        email: 'alice@example.com',
        password: 'password123',
      });
      expect(registerSchema.safeParse({ email: 'not-an-email', password: 'password123' }).success).toBe(false);
      expect(registerSchema.safeParse({ email: 'a@b.com', password: 'short' }).success).toBe(false);
    });

    it('normalizes email in loginSchema and requires password', () => {
      expect(loginSchema.parse({ email: 'BOB@Example.com', password: 'x' })).toEqual({
        email: 'bob@example.com',
        password: 'x',
      });
      expect(loginSchema.safeParse({ email: 'bob@example.com', password: '' }).success).toBe(false);
    });
  });
});
