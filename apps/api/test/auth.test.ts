import { describe, expect, it, vi } from 'vitest';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedRequest, PermissionGuard } from '../src/auth/auth.guards.js';
import { hashPassword, verifyPassword } from '../src/auth/password-hasher.js';
import { demoRolePermissions } from '../src/auth/role-permissions.js';
import { assertSocietyScope } from '../src/auth/tenant-scope.js';
import { codeForStatus } from '../src/common/api-exception.filter.js';

describe('authentication security foundation', () => {
  it('hashes passwords with Argon2id and verifies only the matching password', async () => {
    const encoded = await hashPassword('synthetic-demo-password-123');

    expect(encoded.startsWith('$argon2id$')).toBe(true);
    await expect(verifyPassword(encoded, 'synthetic-demo-password-123')).resolves.toBe(true);
    await expect(verifyPassword(encoded, 'different-password')).resolves.toBe(false);
  });

  it('does not grant owner permissions reserved for the manager role', () => {
    expect(demoRolePermissions.owner).toContain('household.member.add');
    expect(demoRolePermissions.owner).not.toContain('society.structure.manage');
    expect(demoRolePermissions.owner).not.toContain('complaint.manage');
  });

  it('denies an attempt to cross into a different society context', () => {
    const principal = {
      userId: 'user-a', membershipId: 'member-a', societyId: 'society-a',
      displayName: 'Demo Owner', email: 'owner@example.test', societyName: 'Synthetic Society',
      roleCodes: ['owner'], csrfToken: 'csrf', expiresAt: new Date(Date.now() + 60_000).toISOString(),
    };
    expect(() => assertSocietyScope(principal, 'society-b')).toThrow(ForbiddenException);
    expect(() => assertSocietyScope(principal, 'society-a')).not.toThrow();
  });

  it('maps common API failure statuses to stable error codes', () => {
    expect(codeForStatus(401)).toBe('AUTHENTICATION_REQUIRED');
    expect(codeForStatus(403)).toBe('PERMISSION_DENIED');
    expect(codeForStatus(409)).toBe('CONFLICT');
    expect(codeForStatus(500)).toBe('REQUEST_FAILED');
  });

  it('denies a protected operation when the active membership lacks its permission', async () => {
    const principal = {
      userId: 'user-a',
      membershipId: 'member-a',
      societyId: 'society-a',
      displayName: 'Demo Owner',
      email: 'owner@example.test',
      societyName: 'Synthetic Society',
      roleCodes: ['owner'],
      csrfToken: 'csrf',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    };
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue('society.structure.manage') };
    const auth = { hasPermission: vi.fn().mockResolvedValue(false) };
    const guard = new PermissionGuard(reflector as unknown as Reflector, auth as never);
    const request = { principal } as unknown as AuthenticatedRequest;
    const context = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
    expect(auth.hasPermission).toHaveBeenCalledWith(principal, 'society.structure.manage');
  });
});
