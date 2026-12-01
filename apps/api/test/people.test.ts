import { describe, expect, it, vi } from 'vitest';
import { ConflictException, ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { BootstrapCsrfGuard } from '../src/auth/auth.guards.js';
import { AuthService } from '../src/auth/auth.service.js';
import { assertEditableMember, assertManagedRole, assertManagerActor, assertRoleChange, isUsableSetupToken, managedPermissions } from '../src/people/people.policy.js';

describe('People & Access security boundaries', () => {
  it('excludes manager/platform/family escalation and requires an actual manager actor', () => {
    for (const role of ['manager', 'super_admin', 'family_member']) expect(() => assertManagedRole(role)).toThrow(ForbiddenException);
    expect(() => assertManagerActor(['owner'])).toThrow(ForbiddenException);
    expect(() => assertManagerActor(['manager'])).not.toThrow();
    expect(managedPermissions.vendor).not.toContain('work_order.read');
  });
  it('protects managers and self, and cannot reactivate an ended membership', () => {
    expect(() => assertEditableMember('self', 'self', ['owner'], 'active')).toThrow(ForbiddenException);
    expect(() => assertEditableMember('other', 'self', ['owner', 'manager'], 'active')).toThrow(ForbiddenException);
    expect(() => assertEditableMember('other', 'self', ['owner'], 'ended')).toThrow(ConflictException);
    expect(() => assertEditableMember('other', 'self', ['tenant'], 'suspended')).not.toThrow();
  });
  it('keeps ownership transfers out of ordinary account edits', () => {
    expect(() => assertRoleChange('owner', 'tenant', 'unit-a', 'unit-a')).toThrow(ConflictException);
    expect(() => assertRoleChange('tenant', 'owner', 'unit-a', 'unit-a')).toThrow(ConflictException);
    expect(() => assertRoleChange('owner', 'owner', 'unit-a', 'unit-b')).toThrow(ConflictException);
    expect(() => assertRoleChange('owner', 'owner', 'unit-a', 'unit-a')).not.toThrow();
  });
  it('rejects expired, used and inactive-account setup tokens', () => {
    const now = new Date('2026-12-01T00:00:00Z'); const expires = new Date(now.getTime() + 1000);
    expect(isUsableSetupToken(expires, null, 'active', 'active', now)).toBe(true);
    expect(isUsableSetupToken(now, null, 'active', 'active', now)).toBe(false);
    expect(isUsableSetupToken(expires, now, 'active', 'active', now)).toBe(false);
    for (const status of ['suspended', 'ended']) expect(isUsableSetupToken(expires, null, status, 'active', now)).toBe(false);
    expect(isUsableSetupToken(expires, null, 'active', 'suspended', now)).toBe(false);
  });
  it('uses bootstrap CSRF even when a logged-in browser has a session cookie', async () => {
    const auth = { validateCsrf: vi.fn().mockResolvedValue(undefined) };
    const guard = new BootstrapCsrfGuard(auth as never);
    const request = { headers: { cookie: 'socsync_session=existing-session; socsync_csrf_session=bootstrap', 'x-csrf-token': 'bootstrap-token', origin: 'http://localhost:3000' } };
    const context = { switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(auth.validateCsrf).toHaveBeenCalledWith('bootstrap', 'bootstrap-token', false);
    request.headers.origin = 'https://untrusted.invalid';
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('permanently rejects a session issued before a membership version change', async () => {
    const record = { userId: 'u', membershipId: 'm', societyId: 's', authVersion: 1, csrfToken: 'csrf', expiresAt: new Date(Date.now() + 60_000).toISOString() };
    const chain = { innerJoin: vi.fn(), where: vi.fn(), limit: vi.fn().mockResolvedValue([{ authVersion: 2 }]) };
    chain.innerJoin.mockReturnValue(chain); chain.where.mockReturnValue(chain);
    const db = { select: () => ({ from: () => chain }) };
    const valkey = { get: vi.fn().mockResolvedValue(JSON.stringify(record)), del: vi.fn() };
    const auth = new AuthService(db as never, valkey as never, {} as never);
    await expect(auth.authenticate('old-session')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(valkey.del).toHaveBeenCalledOnce();
  });
});
