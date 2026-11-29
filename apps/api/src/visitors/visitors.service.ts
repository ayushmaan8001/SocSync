import { createHash, randomUUID } from 'node:crypto';
import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { AuthorizationPrincipal } from '../auth/auth.schemas.js';
import { DRIZZLE_DB } from '../database/database.module.js';
import * as s from '../database/schema/index.js';
type Db=NodePgDatabase<typeof s>;
@Injectable() export class VisitorsService{
 constructor(@Inject(DRIZZLE_DB) private readonly db:Db){}
 async create(p:AuthorizationPrincipal,input:{unitId:string;visitorName:string;visitorPhone?:string|undefined;validFrom:Date;expiresAt:Date},key:string){
  const owns=p.roleCodes.some(x=>x==='manager')||Boolean(await this.db.select({id:s.unitOccupancies.id}).from(s.unitOccupancies).where(and(eq(s.unitOccupancies.societyId,p.societyId),eq(s.unitOccupancies.membershipId,p.membershipId),eq(s.unitOccupancies.unitId,input.unitId),eq(s.unitOccupancies.status,'active'))).limit(1).then(x=>x.length));
  if(!owns)throw new ForbiddenException('Visitor pass can only be created for an occupied unit');
  if(input.expiresAt<=input.validFrom||input.expiresAt.getTime()-input.validFrom.getTime()>7*86400000)throw new ConflictException('Pass must have a valid window no longer than seven days');
  const [existing]=await this.db.select().from(s.visitorPasses).where(and(eq(s.visitorPasses.societyId,p.societyId),eq(s.visitorPasses.hostMembershipId,p.membershipId),eq(s.visitorPasses.idempotencyKey,key))).limit(1);
  if(existing){if(existing.unitId!==input.unitId||existing.visitorName!==input.visitorName||existing.visitorPhone!==(input.visitorPhone??null)||existing.validFrom.getTime()!==input.validFrom.getTime()||existing.expiresAt.getTime()!==input.expiresAt.getTime())throw new ConflictException('Idempotency key was already used for another visitor pass');return{id:existing.id,visitorName:existing.visitorName,validFrom:existing.validFrom,expiresAt:existing.expiresAt,qrToken:existing.id};}
  // The database UUID is generated with cryptographic randomness and is the opaque, unguessable QR bearer value.
  const id=randomUUID();const tokenHash=createHash('sha256').update(id).digest('hex');
  const [pass]=await this.db.insert(s.visitorPasses).values({id,societyId:p.societyId,hostMembershipId:p.membershipId,unitId:input.unitId,visitorName:input.visitorName,visitorPhone:input.visitorPhone??null,tokenHash,idempotencyKey:key,validFrom:input.validFrom,expiresAt:input.expiresAt}).returning({id:s.visitorPasses.id,visitorName:s.visitorPasses.visitorName,validFrom:s.visitorPasses.validFrom,expiresAt:s.visitorPasses.expiresAt});
  await this.audit(p,'visitor.pass.create','visitor_pass',pass!.id);return {...pass,qrToken:pass!.id};
 }
 async revoke(p:AuthorizationPrincipal,id:string){const [pass]=await this.db.select().from(s.visitorPasses).where(and(eq(s.visitorPasses.societyId,p.societyId),eq(s.visitorPasses.id,id))).limit(1);if(!pass)throw new NotFoundException('Visitor pass not found');if(pass.hostMembershipId!==p.membershipId&&!p.roleCodes.includes('manager'))throw new ForbiddenException();await this.db.update(s.visitorPasses).set({revokedAt:new Date()}).where(and(eq(s.visitorPasses.societyId,p.societyId),eq(s.visitorPasses.id,id)));await this.audit(p,'visitor.pass.revoke','visitor_pass',id);return{id,status:'revoked'};}
 async checkIn(p:AuthorizationPrincipal,token:string){
  const hash=createHash('sha256').update(token).digest('hex');
  return this.db.transaction(async tx=>{
   const [pass]=await tx.select().from(s.visitorPasses).where(and(eq(s.visitorPasses.societyId,p.societyId),eq(s.visitorPasses.tokenHash,hash))).for('update').limit(1);
   if(!pass)throw new NotFoundException('Visitor pass invalid');assertVisitorPassUsable(pass.revokedAt,pass.validFrom,pass.expiresAt,new Date());
   const [visit]=await tx.select().from(s.visitorVisits).where(and(eq(s.visitorVisits.societyId,p.societyId),eq(s.visitorVisits.passId,pass.id))).limit(1);if(visit)throw new ConflictException(visit.checkedOutAt?'Visitor pass already used':'Visitor already checked in');
   const [newVisit]=await tx.insert(s.visitorVisits).values({societyId:p.societyId,passId:pass.id,checkedInByMembershipId:p.membershipId}).returning({id:s.visitorVisits.id,checkedInAt:s.visitorVisits.checkedInAt});
   const contactRows=await tx.select({name:s.users.displayName,phone:s.users.phoneNumber,memberType:s.societyMemberships.memberType}).from(s.unitOccupancies).innerJoin(s.societyMemberships,and(eq(s.societyMemberships.societyId,s.unitOccupancies.societyId),eq(s.societyMemberships.id,s.unitOccupancies.membershipId))).innerJoin(s.users,eq(s.users.id,s.societyMemberships.userId)).where(and(eq(s.unitOccupancies.societyId,p.societyId),eq(s.unitOccupancies.unitId,pass.unitId),eq(s.unitOccupancies.status,'active')));
   await tx.insert(s.auditRecords).values({societyId:p.societyId,actorMembershipId:p.membershipId,action:'visitor.entry',resourceType:'visitor_visit',resourceId:newVisit!.id,metadata:{}});
   return{visitId:newVisit!.id,visitorName:pass.visitorName,visitorPhone:pass.visitorPhone,hostContacts:contactRows.filter(x=>['owner','tenant'].includes(x.memberType))};
  });
 }
 async checkOut(p:AuthorizationPrincipal,visitId:string){const [row]=await this.db.update(s.visitorVisits).set({checkedOutAt:new Date(),checkedOutByMembershipId:p.membershipId}).where(and(eq(s.visitorVisits.societyId,p.societyId),eq(s.visitorVisits.id,visitId),isNull(s.visitorVisits.checkedOutAt))).returning({id:s.visitorVisits.id,checkedOutAt:s.visitorVisits.checkedOutAt});if(!row)throw new NotFoundException('Active visitor visit not found');await this.audit(p,'visitor.exit','visitor_visit',visitId);return row;}
 private async audit(p:AuthorizationPrincipal,action:string,type:string,id:string){await this.db.insert(s.auditRecords).values({societyId:p.societyId,actorMembershipId:p.membershipId,action,resourceType:type,resourceId:id,metadata:{}});}
}
export function assertVisitorPassUsable(revokedAt:Date|null,validFrom:Date,expiresAt:Date,now:Date):void{if(revokedAt)throw new ConflictException('Visitor pass revoked');if(now<validFrom||now>=expiresAt)throw new ConflictException('Visitor pass is not currently valid');}
