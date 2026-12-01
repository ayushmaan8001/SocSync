import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, count, desc, eq, isNull, ne, sql } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DRIZZLE_DB } from '../database/database.module.js';
import * as s from '../database/schema/index.js';
import type { AuthorizationPrincipal } from '../auth/auth.schemas.js';
import { hashPassword } from '../auth/password-hasher.js';
import { assertEditableMember, assertManagedRole, assertManagerActor, assertRoleChange, isUsableSetupToken, managedPermissions, managedRoles, type ManagedRole } from './people.policy.js';

type Database = NodePgDatabase<typeof s>;
type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];
export type PersonInput = { displayName: string; email: string; phoneNumber?: string | undefined; role: ManagedRole; unitId?: string | undefined };
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class PeopleService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async list(principal: AuthorizationPrincipal, limit: number, offset: number) {
    assertManagerActor(principal.roleCodes);
    const rows = await this.db.select({ id: s.societyMemberships.id, userId: s.users.id, displayName: s.users.displayName, email: s.users.email,
      phoneNumber: s.users.phoneNumber, status: s.societyMemberships.status, role: s.societyMemberships.memberType, passwordSetupRequired: s.users.passwordSetupRequired,
    }).from(s.societyMemberships).innerJoin(s.users, eq(s.users.id, s.societyMemberships.userId))
      .where(and(eq(s.societyMemberships.societyId, principal.societyId), ne(s.societyMemberships.memberType, 'family_member')))
      .orderBy(desc(s.societyMemberships.createdAt), s.societyMemberships.id).limit(limit).offset(offset);
    const items = await Promise.all(rows.map(async (person) => {
      const [unit] = await this.db.select({ unitId: s.units.id, unitLabel: s.units.unitNumber, towerName: s.towers.name }).from(s.unitOccupancies)
        .innerJoin(s.units, and(eq(s.units.societyId, s.unitOccupancies.societyId), eq(s.units.id, s.unitOccupancies.unitId)))
        .innerJoin(s.towers, and(eq(s.towers.societyId, s.units.societyId), eq(s.towers.id, s.units.towerId)))
        .where(and(eq(s.unitOccupancies.societyId, principal.societyId), eq(s.unitOccupancies.membershipId, person.id), eq(s.unitOccupancies.status, 'active'))).limit(1);
      return { ...person, unitId: unit?.unitId ?? null, unitLabel: unit ? `${unit.towerName} / ${unit.unitLabel}` : null };
    }));
    const [total] = await this.db.select({ value: count() }).from(s.societyMemberships).where(and(eq(s.societyMemberships.societyId, principal.societyId), ne(s.societyMemberships.memberType, 'family_member')));
    return { items, total: total?.value ?? 0, limit, offset };
  }

  async create(principal: AuthorizationPrincipal, input: PersonInput) {
    assertManagerActor(principal.roleCodes); assertManagedRole(input.role);
    const passwordHash = await hashPassword(randomBytes(32).toString('base64url'));
    try {
      return await this.db.transaction(async (tx) => {
        await this.validateUnit(tx, principal.societyId, input.role, input.unitId);
        const [user] = await tx.insert(s.users).values({ displayName: input.displayName, email: input.email, phoneNumber: input.phoneNumber, passwordHash, passwordSetupRequired: true }).returning();
        const [member] = await tx.insert(s.societyMemberships).values({ societyId: principal.societyId, userId: user!.id, memberType: input.role }).returning();
        await this.assignRole(tx, principal.societyId, member!.id, input.role);
        await this.setUnit(tx, principal.societyId, member!.id, input.role, input.unitId);
        const token = await this.issueToken(tx, principal.societyId, member!.id);
        await this.audit(tx, principal, 'people.created', member!.id, { role: input.role, unitId: input.unitId ?? null });
        return { person: { id: member!.id, userId: user!.id, displayName: user!.displayName, email: user!.email, phoneNumber: user!.phoneNumber, status: member!.status, role: input.role, unitId: input.unitId ?? null, passwordSetupRequired: true }, ...token };
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('An account cannot be created with these details. Use a different email or contact the platform administrator.');
      throw error;
    }
  }

  async update(principal: AuthorizationPrincipal, id: string, input: { role: ManagedRole; unitId?: string | undefined }) {
    assertManagerActor(principal.roleCodes);
    return this.db.transaction(async (tx) => {
      const member = await this.editable(tx, principal, id);
      const occupancies = await tx.select().from(s.unitOccupancies).where(and(eq(s.unitOccupancies.societyId, principal.societyId), eq(s.unitOccupancies.membershipId, id), eq(s.unitOccupancies.status, 'active')));
      if (occupancies.length > 1) throw new ConflictException('Multiple unit relationships must be managed through the occupancy process');
      assertRoleChange(member.memberType, input.role, occupancies[0]?.unitId, input.unitId);
      await this.validateUnit(tx, principal.societyId, input.role, input.unitId);
      await this.assignRole(tx, principal.societyId, id, input.role);
      await this.setUnit(tx, principal.societyId, id, input.role, input.unitId);
      await tx.update(s.societyMemberships).set({ memberType: input.role, authVersion: sql`${s.societyMemberships.authVersion} + 1` }).where(eq(s.societyMemberships.id, id));
      await this.audit(tx, principal, 'people.role_updated', id, { fromRole: member.memberType, fromUnitId: occupancies[0]?.unitId ?? null, role: input.role, unitId: input.unitId ?? null });
      return { id, role: input.role };
    });
  }

  async access(principal: AuthorizationPrincipal, id: string, status: 'active' | 'suspended' | 'ended') {
    assertManagerActor(principal.roleCodes);
    return this.db.transaction(async (tx) => {
      const member = await this.editable(tx, principal, id);
      if (member.status === status) return { id, status };
      await tx.update(s.societyMemberships).set({ status, authVersion: sql`${s.societyMemberships.authVersion} + 1` }).where(eq(s.societyMemberships.id, id));
      await tx.update(s.accountSetupTokens).set({ consumedAt: new Date() }).where(and(eq(s.accountSetupTokens.societyId, principal.societyId), eq(s.accountSetupTokens.membershipId, id), isNull(s.accountSetupTokens.consumedAt)));
      await this.audit(tx, principal, `people.${status === 'active' ? 'reactivated' : status === 'ended' ? 'access_removed' : 'suspended'}`, id, { previousStatus: member.status });
      return { id, status };
    });
  }

  async setupLink(principal: AuthorizationPrincipal, id: string) {
    assertManagerActor(principal.roleCodes);
    return this.db.transaction(async (tx) => {
      const member = await this.editable(tx, principal, id);
      if (member.status !== 'active') throw new ConflictException('Reactivate the person before issuing a setup link');
      await this.assertSingleSociety(tx, member.userId, principal.societyId);
      await tx.update(s.users).set({ passwordSetupRequired: true }).where(eq(s.users.id, member.userId));
      await tx.update(s.societyMemberships).set({ authVersion: sql`${s.societyMemberships.authVersion} + 1` }).where(eq(s.societyMemberships.id, id));
      const token = await this.issueToken(tx, principal.societyId, id);
      await this.audit(tx, principal, 'people.setup_link_issued', id);
      return token;
    });
  }

  async completeSetup(token: string, password: string) {
    // Look up the random token before hashing; bogus requests do not invoke Argon2.
    const [candidate] = await this.db.select().from(s.accountSetupTokens).where(eq(s.accountSetupTokens.tokenHash, digest(token))).limit(1);
    if (!candidate || candidate.consumedAt || candidate.expiresAt <= new Date()) throw new BadRequestException('This setup link is invalid or expired');
    const passwordHash = await hashPassword(password);
    return this.db.transaction(async (tx) => {
      // Every account mutation locks membership before its tokens: avoids consume/reissue deadlocks.
      const [member] = await tx.select().from(s.societyMemberships).where(and(eq(s.societyMemberships.id, candidate.membershipId), eq(s.societyMemberships.societyId, candidate.societyId))).for('update');
      const [current] = await tx.select().from(s.accountSetupTokens).where(eq(s.accountSetupTokens.id, candidate.id)).for('update');
      const [user] = member ? await tx.select().from(s.users).where(eq(s.users.id, member.userId)).for('update') : [];
      const [society] = await tx.select().from(s.societies).where(eq(s.societies.id, candidate.societyId));
      if (!member || !user || !current || society?.status !== 'active' || !isUsableSetupToken(current.expiresAt, current.consumedAt, member.status, user.status)) throw new BadRequestException('This setup link is invalid or expired');
      await this.assertSingleSociety(tx, member.userId, member.societyId);
      await tx.update(s.users).set({ passwordHash, passwordSetupRequired: false }).where(eq(s.users.id, member.userId));
      await tx.update(s.societyMemberships).set({ authVersion: sql`${s.societyMemberships.authVersion} + 1` }).where(eq(s.societyMemberships.id, member.id));
      await tx.update(s.accountSetupTokens).set({ consumedAt: new Date() }).where(and(eq(s.accountSetupTokens.societyId, member.societyId), eq(s.accountSetupTokens.membershipId, member.id), isNull(s.accountSetupTokens.consumedAt)));
      await tx.insert(s.auditRecords).values({ societyId: member.societyId, actorMembershipId: member.id, action: 'people.password_set', resourceType: 'membership', resourceId: member.id, metadata: {} });
      return { status: 'password_set' as const };
    });
  }

  async activity(principal: AuthorizationPrincipal) {
    assertManagerActor(principal.roleCodes);
    const items = await this.db.select({ id: s.auditRecords.id, action: s.auditRecords.action, createdAt: s.auditRecords.createdAt, subjectId: s.auditRecords.resourceId, actorLabel: s.users.displayName }).from(s.auditRecords)
      .innerJoin(s.societyMemberships, and(eq(s.societyMemberships.societyId, s.auditRecords.societyId), eq(s.societyMemberships.id, s.auditRecords.actorMembershipId)))
      .innerJoin(s.users, eq(s.users.id, s.societyMemberships.userId))
      .where(and(eq(s.auditRecords.societyId, principal.societyId), sql`${s.auditRecords.action} like 'people.%'`)).orderBy(desc(s.auditRecords.createdAt)).limit(50);
    return { items };
  }

  private async editable(tx: Tx, principal: AuthorizationPrincipal, id: string) {
    const [member] = await tx.select().from(s.societyMemberships).where(and(eq(s.societyMemberships.societyId, principal.societyId), eq(s.societyMemberships.id, id))).for('update');
    if (!member) throw new NotFoundException('Person not found in this society');
    const assignments = await tx.select({ code: s.societyRoles.code }).from(s.membershipRoleAssignments).innerJoin(s.societyRoles, and(eq(s.societyRoles.societyId, s.membershipRoleAssignments.societyId), eq(s.societyRoles.id, s.membershipRoleAssignments.roleId))).where(and(eq(s.membershipRoleAssignments.societyId, principal.societyId), eq(s.membershipRoleAssignments.membershipId, id), eq(s.membershipRoleAssignments.status, 'active')));
    assertEditableMember(id, principal.membershipId, [member.memberType, ...assignments.map((a) => a.code)], member.status);
    return member;
  }

  private async assertSingleSociety(tx: Tx, userId: string, societyId: string) {
    const others = await tx.select({ id: s.societyMemberships.id }).from(s.societyMemberships).where(and(eq(s.societyMemberships.userId, userId), ne(s.societyMemberships.societyId, societyId))).limit(1);
    if (others.length) throw new ForbiddenException('Password setup for shared accounts requires the platform administrator');
  }

  private async validateUnit(tx: Tx, societyId: string, role: ManagedRole, unitId?: string) {
    if (role === 'owner' || role === 'tenant') {
      if (!unitId) throw new BadRequestException('Choose a unit for an owner or tenant');
    } else if (unitId) throw new BadRequestException('Only owner and tenant roles can have a residential unit');
    if (!unitId) return;
    const [unit] = await tx.select({ id: s.units.id }).from(s.units).where(and(eq(s.units.societyId, societyId), eq(s.units.id, unitId)));
    if (!unit) throw new BadRequestException('Unit not found in this society');
  }

  private async setUnit(tx: Tx, societyId: string, membershipId: string, role: ManagedRole, unitId?: string) {
    if (role === 'owner') {
      if (unitId) await tx.insert(s.unitOccupancies).values({ societyId, membershipId, unitId, relationship: 'owner' }).onConflictDoNothing();
      return;
    }
    await tx.update(s.unitOccupancies).set({ status: 'ended', validUntil: new Date() }).where(and(eq(s.unitOccupancies.societyId, societyId), eq(s.unitOccupancies.membershipId, membershipId), eq(s.unitOccupancies.relationship, 'tenant'), eq(s.unitOccupancies.status, 'active')));
    if (role === 'tenant' && unitId) await tx.insert(s.unitOccupancies).values({ societyId, membershipId, unitId, relationship: 'tenant' }).onConflictDoUpdate({ target: [s.unitOccupancies.societyId, s.unitOccupancies.unitId, s.unitOccupancies.membershipId], set: { status: 'active', relationship: 'tenant', validFrom: new Date(), validUntil: null } });
  }

  private async assignRole(tx: Tx, societyId: string, membershipId: string, role: ManagedRole) {
    const spec = managedRoles.find((item) => item.code === role)!;
    const [entry] = await tx.insert(s.societyRoles).values({ societyId, code: role, name: spec.name }).onConflictDoUpdate({ target: [s.societyRoles.societyId, s.societyRoles.code], set: { name: spec.name } }).returning({ id: s.societyRoles.id });
    await tx.insert(s.rolePermissions).values(managedPermissions[role].map((permissionCode) => ({ societyId, roleId: entry!.id, permissionCode }))).onConflictDoNothing();
    await tx.update(s.membershipRoleAssignments).set({ status: 'revoked' }).where(and(eq(s.membershipRoleAssignments.societyId, societyId), eq(s.membershipRoleAssignments.membershipId, membershipId)));
    await tx.insert(s.membershipRoleAssignments).values({ societyId, membershipId, roleId: entry!.id }).onConflictDoUpdate({ target: [s.membershipRoleAssignments.societyId, s.membershipRoleAssignments.membershipId, s.membershipRoleAssignments.roleId], set: { status: 'active' } });
  }

  private async issueToken(tx: Tx, societyId: string, membershipId: string) {
    await tx.update(s.accountSetupTokens).set({ consumedAt: new Date() }).where(and(eq(s.accountSetupTokens.societyId, societyId), eq(s.accountSetupTokens.membershipId, membershipId), isNull(s.accountSetupTokens.consumedAt)));
    const setupToken = randomBytes(32).toString('base64url'); const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await tx.insert(s.accountSetupTokens).values({ societyId, membershipId, tokenHash: digest(setupToken), expiresAt });
    return { setupToken, expiresAt };
  }

  private audit(tx: Tx, principal: AuthorizationPrincipal, action: string, id: string, metadata: Record<string, unknown> = {}) {
    return tx.insert(s.auditRecords).values({ societyId: principal.societyId, actorMembershipId: principal.membershipId, action, resourceType: 'membership', resourceId: id, metadata });
  }
}
function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  if ('code' in error && error.code === '23505') return true;
  return 'cause' in error && isUniqueViolation(error.cause);
}
