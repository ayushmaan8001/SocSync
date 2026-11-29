import { createHash, randomUUID } from 'node:crypto';
import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { AuthorizationPrincipal } from '../auth/auth.schemas.js';
import { DRIZZLE_DB } from '../database/database.module.js';
import * as schema from '../database/schema/index.js';
import { assertAssignedOperator, assertWorkOrderTransition, WorkOrderStatus } from './work-order-policy.js';

type Database = NodePgDatabase<typeof schema>;
export type NewWorkOrder = {
  title: string;
  description: string;
  originComplaintId?: string | undefined;
  audience: 'society' | 'tower' | 'floor';
  towerId?: string | undefined;
  floorId?: string | undefined;
  priority: 'low' | 'normal' | 'high' | 'urgent';
};

export function workOrderRequestHash(input: NewWorkOrder): string {
  return createHash('sha256').update(JSON.stringify(input)).digest('hex');
}

@Injectable()
export class WorkOrdersService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async create(principal: AuthorizationPrincipal, input: NewWorkOrder, idempotencyKey: string) {
    await this.validateLocation(principal.societyId, input);
    if (input.originComplaintId) {
      const [complaint] = await this.db.select({ id: schema.complaints.id }).from(schema.complaints).where(and(
        eq(schema.complaints.societyId, principal.societyId),
        eq(schema.complaints.id, input.originComplaintId),
      )).limit(1);
      if (!complaint) throw new NotFoundException('Origin complaint not found in this society');
    }
    const requestHash = workOrderRequestHash(input);
    const [existing] = await this.db.select().from(schema.workOrders).where(and(
      eq(schema.workOrders.societyId, principal.societyId),
      eq(schema.workOrders.createdByMembershipId, principal.membershipId),
      eq(schema.workOrders.idempotencyKey, idempotencyKey),
    )).limit(1);
    if (existing) return this.replay(existing, requestHash);

    try {
      return await this.db.transaction(async (tx) => {
        const [workOrder] = await tx.insert(schema.workOrders).values({
          societyId: principal.societyId,
          workOrderNumber: `WO-${randomUUID().slice(0, 8).toUpperCase()}`,
          title: input.title,
          description: input.description,
          originComplaintId: input.originComplaintId ?? null,
          audience: input.audience,
          locationTowerId: input.audience === 'society' ? null : input.towerId ?? null,
          locationFloorId: input.audience === 'floor' ? input.floorId ?? null : null,
          priority: input.priority,
          status: 'planned',
          createdByMembershipId: principal.membershipId,
          idempotencyKey,
          requestHash,
        }).returning({
          id: schema.workOrders.id,
          workOrderNumber: schema.workOrders.workOrderNumber,
          title: schema.workOrders.title,
          status: schema.workOrders.status,
          createdAt: schema.workOrders.createdAt,
        });
        if (!workOrder) throw new Error('Work order insert returned no row');
        await tx.insert(schema.workOrderUpdates).values({
          societyId: principal.societyId,
          workOrderId: workOrder.id,
          authorMembershipId: principal.membershipId,
          status: 'planned',
          message: 'Work order created',
        });
        return workOrder;
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        const [raced] = await this.db.select().from(schema.workOrders).where(and(
          eq(schema.workOrders.societyId, principal.societyId),
          eq(schema.workOrders.createdByMembershipId, principal.membershipId),
          eq(schema.workOrders.idempotencyKey, idempotencyKey),
        )).limit(1);
        if (raced) return this.replay(raced, requestHash);
        throw new ConflictException('Work order idempotency key already exists');
      }
      throw error;
    }
  }

  async list(principal: AuthorizationPrincipal, limit: number, offset: number) {
    const manager = principal.roleCodes.includes('manager');
    const maintenance = principal.roleCodes.includes('maintenance_manager');
    const predicates = [eq(schema.workOrders.societyId, principal.societyId)];
    if (maintenance && !manager) {
      const assigned = await this.db.select({ id: schema.workOrders.id })
        .from(schema.workOrderAssignees).innerJoin(schema.workOrders, and(
          eq(schema.workOrders.societyId, schema.workOrderAssignees.societyId),
          eq(schema.workOrders.id, schema.workOrderAssignees.workOrderId),
        )).where(and(
          eq(schema.workOrderAssignees.societyId, principal.societyId),
          eq(schema.workOrderAssignees.membershipId, principal.membershipId),
        ));
      const ids = assigned.map(({ id }) => id);
      if (!ids.length) return { items: [], limit, offset, hasMore: false };
      predicates.push(inArray(schema.workOrders.id, ids));
    } else if (!manager) {
      const occupancies = await this.db.select({ towerId: schema.units.towerId, floorId: schema.units.floorId })
        .from(schema.unitOccupancies).innerJoin(schema.units, and(
          eq(schema.units.societyId, schema.unitOccupancies.societyId),
          eq(schema.units.id, schema.unitOccupancies.unitId),
        )).where(and(
          eq(schema.unitOccupancies.societyId, principal.societyId),
          eq(schema.unitOccupancies.membershipId, principal.membershipId),
          eq(schema.unitOccupancies.status, 'active'),
        ));
      const audiences = [and(eq(schema.workOrders.audience, 'society'), isNull(schema.workOrders.locationTowerId), isNull(schema.workOrders.locationFloorId))];
      for (const occupancy of occupancies) {
        audiences.push(and(eq(schema.workOrders.audience, 'tower'), eq(schema.workOrders.locationTowerId, occupancy.towerId), isNull(schema.workOrders.locationFloorId)));
        audiences.push(and(eq(schema.workOrders.audience, 'floor'), eq(schema.workOrders.locationTowerId, occupancy.towerId), eq(schema.workOrders.locationFloorId, occupancy.floorId)));
      }
      predicates.push(or(...audiences)!);
    }
    const rows = await this.db.select().from(schema.workOrders).where(and(...predicates))
      .orderBy(desc(schema.workOrders.createdAt), desc(schema.workOrders.id))
      .limit(limit + 1).offset(offset);
    return {
      items: rows.slice(0, limit).map((row) => this.project(row, manager || maintenance)),
      limit,
      offset,
      hasMore: rows.length > limit,
    };
  }

