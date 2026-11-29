import { BadRequestException, Body, Controller, Get, Headers, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthenticatedRequest,CsrfGuard,PermissionGuard,SessionGuard } from '../auth/auth.guards.js';
import { RequirePermission } from '../auth/permission.decorator.js';
import { assertSocietyScope } from '../auth/tenant-scope.js';
import { FinanceService } from './finance.service.js';
const setting=z.object({aggregateVisibility:z.enum(['overall','tower','both','hidden']),societyFundVisible:z.boolean(),reason:z.string().trim().max(1000).optional()}).strict();
const entry=z.object({unitId:z.string().uuid().optional(),towerId:z.string().uuid().optional(),kind:z.enum(['assessed','collected','expense']),amountPaise:z.number().int().positive().max(1000000000),description:z.string().trim().min(1).max(300),period:z.string().max(24).optional()}).strict();
const page=z.object({limit:z.coerce.number().int().min(1).max(100).default(50),offset:z.coerce.number().int().min(0).max(10000).default(0)});
function parse<T>(s:z.ZodType<T>,v:unknown):T{const r=s.safeParse(v);if(!r.success)throw new BadRequestException({code:'VALIDATION_ERROR',message:'Invalid finance request',issues:r.error.issues.map(({path,code})=>({path,code}))});return r.data;}
@ApiTags('finance') @Controller('societies/:societyId/finance') @UseGuards(SessionGuard,PermissionGuard)
export class FinanceController{
 constructor(private readonly service:FinanceService){}
 @Get('summary') @RequirePermission('finance.summary.read') summary(@Param('societyId') id:string,@Req() r:AuthenticatedRequest){this.scope(id,r);return this.service.report(r.principal);}
 @Get('statement') @RequirePermission('finance.ledger.read.own') statement(@Param('societyId') id:string,@Query() q:unknown,@Req() r:AuthenticatedRequest){this.scope(id,r);const p=parse(page,q);return this.service.ownStatement(r.principal,p.limit,p.offset);}
 @Post('visibility') @UseGuards(CsrfGuard) @RequirePermission('finance.visibility.manage') configure(@Param('societyId') id:string,@Body() b:unknown,@Req() r:AuthenticatedRequest){this.scope(id,r);return this.service.configure(r.principal,parse(setting,b).aggregateVisibility,parse(setting,b).societyFundVisible,parse(setting,b).reason);}
 @Post('entries') @UseGuards(CsrfGuard) @RequirePermission('finance.ledger.manage') entry(@Param('societyId') id:string,@Body() b:unknown,@Headers('idempotency-key') k:string|undefined,@Req() r:AuthenticatedRequest){this.scope(id,r);if(!k||k.length>128)throw new BadRequestException('A valid Idempotency-Key header is required');return this.service.addEntry(r.principal,parse(entry,b),k);}
 @Get('audit') @RequirePermission('audit.read') audit(@Param('societyId') id:string,@Query() q:unknown,@Req() r:AuthenticatedRequest){this.scope(id,r);const p=parse(page,q);return this.service.auditRows(r.principal,p.limit,p.offset);}
 private scope(id:string,r:AuthenticatedRequest){assertSocietyScope(r.principal,id);}
}

