import { createHash, randomUUID } from 'node:crypto';
import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { AuthorizationPrincipal } from '../auth/auth.schemas.js';
import { DRIZZLE_DB } from '../database/database.module.js';
import * as schema from '../database/schema/index.js';
import { assertCanReopen, assertManagerTransition, ComplaintStatus, projectComplaint } from './complaint-policy.js';

type Database = NodePgDatabase<typeof schema>;
export type NewComplaint = {
  unitId?: string | undefined;
  category: string;
  title: string;
  description: string;
  visibility: 'private' | 'society' | 'area';
  identityVisibility: 'show' | 'hide';
  audienceTowerId?: string | undefined;
  audienceFloorId?: string | undefined;
};

export function complaintRequestHash(input: NewComplaint): string {
  return createHash('sha256').update(JSON.stringify(input)).digest('hex');
}

@Injectable()
export class ComplaintsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async create(principal: AuthorizationPrincipal, input: NewComplaint, idempotencyKey: string) {
    const unitId = await this.resolveUnit(principal, input.unitId);
    await this.validateAudience(principal.societyId, input);
    const requestHash = complaintRequestHash({ ...input, unitId });
    const [existing] = await this.db.select().from(schema.complaints).where(and(
      eq(schema.complaints.societyId, principal.societyId),
      eq(schema.complaints.submitterMembershipId, principal.membershipId),
      eq(schema.complaints.idempotencyKey, idempotencyKey),
    )).limit(1);
    if (existing) {
      if (existing.requestHash !== requestHash) throw new ConflictException('Idempotency key was already used for another complaint');
      return projectComplaint(existing, false, true);
    }
    try {
      return await this.db.transaction(async (tx) => {
        const [complaint] = await tx.insert(schema.complaints).values({
          societyId: principal.societyId,
          ticketNumber: `SS-${randomUUID().slice(0, 8).toUpperCase()}`,
          submitterMembershipId: principal.membershipId,
          unitId,
          category: input.category,
          title: input.title,
          description: input.description,
          visibility: input.visibility,
          identityVisibility: input.visibility === 'private' ? 'show' : input.identityVisibility,
          audienceTowerId: input.visibility === 'area' ? input.audienceTowerId ?? null : null,
          audienceFloorId: input.visibility === 'area' ? input.audienceFloorId ?? null : null,
          status: 'submitted',
          idempotencyKey,
          requestHash,
        }).returning();
        if (!complaint) throw new Error('Complaint insert returned no row');
        await tx.insert(schema.complaintStatusHistory).values({
          societyId: principal.societyId,
          complaintId: complaint.id,
          fromStatus: null,
          toStatus: 'submitted',
          actorMembershipId: principal.membershipId,
          reason: 'Submitted',
        });
        return projectComplaint(complaint, false, true);
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        const [raced] = await this.db.select().from(schema.complaints).where(and(
          eq(schema.complaints.societyId, principal.societyId),
          eq(schema.complaints.submitterMembershipId, principal.membershipId),
          eq(schema.complaints.idempotencyKey, idempotencyKey),
        )).limit(1);
        if (raced) {
          if (raced.requestHash !== requestHash) throw new ConflictException('Idempotency key was already used for another complaint');
          return projectComplaint(raced, false, true);
        }
        throw new ConflictException('Complaint idempotency key already exists');
      }
      throw error;
    }
  }

  async list(principal: AuthorizationPrincipal, limit: number, offset: number) {
    const predicates = [
      eq(schema.complaints.societyId, principal.societyId),
    ];
    const isManager = principal.roleCodes.includes('manager');
    if (!isManager) {
      const occupancies = await this.db.select({
        towerId: schema.units.towerId,
        floorId: schema.units.floorId,
      }).from(schema.unitOccupancies)
        .innerJoin(schema.units, and(
          eq(schema.units.societyId, schema.unitOccupancies.societyId),
          eq(schema.units.id, schema.unitOccupancies.unitId),
        ))
        .where(and(
          eq(schema.unitOccupancies.societyId, principal.societyId),
          eq(schema.unitOccupancies.membershipId, principal.membershipId),
          eq(schema.unitOccupancies.status, 'active'),
        ));
      const visible = [
        eq(schema.complaints.submitterMembershipId, principal.membershipId),
        eq(schema.complaints.assignedToMembershipId, principal.membershipId),
        eq(schema.complaints.visibility, 'society'),
      ];
      for (const occupancy of occupancies) visible.push(and(
        eq(schema.complaints.visibility, 'area'),
        eq(schema.complaints.audienceTowerId, occupancy.towerId),
        or(isNull(schema.complaints.audienceFloorId), eq(schema.complaints.audienceFloorId, occupancy.floorId)),
      )!);
      predicates.push(or(...visible)!);
    }

    const rows = await this.db.select().from(schema.complaints).where(and(...predicates))
      .orderBy(desc(schema.complaints.submittedAt), desc(schema.complaints.id))
      .limit(limit + 1).offset(offset);
    const items = rows.slice(0, limit).map((complaint) => projectComplaint(
      complaint,
      isManager,
      complaint.submitterMembershipId === principal.membershipId,
    ));
    return { items, limit, offset, hasMore: rows.length > limit };
  }