  async get(principal: AuthorizationPrincipal, workOrderId: string) {
    const workOrder = await this.getInSociety(principal.societyId, workOrderId);
    const manager = principal.roleCodes.includes('manager');
    const maintenance = principal.roleCodes.includes('maintenance_manager');
    await this.assertReadable(principal, workOrder, manager, maintenance);
    const updates = await this.db.select({
      id: schema.workOrderUpdates.id,
      status: schema.workOrderUpdates.status,
      message: schema.workOrderUpdates.message,
      audience: schema.workOrderUpdates.audience,
      createdAt: schema.workOrderUpdates.createdAt,
    }).from(schema.workOrderUpdates).where(and(
      eq(schema.workOrderUpdates.societyId, principal.societyId),
      eq(schema.workOrderUpdates.workOrderId, workOrderId),
      ...(manager || maintenance ? [] : [eq(schema.workOrderUpdates.audience, 'resident')]),
    )).orderBy(schema.workOrderUpdates.createdAt);
    return { workOrder: this.project(workOrder, manager || maintenance), updates };
  }

  async assign(principal: AuthorizationPrincipal, workOrderId: string, membershipId: string) {
    await this.db.transaction(async (tx) => {
      const [order] = await tx.select().from(schema.workOrders).where(and(
        eq(schema.workOrders.societyId, principal.societyId),
        eq(schema.workOrders.id, workOrderId),
      )).for('update').limit(1);
      if (!order) throw new NotFoundException('Work order not found');
      if (['completed', 'cancelled'].includes(order.status)) throw new ConflictException('Completed or cancelled work orders cannot be assigned');
      const [assignee] = await tx.select({ membershipId: schema.societyMemberships.id })
        .from(schema.societyMemberships)
        .innerJoin(schema.membershipRoleAssignments, and(
          eq(schema.membershipRoleAssignments.societyId, schema.societyMemberships.societyId),
          eq(schema.membershipRoleAssignments.membershipId, schema.societyMemberships.id),
          eq(schema.membershipRoleAssignments.status, 'active'),
        ))
        .innerJoin(schema.societyRoles, and(
          eq(schema.societyRoles.societyId, schema.membershipRoleAssignments.societyId),
          eq(schema.societyRoles.id, schema.membershipRoleAssignments.roleId),
        )).where(and(
          eq(schema.societyMemberships.societyId, principal.societyId),
          eq(schema.societyMemberships.id, membershipId),
          eq(schema.societyMemberships.status, 'active'),
          inArray(schema.societyRoles.code, ['manager', 'maintenance_manager']),
        )).limit(1);
      if (!assignee) throw new NotFoundException('Assignee not found in this society');
      const [priorAssignment] = await tx.select({ membershipId: schema.workOrderAssignees.membershipId }).from(schema.workOrderAssignees).where(and(
        eq(schema.workOrderAssignees.societyId, principal.societyId), eq(schema.workOrderAssignees.workOrderId, workOrderId), eq(schema.workOrderAssignees.membershipId, membershipId),
      )).limit(1);
      if (priorAssignment) return;
      await tx.insert(schema.workOrderAssignees).values({ societyId: principal.societyId, workOrderId, membershipId });
      await tx.update(schema.workOrders).set({ status: 'assigned' }).where(and(
        eq(schema.workOrders.societyId, principal.societyId), eq(schema.workOrders.id, workOrderId),
      ));
      await tx.insert(schema.workOrderUpdates).values({
        societyId: principal.societyId,
        workOrderId,
        authorMembershipId: principal.membershipId,
        status: 'assigned',
        message: 'Work order assigned',
      });
    });
    return { id: workOrderId, status: 'assigned' as const };
  }

