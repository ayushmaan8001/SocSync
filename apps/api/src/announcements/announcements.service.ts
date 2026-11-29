import { createHash } from 'node:crypto';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { AuthorizationPrincipal } from '../auth/auth.schemas.js';
import { DRIZZLE_DB } from '../database/database.module.js';
import * as schema from '../database/schema/index.js';

type Database = NodePgDatabase<typeof schema>;
export type AnnouncementAudience =
  | { scope: 'society' }
  | { scope: 'tower'; towerId: string }
  | { scope: 'floor'; towerId: string; floorId: string };
export type NewAnnouncement = { title: string; body: string; audiences: AnnouncementAudience[] };

export function announcementRequestHash(input: NewAnnouncement): string {
  const audiences = [...input.audiences].sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
  return createHash('sha256').update(JSON.stringify({ title: input.title, body: input.body, audiences })).digest('hex');
}

@Injectable()
export class AnnouncementsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async create(principal: AuthorizationPrincipal, input: NewAnnouncement, idempotencyKey: string) {
    const scopes = normalizeAudiences(input.audiences);
    const requestHash = announcementRequestHash({ ...input, audiences: scopes });
    const existing = await this.db.select().from(schema.announcements).where(and(
      eq(schema.announcements.societyId, principal.societyId),
      eq(schema.announcements.publisherMembershipId, principal.membershipId),
      eq(schema.announcements.idempotencyKey, idempotencyKey),
    )).limit(1);
    if (existing[0]) return this.replay(existing[0], requestHash);

    await this.validateAudiences(principal.societyId, scopes);
    try {
      return await this.db.transaction(async (tx) => {
        const [announcement] = await tx.insert(schema.announcements).values({
          societyId: principal.societyId,
          publisherMembershipId: principal.membershipId,
          title: input.title,
          body: input.body,
          idempotencyKey,
          requestHash,
        }).returning({
          id: schema.announcements.id,
          title: schema.announcements.title,
          body: schema.announcements.body,
          status: schema.announcements.status,
          publishedAt: schema.announcements.publishedAt,
        });
        if (!announcement) throw new Error('Announcement insert returned no row');
        await tx.insert(schema.announcementAudiences).values(scopes.map((audience) => ({
          societyId: principal.societyId,
          announcementId: announcement.id,
          scopeType: audience.scope,
          towerId: audience.scope === 'society' ? null : audience.towerId,
          floorId: audience.scope === 'floor' ? audience.floorId : null,
        })));
        const narrowerScopes = scopes.filter((audience) => audience.scope !== 'society');
        const recipientFilter = scopes.length === 1 && scopes[0]?.scope === 'society'
          ? undefined
          : or(...narrowerScopes.map((audience) => audience.scope === 'tower'
            ? eq(schema.units.towerId, audience.towerId)
            : and(eq(schema.units.towerId, audience.towerId), eq(schema.units.floorId, audience.floorId))));
        const recipients = await tx.selectDistinct({ membershipId: schema.unitOccupancies.membershipId })
          .from(schema.unitOccupancies).innerJoin(schema.units, and(
            eq(schema.units.societyId, schema.unitOccupancies.societyId),
            eq(schema.units.id, schema.unitOccupancies.unitId),
          )).where(and(
            eq(schema.unitOccupancies.societyId, principal.societyId),
            eq(schema.unitOccupancies.status, 'active'),
            recipientFilter,
          ));
        if (recipients.length) await tx.insert(schema.notifications).values(recipients.map(({ membershipId }) => ({
          societyId: principal.societyId,
          recipientMembershipId: membershipId,
          type: 'announcement.published',
          title: input.title,
          body: input.body.slice(0, 2000),
          resourceType: 'announcement',
          resourceId: announcement.id,
        })));
        await tx.insert(schema.auditRecords).values({
          societyId: principal.societyId,
          actorMembershipId: principal.membershipId,
          action: 'announcement.publish',
          resourceType: 'announcement',
          resourceId: announcement.id,
          metadata: { audienceCount: scopes.length, recipientCount: recipients.length },
        });
        return { ...announcement, audiences: scopes };
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        const [raced] = await this.db.select().from(schema.announcements).where(and(
          eq(schema.announcements.societyId, principal.societyId),
          eq(schema.announcements.publisherMembershipId, principal.membershipId),
          eq(schema.announcements.idempotencyKey, idempotencyKey),
        )).limit(1);
        if (raced) return this.replay(raced, requestHash);
        throw new ConflictException('Announcement idempotency key already exists');
      }
      throw error;
    }
  }

