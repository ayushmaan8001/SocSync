import { BadRequestException, Body, Controller, Get, Headers, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthenticatedRequest, CsrfGuard, PermissionGuard, SessionGuard } from '../auth/auth.guards.js';
import { RequirePermission } from '../auth/permission.decorator.js';
import { assertSocietyScope } from '../auth/tenant-scope.js';
import { WorkOrdersService } from './work-orders.service.js';

const pageSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50), offset: z.coerce.number().int().min(0).max(10000).default(0) });
const createSchema = z.object({ title: z.string().trim().min(1).max(180), description: z.string().trim().min(1).max(10000), originComplaintId: z.string().uuid().optional(), audience: z.enum(['society', 'tower', 'floor']), towerId: z.string().uuid().optional(), floorId: z.string().uuid().optional(), priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal') }).strict();
const assignSchema = z.object({ membershipId: z.string().uuid() }).strict();
const updateSchema = z.object({ status: z.enum(['assigned', 'in_progress', 'completed', 'cancelled']), message: z.string().trim().min(1).max(5000), internal: z.boolean().default(false) }).strict();
function parse<T>(schema: z.ZodType<T>, body: unknown): T { const out = schema.safeParse(body); if (!out.success) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Invalid work order request', issues: out.error.issues.map(({ path, code }) => ({ path, code })) }); return out.data; }

@ApiTags('work-orders')
@Controller('societies/:societyId/work-orders')
@UseGuards(SessionGuard, PermissionGuard)
export class WorkOrdersController {
  constructor(private readonly service: WorkOrdersService) {}
  @Get() @RequirePermission('work_order.read') list(@Param('societyId') societyId: string, @Query() query: unknown, @Req() req: AuthenticatedRequest) { this.scope(societyId, req); const p = parse(pageSchema, query); return this.service.list(req.principal, p.limit, p.offset); }
  @Post() @UseGuards(CsrfGuard) @RequirePermission('work_order.manage') create(@Param('societyId') societyId: string, @Body() body: unknown, @Headers('idempotency-key') key: string | undefined, @Req() req: AuthenticatedRequest) { this.scope(societyId, req); if (!key || key.length > 128) throw new BadRequestException('A valid Idempotency-Key header is required'); return this.service.create(req.principal, parse(createSchema, body), key); }
  @Get(':workOrderId') @RequirePermission('work_order.read') get(@Param('societyId') societyId: string, @Param('workOrderId') id: string, @Req() req: AuthenticatedRequest) { this.scope(societyId, req); return this.service.get(req.principal, id); }
  @Post(':workOrderId/assignments') @UseGuards(CsrfGuard) @RequirePermission('work_order.manage') assign(@Param('societyId') societyId: string, @Param('workOrderId') id: string, @Body() body: unknown, @Req() req: AuthenticatedRequest) { this.scope(societyId, req); return this.service.assign(req.principal, id, parse(assignSchema, body).membershipId); }
  @Patch(':workOrderId/status') @UseGuards(CsrfGuard) @RequirePermission('work_order.manage') update(@Param('societyId') societyId: string, @Param('workOrderId') id: string, @Body() body: unknown, @Req() req: AuthenticatedRequest) { this.scope(societyId, req); const input = parse(updateSchema, body); return this.service.update(req.principal, id, input.status, input.message, input.internal); }
  private scope(id: string, req: AuthenticatedRequest) { assertSocietyScope(req.principal, id); }
}