  async get(principal: AuthorizationPrincipal, complaintId: string) {
    const complaint = await this.getInSociety(principal.societyId, complaintId);
    await this.assertReadable(principal, complaint);
    const isManager = principal.roleCodes.includes('manager');
    const commentRows = await this.db.select({
      id: schema.complaintComments.id,
      authorMembershipId: schema.complaintComments.authorMembershipId,
      body: schema.complaintComments.body,
      visibility: schema.complaintComments.visibility,
      createdAt: schema.complaintComments.createdAt,
    }).from(schema.complaintComments).where(and(
      eq(schema.complaintComments.societyId, principal.societyId),
      eq(schema.complaintComments.complaintId, complaintId),
      ...(isManager ? [] : [eq(schema.complaintComments.visibility, 'resident')]),
    )).orderBy(schema.complaintComments.createdAt);
    const historyRows = await this.db.select().from(schema.complaintStatusHistory).where(and(
      eq(schema.complaintStatusHistory.societyId, principal.societyId),
      eq(schema.complaintStatusHistory.complaintId, complaintId),
    )).orderBy(schema.complaintStatusHistory.changedAt);
    const comments = commentRows.map((comment) => isManager
      ? comment
      : {
        id: comment.id,
        body: comment.body,
        visibility: comment.visibility,
        createdAt: comment.createdAt,
        authorLabel: 'Society member',
      });
    const history = isManager ? historyRows : historyRows.map((entry) => ({
      fromStatus: entry.fromStatus,
      toStatus: entry.toStatus,
      changedAt: entry.changedAt,
    }));
    return {
      complaint: projectComplaint(complaint, isManager, complaint.submitterMembershipId === principal.membershipId),
      comments,
      statusHistory: history,
    };
  }

  async comment(principal: AuthorizationPrincipal, complaintId: string, body: string, internal: boolean) {
    const complaint = await this.getInSociety(principal.societyId, complaintId);
    const isManager = principal.roleCodes.includes('manager');
    await this.assertReadable(principal, complaint);
    if (internal && !isManager) throw new ForbiddenException('Internal comments are management-only');
    const [comment] = await this.db.insert(schema.complaintComments).values({
      societyId: principal.societyId,
      complaintId,
      authorMembershipId: principal.membershipId,
      body,
      visibility: internal ? 'internal' : 'resident',
    }).returning({
      id: schema.complaintComments.id,
      complaintId: schema.complaintComments.complaintId,
      body: schema.complaintComments.body,
      visibility: schema.complaintComments.visibility,
      createdAt: schema.complaintComments.createdAt,
    });
    return comment;
  }

