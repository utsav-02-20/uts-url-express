import bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/repositories/user.repo.js', () => ({
  create: vi.fn(),
  findByEmail: vi.fn(),
  findById: vi.fn(),
}));

vi.mock('../../src/repositories/token.repo.js', () => ({
  insert: vi.fn(),
  revokeIfActive: vi.fn(),
  revokeAll: vi.fn(),
}));

import * as tokenRepo from '../../src/repositories/token.repo.js';
import * as userRepo from '../../src/repositories/user.repo.js';
import * as authService from '../../src/services/auth.service.js';

describe('auth.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('register', () => {
    it('normalizes email and stores bcrypt password hash', async () => {
      userRepo.create.mockResolvedValueOnce({ id: 1, email: 'alice@example.com' });

      const user = await authService.register('  Alice@Example.com ', 'password123');

      expect(user).toEqual({ id: 1, email: 'alice@example.com' });
      const callArg = userRepo.create.mock.calls[0][0];
      expect(callArg.email).toBe('alice@example.com');
      expect(callArg.passwordHash).not.toBe('password123');
      expect(await bcrypt.compare('password123', callArg.passwordHash)).toBe(true);
    });

    it('throws 409 EMAIL_EXISTS on duplicate email', async () => {
      userRepo.create.mockRejectedValueOnce(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' }));

      await expect(authService.register('alice@example.com', 'password123')).rejects.toMatchObject({
        statusCode: 409,
        code: 'EMAIL_EXISTS',
      });
    });

    it('throws 400 VALIDATION_ERROR on short password or blank email', async () => {
      await expect(authService.register('', 'password123')).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
      await expect(authService.register('a@b.com', 'short')).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
    });
  });

  describe('login', () => {
    it('returns tokens and stores only SHA-256 hash of refresh token', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      userRepo.findByEmail.mockResolvedValueOnce({
        id: 7,
        email: 'alice@example.com',
        password_hash: passwordHash,
      });
      tokenRepo.insert.mockResolvedValueOnce({ id: 1 });

      const res = await authService.login('ALICE@example.com', 'password123');

      expect(res.user).toEqual({ id: 7, email: 'alice@example.com' });
      expect(authService.verifyAccess(res.accessToken)).toEqual({ sub: 7 });
      expect(authService.verifyRefresh(res.refreshToken)).toEqual({ sub: 7 });
      expect(tokenRepo.insert).toHaveBeenCalledTimes(1);
      const stored = tokenRepo.insert.mock.calls[0][0];
      expect(stored.tokenHash).toBe(authService.sha256(res.refreshToken));
      expect(stored.tokenHash).toHaveLength(64);
      expect(stored.tokenHash).not.toBe(res.refreshToken);
    });

    it('throws 401 INVALID_CREDENTIALS for unknown user or wrong password', async () => {
      userRepo.findByEmail.mockResolvedValueOnce(null);
      await expect(authService.login('nobody@example.com', 'password123')).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
      });

      const passwordHash = await bcrypt.hash('correct-password', 10);
      userRepo.findByEmail.mockResolvedValueOnce({
        id: 7,
        email: 'alice@example.com',
        password_hash: passwordHash,
      });
      await expect(authService.login('alice@example.com', 'wrong-password')).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
      });
    });
  });

  describe('refresh & logout', () => {
    it('rotates active refresh token', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      userRepo.findByEmail.mockResolvedValueOnce({
        id: 5,
        email: 'bob@example.com',
        password_hash: passwordHash,
      });
      tokenRepo.insert.mockResolvedValue({ id: 1 });
      const { refreshToken } = await authService.login('bob@example.com', 'password123');

      tokenRepo.revokeIfActive.mockResolvedValueOnce(true);
      const rotated = await authService.refresh(refreshToken);

      expect(tokenRepo.revokeIfActive).toHaveBeenCalledWith(authService.sha256(refreshToken));
      expect(tokenRepo.revokeAll).not.toHaveBeenCalled();
      expect(rotated.refreshToken).not.toBe(refreshToken);
      expect(authService.verifyAccess(rotated.accessToken)).toEqual({ sub: 5 });
    });

    it('revokes all user tokens and throws 401 TOKEN_REUSED when token is reused', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      userRepo.findByEmail.mockResolvedValueOnce({
        id: 5,
        email: 'bob@example.com',
        password_hash: passwordHash,
      });
      tokenRepo.insert.mockResolvedValue({ id: 1 });
      const { refreshToken } = await authService.login('bob@example.com', 'password123');

      tokenRepo.revokeIfActive.mockResolvedValueOnce(false);
      tokenRepo.revokeAll.mockResolvedValueOnce(2);

      await expect(authService.refresh(refreshToken)).rejects.toMatchObject({
        statusCode: 401,
        code: 'TOKEN_REUSED',
      });
      expect(tokenRepo.revokeAll).toHaveBeenCalledWith(5);
    });

    it('rejects missing or malformed refresh token with 401 UNAUTHORIZED', async () => {
      await expect(authService.refresh(undefined)).rejects.toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
      });
      await expect(authService.refresh('not.a.jwt')).rejects.toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
      });
    });

    it('logout revokes token hash and ignores missing tokens', async () => {
      await authService.logout(undefined);
      expect(tokenRepo.revokeIfActive).not.toHaveBeenCalled();

      tokenRepo.revokeIfActive.mockResolvedValueOnce(true);
      await authService.logout('some-token');
      expect(tokenRepo.revokeIfActive).toHaveBeenCalledWith(authService.sha256('some-token'));
    });
  });
});
