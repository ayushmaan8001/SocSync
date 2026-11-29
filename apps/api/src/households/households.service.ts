import { createHash } from 'node:crypto';
import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { AuthorizationPrincipal } from '../auth/auth.schemas.js';
import { DRIZZLE_DB } from '../database/database.module.js';
import * as schema from '../database/schema/index.js';

type Database = NodePgDatabase<typeof schema>;
type NewHouseholdMember = { name: string; relationship: string };
type IdempotentMember = {
  id: string;
  unitId: string;
  name: string;
  relationship: string;
  requestHash: string | null;
  createdAt: Date;
};

export function householdRequestHash(unitId: string, input: NewHouseholdMember): string {
  return createHash('sha256').update(JSON.stringify({ unitId, name: input.name, relationship: input.relationship })).digest('hex');
}

@Injectable()
export class HouseholdsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async list(principal: AuthorizationPrincipal, options: { unitId?: string | undefined; limit: number; offset: number }) {
    const isManager = principal.roleCodes.includes('manager');
    let permittedUnitIds: string[] | null = null;
    if (!isManager) {
      const occupancies = await this.db.select({ unitId: schema.unitOccupancies.unitId })
        .from(schema.unitOccupancies)
        .where(and(
          eq(schema.unitOccupancies.societyId, principal.societyId),
          eq(schema.unitOccupancies.membershipId, principal.membershipId),
          eq(schema.unitOccupancies.status, 'active'),
        ));
      permittedUnitIds = occupancies.map(({ unitId }) => unitId);
      if (!permittedUnitIds.length) return { items: [], limit: options.limit, offset: options.offset, hasMore: false };
    }

    if (options.unitId && permittedUnitIds && !permittedUnitIds.includes(options.unitId)) {
      throw new ForbiddenException('Unit access denied');
    }
    const unitFilter = options.unitId ? [options.unitId] : permittedUnitIds;
    const predicates = [eq(schema.householdMembers.societyId, principal.societyId)];
    if (unitFilter) predicates.push(inArray(schema.householdMembers.unitId, unitFilter));

    const items = await this.db.select({
      id: schema.householdMembers.id,
      unitId: schema.householdMembers.unitId,
      name: schema.householdMembers.name,
      relationship: schema.householdMembers.relationship,
      createdAt: schema.householdMembers.createdAt,
    }).from(schema.householdMembers).where(and(...predicates))
      .orderBy(desc(schema.householdMembers.createdAt), desc(schema.householdMembers.id))
      .limit(options.limit + 1).offset(options.offset);
    return {
      items: items.slice(0, options.limit),
      limit: options.limit,
      offset: options.offset,
      hasMore: items.length > options.limit,
    };
  }

  async add(
    principal: AuthorizationPrincipal,
    unitId: string,
    input: NewHouseholdMember,
    idempotencyKey: string,
  ) {
    const isManager = principal.roleCodes.includes('manager');
    const [unit] = await this.db.select({ id: schema.units.id }).from(schema.units)
      .where(and(
        eq(schema.units.societyId, principal.societyId),
        eq(schema.units.id, unitId),
      )).limit(1);
    if (!unit) throw new NotFoundException('Unit not found');

    if (!isManager) {
      const [occupancy] = await this.db.select({ id: schema.unitOccupancies.id }).from(schema.unitOccupancies)
        .where(and(
          eq(schema.unitOccupancies.societyId, principal.societyId),
          eq(schema.unitOccupancies.unitId, unitId),
          eq(schema.unitOccupancies.membershipId, principal.membershipId),
          eq(schema.unitOccupancies.status, 'active'),
        )).limit(1);
      if (!occupancy) throw new ForbiddenException('Household access denied');
    }

    const requestHash = householdRequestHash(unitId, input);
    const existing = await this.findByIdempotency(principal, idempotencyKey);
    if (existing) return this.replayOrConflict(existing, requestHash);

    try {
      const [member] = await this.db.insert(schema.householdMembers).values({
        societyId: principal.societyId,
        unitId,
        name: input.name,
        relationship: input.relationship,
        addedByMembershipId: principal.membershipId,
        idempotencyKey,
        requestHash,
      }).returning({
        id: schema.householdMembers.id,
        unitId: schema.householdMembers.unitId,
        name: schema.householdMembers.name,
        relationship: schema.householdMembers.relationship,
        createdAt: schema.householdMembers.createdAt,
      });
      return member;
    } catch (error) {
      if (isUniqueViolation(error)) {
        const raced = await this.findByIdempotency(principal, idempotencyKey);
        if (raced) return this.replayOrConflict(raced, requestHash);
        throw new ConflictException('A household member with this idempotency key already exists');
      }
      throw error;
    }
  }

  private async findByIdempotency(principal: AuthorizationPrincipal, idempotencyKey: string) {
    const [existing] = await this.db.select({
      id: schema.householdMembers.id,
      unitId: schema.householdMembers.unitId,
      name: schema.householdMembers.name,
      relationship: schema.householdMembers.relationship,
      requestHash: schema.householdMembers.requestHash,
      createdAt: schema.householdMembers.createdAt,
    }).from(schema.householdMembers).where(and(
      eq(schema.householdMembers.societyId, principal.societyId),
      eq(schema.householdMembers.addedByMembershipId, principal.membershipId),
      eq(schema.householdMembers.idempotencyKey, idempotencyKey),
    )).limit(1);
    return existing;
  }

  private replayOrConflict(existing: IdempotentMember, requestHash: string) {
    if (existing.requestHash !== requestHash) throw new ConflictException('Idempotency key was already used for a different request');
    return {
      id: existing.id,
      unitId: existing.unitId,
      name: existing.name,
      relationship: existing.relationship,
      createdAt: existing.createdAt,
    };
  }
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}