  async assign(principal: AuthorizationPrincipal, complaintId: string, assigneeMembershipId: string) {
    await this.db.transaction(async (tx) => {
      const [complaint] = await tx.select().from(schema.complaints).where(and(
        eq(schema.complaints.societyId, principal.societyId),
        eq(schema.complaints.id, complaintId),
      )).for('update').limit(1);
      if (!complaint) throw new NotFoundException('Complaint not found');
      const assignees = await tx.select({ membershipId: schema.societyMemberships.id })
        .from(schema.societyMemberships)
        .innerJoin(schema.membershipRoleAssignments, and(
          eq(schema.membershipRoleAssignments.societyId, schema.societyMemberships.societyId),
          eq(schema.membershipRoleAssignments.membershipId, schema.societyMemberships.id),
          eq(schema.membershipRoleAssignments.status, 'active'),
        ))
        .innerJoin(schema.societyRoles, and(
          eq(schema.societyRoles.societyId, schema.membershipRoleAssignments.societyId),
          eq(schema.societyRoles.id, schema.membershipRoleAssignments.roleId),
        ))
        .where(and(
          eq(schema.societyMemberships.id, assigneeMembershipId),
          eq(schema.societyMemberships.societyId, principal.societyId),
          eq(schema.societyMemberships.status, 'active'),
          inArray(schema.societyRoles.code, ['manager', 'maintenance_manager']),
        )).limit(1);
      if (!assignees.length) throw new NotFoundException('Assignee not found in this society');
      if (!['submitted', 'reopened', 'assigned'].includes(complaint.status)) {
        throw new ConflictException('Complaint cannot be reassigned in its current state');
      }
      await tx.update(schema.complaints).set({ assignedToMembershipId: assigneeMembershipId, status: 'assigned' }).where(and(
        eq(schema.complaints.societyId, principal.societyId),
        eq(schema.complaints.id, complaintId),
      ));
      await tx.insert(schema.complaintStatusHistory).values({
        societyId: principal.societyId,
        complaintId,
        fromStatus: complaint.status,
        toStatus: 'assigned',
        actorMembershipId: principal.membershipId,
        reason: 'Assigned by manager',
      });
    });
    return { id: complaintId, assignedToMembershipId: assigneeMembershipId, status: 'assigned' as const };
  }

  async changeStatus(principal: AuthorizationPrincipal, complaintId: string, toStatus: ComplaintStatus, reason?: string) {
    await this.db.transaction(async (tx) => {
      const [complaint] = await tx.select().from(schema.complaints).where(and(
        eq(schema.complaints.societyId, principal.societyId),
        eq(schema.complaints.id, complaintId),
      )).for('update').limit(1);
      if (!complaint) throw new NotFoundException('Complaint not found');
      assertManagerTransition(complaint.status as ComplaintStatus, toStatus);
      await tx.update(schema.complaints).set({
        status: toStatus,
        resolvedAt: toStatus === 'resolved' ? new Date() : complaint.resolvedAt,
      }).where(and(
        eq(schema.complaints.societyId, principal.societyId),
        eq(schema.complaints.id, complaintId),
      ));
      await tx.insert(schema.complaintStatusHistory).values({
        societyId: principal.societyId,
        complaintId,
        fromStatus: complaint.status,
        toStatus,
        actorMembershipId: principal.membershipId,
        reason: reason ?? null,
      });
    });
    return { id: complaintId, status: toStatus };
  }

  async reopen(principal: AuthorizationPrincipal, complaintId: string, reason?: string) {
    await this.db.transaction(async (tx) => {
      const [complaint] = await tx.select().from(schema.complaints).where(and(
        eq(schema.complaints.societyId, principal.societyId),
        eq(schema.complaints.id, complaintId),
      )).for('update').limit(1);
      if (!complaint) throw new NotFoundException('Complaint not found');
      const isSubmitter = complaint.submitterMembershipId === principal.membershipId;
      assertCanReopen(complaint.status as ComplaintStatus, isSubmitter);
      await tx.update(schema.complaints).set({ status: 'reopened', resolvedAt: null }).where(and(
        eq(schema.complaints.societyId, principal.societyId),
        eq(schema.complaints.id, complaintId),
      ));
      await tx.insert(schema.complaintStatusHistory).values({
        societyId: principal.societyId,
        complaintId,
        fromStatus: complaint.status,
        toStatus: 'reopened',
        actorMembershipId: principal.membershipId,
        reason: reason ?? null,
      });
    });
    return { id: complaintId, status: 'reopened' as const };
  }

  async feedback(principal: AuthorizationPrincipal, complaintId: string, rating: number, comment?: string) {
    const complaint = await this.getInSociety(principal.societyId, complaintId);
    if (complaint.submitterMembershipId !== principal.membershipId) throw new ForbiddenException('Only the submitter can provide feedback');
    if (!['resolved', 'closed'].includes(complaint.status)) throw new ConflictException('Feedback is available after resolution');
    try {
      const [feedback] = await this.db.insert(schema.complaintFeedback).values({
        societyId: principal.societyId,
        complaintId,
        submitterMembershipId: principal.membershipId,
        rating,
        comment: comment ?? null,
      }).returning({ id: schema.complaintFeedback.id, rating: schema.complaintFeedback.rating, comment: schema.complaintFeedback.comment, createdAt: schema.complaintFeedback.createdAt });
      return feedback;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Feedback has already been submitted');
      throw error;
    }
  }