  async list(principal: AuthorizationPrincipal, limit: number, offset: number) {
    const base = this.db.selectDistinct({
      id: schema.announcements.id,
      title: schema.announcements.title,
      body: schema.announcements.body,
      publishedAt: schema.announcements.publishedAt,
    }).from(schema.announcements)
      .innerJoin(schema.announcementAudiences, and(
        eq(schema.announcementAudiences.societyId, schema.announcements.societyId),
        eq(schema.announcementAudiences.announcementId, schema.announcements.id),
      ));

    const commonPredicates = [
      eq(schema.announcements.societyId, principal.societyId),
      eq(schema.announcements.status, 'published'),
    ];
    if (!principal.roleCodes.includes('manager')) {
      const occupancies = await this.db.select({ towerId: schema.units.towerId, floorId: schema.units.floorId })
        .from(schema.unitOccupancies)
        .innerJoin(schema.units, and(
          eq(schema.units.societyId, schema.unitOccupancies.societyId),
          eq(schema.units.id, schema.unitOccupancies.unitId),
        ))
        .where(and(
          eq(schema.unitOccupancies.societyId, principal.societyId),
          eq(schema.unitOccupancies.membershipId, principal.membershipId),
          eq(schema.unitOccupancies.status, 'active'),
        ));
      const towerIds = [...new Set(occupancies.map(({ towerId }) => towerId))];
      const audiencePredicates = [and(
        eq(schema.announcementAudiences.scopeType, 'society'),
        isNull(schema.announcementAudiences.towerId),
        isNull(schema.announcementAudiences.floorId),
      )];
      if (towerIds.length) audiencePredicates.push(and(
        eq(schema.announcementAudiences.scopeType, 'tower'),
        inArray(schema.announcementAudiences.towerId, towerIds),
        isNull(schema.announcementAudiences.floorId),
      ));
      for (const occupancy of occupancies) audiencePredicates.push(and(
        eq(schema.announcementAudiences.scopeType, 'floor'),
        eq(schema.announcementAudiences.towerId, occupancy.towerId),
        eq(schema.announcementAudiences.floorId, occupancy.floorId),
      ));
      commonPredicates.push(or(...audiencePredicates)!);
    }

    const rows = await base.where(and(...commonPredicates))
      .orderBy(desc(schema.announcements.publishedAt), desc(schema.announcements.id))
      .limit(limit + 1).offset(offset);
    return { items: rows.slice(0, limit), limit, offset, hasMore: rows.length > limit };
  }

  private async validateAudiences(societyId: string, audiences: AnnouncementAudience[]): Promise<void> {
    if (audiences.some((audience) => audience.scope === 'society') && audiences.length > 1) {
      throw new ConflictException('Society-wide publication cannot be combined with narrower audiences');
    }
    for (const audience of audiences) {
      if (audience.scope === 'society') continue;
      const [tower] = await this.db.select({ id: schema.towers.id }).from(schema.towers).where(and(
        eq(schema.towers.societyId, societyId),
        eq(schema.towers.id, audience.towerId),
      )).limit(1);
      if (!tower) throw new NotFoundException('Tower not found in this society');
      if (audience.scope === 'floor') {
        const [floor] = await this.db.select({ id: schema.floors.id }).from(schema.floors).where(and(
          eq(schema.floors.societyId, societyId),
          eq(schema.floors.towerId, audience.towerId),
          eq(schema.floors.id, audience.floorId),
        )).limit(1);
        if (!floor) throw new NotFoundException('Floor not found in this tower and society');
      }
    }
  }

  private async replay(existing: typeof schema.announcements.$inferSelect, requestHash: string) {
    if (existing.requestHash !== requestHash) throw new ConflictException('Idempotency key was already used for another announcement');
    const audienceRows = await this.db.select().from(schema.announcementAudiences).where(and(
      eq(schema.announcementAudiences.societyId, existing.societyId),
      eq(schema.announcementAudiences.announcementId, existing.id),
    ));
    return {
      id: existing.id,
      title: existing.title,
      body: existing.body,
      status: existing.status,
      publishedAt: existing.publishedAt,
      audiences: audienceRows.map((row): AnnouncementAudience => row.scopeType === 'society'
        ? { scope: 'society' }
        : row.scopeType === 'tower'
          ? { scope: 'tower', towerId: row.towerId! }
          : { scope: 'floor', towerId: row.towerId!, floorId: row.floorId! }),
    };
  }
}

function normalizeAudiences(audiences: AnnouncementAudience[]): AnnouncementAudience[] {
  const normalized = new Map<string, AnnouncementAudience>();
  for (const audience of audiences) {
    const key = audience.scope === 'society'
      ? 'society'
      : audience.scope === 'tower'
        ? `tower:${audience.towerId}`
        : `floor:${audience.towerId}:${audience.floorId}`;
    normalized.set(key, audience);
  }
  if (!normalized.size || normalized.size > 100) throw new ConflictException('Provide between one and 100 distinct audiences');
  return [...normalized.values()];
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}