  async update(principal: AuthorizationPrincipal, workOrderId: string, status: WorkOrderStatus, message: string, internal: boolean) {
    const manager = principal.roleCodes.includes('manager');
    const maintenance = principal.roleCodes.includes('maintenance_manager');
    await this.db.transaction(async (tx) => {
      const [order] = await tx.select().from(schema.workOrders).where(and(
        eq(schema.workOrders.societyId, principal.societyId),
        eq(schema.workOrders.id, workOrderId),
      )).for('update').limit(1);
      if (!order) throw new NotFoundException('Work order not found');
      const assignment = await tx.select({ membershipId: schema.workOrderAssignees.membershipId }).from(schema.workOrderAssignees).where(and(
        eq(schema.workOrderAssignees.societyId, principal.societyId),
        eq(schema.workOrderAssignees.workOrderId, workOrderId),
        eq(schema.workOrderAssignees.membershipId, principal.membershipId),
      )).limit(1);
      assertAssignedOperator(manager, maintenance && assignment.length > 0);
      if (internal && !manager) throw new ForbiddenException('Internal work updates are manager-only');
      if (status !== order.status) assertWorkOrderTransition(order.status as WorkOrderStatus, status);
      await tx.update(schema.workOrders).set({
        status,
        completedAt: status === 'completed' ? new Date() : order.completedAt,
      }).where(and(eq(schema.workOrders.societyId, principal.societyId), eq(schema.workOrders.id, workOrderId)));
      await tx.insert(schema.workOrderUpdates).values({
        societyId: principal.societyId,
        workOrderId,
        authorMembershipId: principal.membershipId,
        status,
        message,
        audience: internal ? 'internal' : 'resident',
      });
    });
    return { id: workOrderId, status };
  }

  private async validateLocation(societyId: string, input: NewWorkOrder): Promise<void> {
    if (input.audience === 'society') {
      if (input.towerId || input.floorId) throw new ConflictException('Society audience cannot have a narrower location');
      return;
    }
    if (!input.towerId) throw new ConflictException('Tower is required for tower or floor audience');
    const [tower] = await this.db.select({ id: schema.towers.id }).from(schema.towers).where(and(
      eq(schema.towers.societyId, societyId), eq(schema.towers.id, input.towerId),
    )).limit(1);
    if (!tower) throw new NotFoundException('Tower not found in this society');
    if (input.audience === 'floor') {
      if (!input.floorId) throw new ConflictException('Floor is required for floor audience');
      const [floor] = await this.db.select({ id: schema.floors.id }).from(schema.floors).where(and(
        eq(schema.floors.societyId, societyId),
        eq(schema.floors.towerId, input.towerId),
        eq(schema.floors.id, input.floorId),
      )).limit(1);
      if (!floor) throw new NotFoundException('Floor not found in this tower and society');
    }
  }

  private async assertReadable(principal: AuthorizationPrincipal, order: typeof schema.workOrders.$inferSelect, manager: boolean, maintenance: boolean) {
    if (manager) return;
    if (maintenance) {
      const [assignment] = await this.db.select({ membershipId: schema.workOrderAssignees.membershipId }).from(schema.workOrderAssignees).where(and(
        eq(schema.workOrderAssignees.societyId, principal.societyId),
        eq(schema.workOrderAssignees.workOrderId, order.id),
        eq(schema.workOrderAssignees.membershipId, principal.membershipId),
      )).limit(1);
      if (assignment) return;
    }
    if (order.audience === 'society') return;
    const occupancies = await this.db.select({ towerId: schema.units.towerId, floorId: schema.units.floorId })
      .from(schema.unitOccupancies).innerJoin(schema.units, and(
        eq(schema.units.societyId, schema.unitOccupancies.societyId),
        eq(schema.units.id, schema.unitOccupancies.unitId),
      )).where(and(
        eq(schema.unitOccupancies.societyId, principal.societyId),
        eq(schema.unitOccupancies.membershipId, principal.membershipId),
        eq(schema.unitOccupancies.status, 'active'),
      ));
    const visible = occupancies.some((occupancy) => occupancy.towerId === order.locationTowerId
      && (order.audience === 'tower' || occupancy.floorId === order.locationFloorId));
    if (!visible) throw new NotFoundException('Work order not found');
  }

  private async getInSociety(societyId: string, workOrderId: string) {
    const [order] = await this.db.select().from(schema.workOrders).where(and(
      eq(schema.workOrders.societyId, societyId), eq(schema.workOrders.id, workOrderId),
    )).limit(1);
    if (!order) throw new NotFoundException('Work order not found');
    return order;
  }

  private project(order: typeof schema.workOrders.$inferSelect, privileged: boolean) {
    if (privileged) return order;
    return {
      id: order.id,
      workOrderNumber: order.workOrderNumber,
      title: order.title,
      description: order.description,
      audience: order.audience,
      status: order.status,
      priority: order.priority,
      createdAt: order.createdAt,
      completedAt: order.completedAt,
    };
  }

  private replay(order: typeof schema.workOrders.$inferSelect, requestHash: string) {
    if (order.requestHash !== requestHash) throw new ConflictException('Idempotency key was already used for another work order');
    return { id: order.id, workOrderNumber: order.workOrderNumber, title: order.title, status: order.status, createdAt: order.createdAt };
  }
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}