  private async resolveUnit(principal: AuthorizationPrincipal, requestedUnitId?: string): Promise<string> {
    if (requestedUnitId) {
      const [unit] = await this.db.select({ id: schema.units.id }).from(schema.units).where(and(
        eq(schema.units.societyId, principal.societyId),
        eq(schema.units.id, requestedUnitId),
      )).limit(1);
      if (!unit) throw new NotFoundException('Unit not found in this society');
      if (!principal.roleCodes.includes('manager')) {
        const [occupancy] = await this.db.select({ id: schema.unitOccupancies.id }).from(schema.unitOccupancies).where(and(
          eq(schema.unitOccupancies.societyId, principal.societyId),
          eq(schema.unitOccupancies.unitId, requestedUnitId),
          eq(schema.unitOccupancies.membershipId, principal.membershipId),
          eq(schema.unitOccupancies.status, 'active'),
        )).limit(1);
        if (!occupancy) throw new ForbiddenException('Complaint unit access denied');
      }
      return requestedUnitId;
    }
    const [occupancy] = await this.db.select({ unitId: schema.unitOccupancies.unitId }).from(schema.unitOccupancies).where(and(
      eq(schema.unitOccupancies.societyId, principal.societyId),
      eq(schema.unitOccupancies.membershipId, principal.membershipId),
      eq(schema.unitOccupancies.status, 'active'),
    )).limit(1);
    if (!occupancy) throw new ConflictException('An authorized unit is required to submit a complaint');
    return occupancy.unitId;
  }

  private async validateAudience(societyId: string, input: NewComplaint): Promise<void> {
    if (input.visibility !== 'area') {
      if (input.audienceTowerId || input.audienceFloorId) throw new ConflictException('Area audience is allowed only for area-visible complaints');
      return;
    }
    if (!input.audienceTowerId) throw new ConflictException('An area-visible complaint requires a tower');
    const [tower] = await this.db.select({ id: schema.towers.id }).from(schema.towers).where(and(
      eq(schema.towers.societyId, societyId), eq(schema.towers.id, input.audienceTowerId),
    )).limit(1);
    if (!tower) throw new NotFoundException('Audience tower not found in this society');
    if (input.audienceFloorId) {
      const [floor] = await this.db.select({ id: schema.floors.id }).from(schema.floors).where(and(
        eq(schema.floors.societyId, societyId),
        eq(schema.floors.towerId, input.audienceTowerId),
        eq(schema.floors.id, input.audienceFloorId),
      )).limit(1);
      if (!floor) throw new NotFoundException('Audience floor not found in this tower and society');
    }
  }

  private async assertReadable(principal: AuthorizationPrincipal, complaint: typeof schema.complaints.$inferSelect): Promise<void> {
    if (principal.roleCodes.includes('manager') || complaint.submitterMembershipId === principal.membershipId) return;
    if (complaint.assignedToMembershipId === principal.membershipId && principal.roleCodes.includes('maintenance_manager')) return;
    if (complaint.visibility === 'private') throw new NotFoundException('Complaint not found');
    if (complaint.visibility === 'society') return;
    const occupancyQuery = await this.db.select({ towerId: schema.units.towerId, floorId: schema.units.floorId })
      .from(schema.unitOccupancies)
      .innerJoin(schema.units, and(
        eq(schema.units.societyId, schema.unitOccupancies.societyId),
        eq(schema.units.id, schema.unitOccupancies.unitId),
      )).where(and(
        eq(schema.unitOccupancies.societyId, principal.societyId),
        eq(schema.unitOccupancies.membershipId, principal.membershipId),
        eq(schema.unitOccupancies.status, 'active'),
      ));
    const inAudience = occupancyQuery.some((occupancy) => occupancy.towerId === complaint.audienceTowerId
      && (!complaint.audienceFloorId || occupancy.floorId === complaint.audienceFloorId));
    if (!inAudience) throw new NotFoundException('Complaint not found');
  }

  private async getInSociety(societyId: string, complaintId: string) {
    const rows = await this.db.select().from(schema.complaints).where(and(
      eq(schema.complaints.societyId, societyId),
      eq(schema.complaints.id, complaintId),
    )).limit(1);
    const complaint = rows[0];
    if (!complaint) throw new NotFoundException('Complaint not found');
    return complaint;
  }
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}
