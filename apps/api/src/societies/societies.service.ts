import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, count, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DRIZZLE_DB } from '../database/database.module.js';
import * as schema from '../database/schema/index.js';
import { AuthorizationPrincipal } from '../auth/auth.schemas.js';

type Database = NodePgDatabase<typeof schema>;

@Injectable()
export class SocietiesService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async structure(principal: AuthorizationPrincipal) {
    const [society] = await this.db.select({
      id: schema.societies.id,
      name: schema.societies.name,
      slug: schema.societies.slug,
      timezone: schema.societies.timezone,
    }).from(schema.societies).where(eq(schema.societies.id, principal.societyId)).limit(1);
    if (!society) throw new NotFoundException('Society not found');

    const towerRows = await this.db.select().from(schema.towers)
      .where(eq(schema.towers.societyId, principal.societyId));
    const floorRows = await this.db.select().from(schema.floors)
      .where(eq(schema.floors.societyId, principal.societyId));
    const unitRows = await this.db.select().from(schema.units)
      .where(eq(schema.units.societyId, principal.societyId));
    const [occupancyCount] = await this.db.select({ value: count() }).from(schema.unitOccupancies)
      .where(and(
        eq(schema.unitOccupancies.societyId, principal.societyId),
        eq(schema.unitOccupancies.status, 'active'),
      ));
    const [householdCount] = await this.db.select({ value: count() }).from(schema.householdMembers)
      .where(eq(schema.householdMembers.societyId, principal.societyId));

    return {
      society,
      residentCount: (occupancyCount?.value ?? 0) + (householdCount?.value ?? 0),
      towers: towerRows.map((tower) => ({
        id: tower.id,
        name: tower.name,
        code: tower.code,
        floors: floorRows.filter((floor) => floor.towerId === tower.id).map((floor) => ({
          id: floor.id,
          label: floor.label,
          sortOrder: floor.sortOrder,
          units: unitRows.filter((unit) => unit.floorId === floor.id).map((unit) => ({
            id: unit.id,
            unitNumber: unit.unitNumber,
          })),
        })),
      })),
    };
  }

  async createTower(principal: AuthorizationPrincipal, input: { name: string; code: string }) {
    try {
      const [tower] = await this.db.insert(schema.towers).values({
        societyId: principal.societyId,
        name: input.name,
        code: input.code,
      }).returning({ id: schema.towers.id, societyId: schema.towers.societyId, name: schema.towers.name, code: schema.towers.code });
      return tower;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('A tower with this code already exists');
      throw error;
    }
  }

  async createFloor(principal: AuthorizationPrincipal, towerId: string, input: { label: string; sortOrder: number }) {
    const [tower] = await this.db.select({ id: schema.towers.id }).from(schema.towers).where(and(
      eq(schema.towers.id, towerId),
      eq(schema.towers.societyId, principal.societyId),
    )).limit(1);
    if (!tower) throw new NotFoundException('Tower not found');
    try {
      const [floor] = await this.db.insert(schema.floors).values({
        societyId: principal.societyId,
        towerId,
        label: input.label,
        sortOrder: input.sortOrder,
      }).returning({ id: schema.floors.id, towerId: schema.floors.towerId, label: schema.floors.label, sortOrder: schema.floors.sortOrder });
      return floor;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('A floor with this label already exists in the tower');
      throw error;
    }
  }

  async createUnit(principal: AuthorizationPrincipal, towerId: string, floorId: string, unitNumber: string) {
    const [floor] = await this.db.select({ id: schema.floors.id }).from(schema.floors).where(and(
      eq(schema.floors.id, floorId),
      eq(schema.floors.towerId, towerId),
      eq(schema.floors.societyId, principal.societyId),
    )).limit(1);
    if (!floor) throw new NotFoundException('Floor not found in this tower');
    try {
      const [unit] = await this.db.insert(schema.units).values({
        societyId: principal.societyId,
        towerId,
        floorId,
        unitNumber,
      }).returning({ id: schema.units.id, towerId: schema.units.towerId, floorId: schema.units.floorId, unitNumber: schema.units.unitNumber });
      return unit;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('A unit with this number already exists in the tower');
      throw error;
    }
  }
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}
