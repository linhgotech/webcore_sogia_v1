import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  isAdminRole,
  signAuthJwt,
  verifyAuthJwt,
  verifyPassword,
} from './auth.service';
import { buildPaginationMeta, parsePagination } from '../../common/pagination';

describe('Auth & RBAC Security Helpers', () => {
  it('hashes and verifies passwords with per-user salt using scrypt', () => {
    const hashA = hashPassword('SoGiaSecure#2026');
    const hashB = hashPassword('SoGiaSecure#2026');

    expect(hashA).not.toBe(hashB);
    expect(verifyPassword('SoGiaSecure#2026', hashA)).toBe(true);
    expect(verifyPassword('WrongPassword', hashA)).toBe(false);
  });

  it('signs and verifies HMAC-SHA256 JWT tokens and rejects tampered tokens', () => {
    const secret = 'test-secret-for-so-gia-unit-suite-01';
    const token = signAuthJwt(
      {
        sub: 'user-uuid-1',
        email: 'admin@sogia.vn',
        fullName: 'Root Admin',
        role: 'SUPER_ADMIN',
        orgId: 'org-uuid-1',
      },
      3600,
      secret
    );

    const decoded = verifyAuthJwt(token, secret);
    expect(decoded).not.toBeNull();
    expect(decoded?.email).toBe('admin@sogia.vn');
    expect(decoded?.role).toBe('SUPER_ADMIN');

    const tampered = `${token.slice(0, -4)}zzzz`;
    expect(verifyAuthJwt(tampered, secret)).toBeNull();
    expect(verifyAuthJwt(token, 'different-secret-key-should-fail')).toBeNull();
  });

  it('grants admin privileges only to SUPER_ADMIN and AGENCY_ADMIN', () => {
    expect(isAdminRole('SUPER_ADMIN')).toBe(true);
    expect(isAdminRole('AGENCY_ADMIN')).toBe(true);
    expect(isAdminRole('CLIENT_OWNER')).toBe(false);
    expect(isAdminRole('CLIENT_IT')).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
  });

  it('enforces allowed page sizes 5, 10, 20, 50 cleanly', () => {
    expect(parsePagination('2', '20')).toEqual({ page: 2, limit: 20, skip: 20 });
    expect(parsePagination('1', '50')).toEqual({ page: 1, limit: 50, skip: 0 });
    expect(parsePagination('0', '999', 10)).toEqual({ page: 1, limit: 10, skip: 0 });
    expect(buildPaginationMeta(3, 5, 12)).toEqual({
      page: 3,
      limit: 5,
      totalItems: 12,
      totalPages: 3,
    });
  });
});
