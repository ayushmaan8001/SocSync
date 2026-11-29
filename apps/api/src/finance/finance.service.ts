import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { AuthorizationPrincipal } from '../auth/auth.schemas.js';
import { DRIZZLE_DB } from '../database/database.module.js';
import * as s from '../database/schema/index.js';
type Db = NodePgDatabase<typeof s>;

@Injectable()
export class FinanceService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Db) {}
  async visibility(principal: AuthorizationPrincipal) {
    const [setting] = await this.db.select().from(s.financeVisibilitySettings).where(eq(s.financeVisibilitySettings.societyId, principal.societyId)).limit(1);
    return setting ?? { aggregateVisibility: 'hidden', societyFundVisible: false, reason: null };
  }
  async configure(principal: AuthorizationPrincipal, aggregateVisibility: 'overall'|'tower'|'both'|'hidden', societyFundVisible: boolean, reason?: string) {
    return this.db.transaction(async(tx)=>{const [row] = await tx.insert(s.financeVisibilitySettings).values({ societyId: principal.societyId, aggregateVisibility, societyFundVisible, reason: reason ?? null, updatedByMembershipId: principal.membershipId, updatedAt: new Date() }).onConflictDoUpdate({ target: s.financeVisibilitySettings.societyId, set: { aggregateVisibility, societyFundVisible, reason: reason ?? null, updatedByMembershipId: principal.membershipId, updatedAt: new Date() } }).returning();await tx.insert(s.auditRecords).values({societyId:principal.societyId,actorMembershipId:principal.membershipId,action:'finance.visibility.configure',resourceType:'finance_visibility_settings',resourceId:principal.societyId,metadata:{aggregateVisibility,societyFundVisible}});return row;});
  }
  async addEntry(principal: AuthorizationPrincipal, input: {unitId?: string | undefined; towerId?: string | undefined; kind:'assessed'|'collected'|'expense'; amountPaise:number; description:string; period?:string | undefined}, key: string) {
    if (input.unitId) {
      const [unit] = await this.db.select({id:s.units.id,towerId:s.units.towerId}).from(s.units).where(and(eq(s.units.societyId,principal.societyId),eq(s.units.id,input.unitId))).limit(1);
      if (!unit) throw new NotFoundException('Unit not found in this society');
      if (input.towerId && input.towerId !== unit.towerId) throw new ConflictException('Tower does not match unit');
      input.towerId = unit.towerId;
    }
    const [existing] = await this.db.select().from(s.maintenanceLedgerEntries).where(and(eq(s.maintenanceLedgerEntries.societyId,principal.societyId),eq(s.maintenanceLedgerEntries.createdByMembershipId,principal.membershipId),eq(s.maintenanceLedgerEntries.idempotencyKey,key))).limit(1);
    if (existing) {
      if (existing.kind !== input.kind || existing.amountPaise !== input.amountPaise || existing.description !== input.description || existing.unitId !== (input.unitId ?? null) || existing.towerId !== (input.towerId ?? null) || existing.period !== (input.period ?? null)) throw new ConflictException('Idempotency key was already used for another entry');
      return existing;
    }
    return this.db.transaction(async(tx)=>{const [row] = await tx.insert(s.maintenanceLedgerEntries).values({ societyId:principal.societyId, unitId:input.unitId ?? null, towerId:input.towerId ?? null, kind:input.kind, amountPaise:input.amountPaise, description:input.description, period:input.period ?? null, createdByMembershipId:principal.membershipId, idempotencyKey:key }).returning();await tx.insert(s.auditRecords).values({societyId:principal.societyId,actorMembershipId:principal.membershipId,action:`finance.${input.kind}`,resourceType:'maintenance_ledger_entry',resourceId:row!.id,metadata:{}});return row;});
  }
  async report(principal: AuthorizationPrincipal) {
    const settings = await this.visibility(principal);
    const isManager = principal.roleCodes.includes('manager') || principal.roleCodes.includes('treasurer');
    if (!isManager && settings.aggregateVisibility === 'hidden' && !settings.societyFundVisible) return { aggregateVisibility:'hidden', societyFundVisible:false, explanatoryMessage:'Management has disabled financial visibility for residents.', reason:settings.reason ?? null };
    const rows = await this.db.select({kind:s.maintenanceLedgerEntries.kind, amount:s.maintenanceLedgerEntries.amountPaise, towerId:s.maintenanceLedgerEntries.towerId}).from(s.maintenanceLedgerEntries).where(eq(s.maintenanceLedgerEntries.societyId,principal.societyId));
    const totals = (entries: typeof rows) => aggregateLedger(entries);
    const visibility = settings.aggregateVisibility as string;
    const overall = isManager || ['overall','both'].includes(visibility) ? totals(rows) : null;
    const towerWise = isManager || ['tower','both'].includes(visibility) ? [...new Set(rows.map(x=>x.towerId).filter((id):id is string=>Boolean(id)))].map(towerId=>({towerId,...totals(rows.filter(x=>x.towerId===towerId))})) : null;
    const fund = isManager || settings.societyFundVisible ? rows.reduce((a,x)=>a+(x.kind==='collected'?x.amount:x.kind==='expense'?-x.amount:0),0) : null;
    return { aggregateVisibility:visibility, societyFundVisible:isManager||settings.societyFundVisible, overall, towerWise, societyFundBalancePaise:fund, reason:settings.reason ?? null };
  }
  async ownStatement(principal: AuthorizationPrincipal, limit:number, offset:number) {
    const occupancies = await this.db.select({unitId:s.unitOccupancies.unitId}).from(s.unitOccupancies).where(and(eq(s.unitOccupancies.societyId,principal.societyId),eq(s.unitOccupancies.membershipId,principal.membershipId),eq(s.unitOccupancies.status,'active')));
    const ids=occupancies.map(x=>x.unitId); if(!ids.length)return {items:[],limit,offset,hasMore:false};
    const rows=await this.db.select().from(s.maintenanceLedgerEntries).where(and(eq(s.maintenanceLedgerEntries.societyId,principal.societyId),inArray(s.maintenanceLedgerEntries.unitId,ids))).orderBy(desc(s.maintenanceLedgerEntries.createdAt)).limit(limit+1).offset(offset);
    return {items:rows.slice(0,limit),limit,offset,hasMore:rows.length>limit};
  }
  async auditRows(principal:AuthorizationPrincipal,limit:number,offset:number){if(!principal.roleCodes.includes('manager')&&!principal.roleCodes.includes('treasurer'))throw new ForbiddenException();const rows=await this.db.select().from(s.auditRecords).where(eq(s.auditRecords.societyId,principal.societyId)).orderBy(desc(s.auditRecords.createdAt)).limit(limit+1).offset(offset);return {items:rows.slice(0,limit),limit,offset,hasMore:rows.length>limit};}
}
export function aggregateLedger(rows:{kind:string;amount:number}[]){const sum=(kind:string)=>rows.filter(x=>x.kind===kind).reduce((n,x)=>n+x.amount,0);return{assessedPaise:sum('assessed'),collectedPaise:sum('collected'),expensesPaise:sum('expense'),outstandingPaise:Math.max(0,sum('assessed')-sum('collected'))};}
