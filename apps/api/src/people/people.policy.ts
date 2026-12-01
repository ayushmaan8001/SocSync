import { ForbiddenException, ConflictException } from '@nestjs/common';
import { demoRolePermissions } from '../auth/role-permissions.js';

export const managedRoles = [
  { code: 'owner', name: 'Owner' }, { code: 'tenant', name: 'Tenant' },
  { code: 'security_guard', name: 'Security Guard' }, { code: 'security_supervisor', name: 'Security Supervisor' },
  { code: 'treasurer', name: 'Treasurer / Accountant' }, { code: 'maintenance_manager', name: 'Maintenance Manager' },
  { code: 'committee_member', name: 'Committee Member' }, { code: 'vendor', name: 'Vendor / Contractor' },
] as const;
export type ManagedRole = typeof managedRoles[number]['code'];
export const managedPermissions: Record<ManagedRole, readonly string[]> = {
  owner: demoRolePermissions.owner, tenant: demoRolePermissions.tenant,
  security_guard: demoRolePermissions.security_guard, security_supervisor: demoRolePermissions.security_guard,
  treasurer: demoRolePermissions.treasurer, maintenance_manager: demoRolePermissions.maintenance_manager,
  committee_member: ['society.read', 'announcement.read', 'complaint.read', 'work_order.read', 'finance.summary.read', 'amenity.read'],
  vendor: ['society.read', 'announcement.read'],
};
export function assertManagedRole(role: string): asserts role is ManagedRole {
  if (!managedRoles.some((item) => item.code === role)) throw new ForbiddenException('This role cannot be assigned through People & Access');
}
export function assertManagerActor(roles: string[]): void {
  if (!roles.includes('manager')) throw new ForbiddenException('Only society managers can manage people');
}
export function assertEditableMember(targetId: string, actorId: string, roles: string[], status: string): void {
  if (targetId === actorId || roles.some((role) => !managedRoles.some((item) => item.code === role))) {
    throw new ForbiddenException('Manager, platform and family accounts cannot be managed here');
  }
  if (status === 'ended') throw new ConflictException('Society access has ended; this membership cannot be reactivated');
}
export function assertRoleChange(current: string, next: string, oldUnit: string | undefined, newUnit: string | undefined): void {
  assertManagedRole(next);
  if (current === 'owner' || next === 'owner') {
    if (current !== next || oldUnit !== newUnit) throw new ConflictException('Property ownership changes require a separate ownership process');
  }
}
export function isUsableSetupToken(expiresAt: Date, consumedAt: Date | null, membershipStatus: string, userStatus: string, now = new Date()): boolean {
  return !consumedAt && expiresAt.getTime() > now.getTime() && membershipStatus === 'active' && userStatus === 'active';
}
