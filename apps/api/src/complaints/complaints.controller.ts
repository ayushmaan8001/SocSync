import { BadRequestException, Body, Controller, Get, Headers, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthenticatedRequest, CsrfGuard, PermissionGuard, SessionGuard } from '../auth/auth.guards.js';
import { RequirePermission } from '../auth/permission.decorator.js';
import { assertSocietyScope } from '../auth/tenant-scope.js';
import { ComplaintsService } from './complaints.service.js';

const createSchema = z.object({
  unitId: z.string().uuid().optional(),
  category: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(10_000),
  visibility: z.enum(['private', 'society', 'area']),
  identityVisibility: z.enum(['show', 'hide']).default('show'),
  audienceTowerId: z.string().uuid().optional(),
  audienceFloorId: z.string().uuid().optional(),
}).strict();
const pageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});
const commentSchema = z.object({ body: z.string().trim().min(1).max(10_000), internal: z.boolean().default(false) }).strict();
const assignmentSchema = z.object({ assigneeMembershipId: z.string().uuid() }).strict();
const statusSchema = z.object({ status: z.enum(['assigned', 'in_progress', 'resolved', 'closed']), reason: z.string().trim().max(1000).optional() }).strict();
const reopenSchema = z.object({ reason: z.string().trim().max(1000).optional() }).strict();
const feedbackSchema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(2000).optional() }).strict();

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Invalid complaint request', issues: parsed.error.issues.map(({ path, code }) => ({ path, code })) });
  return parsed.data;
}

@ApiTags('complaints')
@Controller('societies/:societyId/complaints')
@UseGuards(SessionGuard, PermissionGuard)
export class ComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  @Get()
  @RequirePermission('complaint.read')
  @ApiOperation({ summary: 'List complaints allowed by society role, ownership and audience visibility' })
  list(@Param('societyId') societyId: string, @Query() query: unknown, @Req() request: AuthenticatedRequest) {
    this.assertTenant(societyId, request);
    const page = parse(pageSchema, query);
    return this.complaints.list(request.principal, page.limit, page.offset);
  }

  @Post()
  @UseGuards(CsrfGuard)
  @RequirePermission('complaint.submit')
  @ApiOperation({ summary: 'Submit a complaint with private, society or area audience visibility' })
  create(
    @Param('societyId') societyId: string,
    @Body() body: unknown,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    this.assertTenant(societyId, request);
    if (!idempotencyKey || idempotencyKey.length > 128) throw new BadRequestException('A valid Idempotency-Key header is required');
    return this.complaints.create(request.principal, parse(createSchema, body), idempotencyKey);
  }

  @Get(':complaintId')
  @RequirePermission('complaint.read')
  @ApiOperation({ summary: 'Read an authorized complaint and visible comments/history' })
  get(@Param('societyId') societyId: string, @Param('complaintId') complaintId: string, @Req() request: AuthenticatedRequest) {
    this.assertTenant(societyId, request);
    return this.complaints.get(request.principal, complaintId);
  }

  @Post(':complaintId/comments')
  @UseGuards(CsrfGuard)
  @RequirePermission('complaint.read')
  @ApiOperation({ summary: 'Add a resident-visible or manager-only internal comment' })
  comment(
    @Param('societyId') societyId: string,
    @Param('complaintId') complaintId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    this.assertTenant(societyId, request);
    const input = parse(commentSchema, body);
    return this.complaints.comment(request.principal, complaintId, input.body, input.internal);
  }

  @Post(':complaintId/assignment')
  @UseGuards(CsrfGuard)
  @RequirePermission('complaint.manage')
  @ApiOperation({ summary: 'Assign a complaint to an active manager or maintenance manager in this society' })
  assign(
    @Param('societyId') societyId: string,
    @Param('complaintId') complaintId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    this.assertTenant(societyId, request);
    return this.complaints.assign(request.principal, complaintId, parse(assignmentSchema, body).assigneeMembershipId);
  }

  @Patch(':complaintId/status')
  @UseGuards(CsrfGuard)
  @RequirePermission('complaint.manage')
  @ApiOperation({ summary: 'Update complaint progress, resolution or closure' })
  status(
    @Param('societyId') societyId: string,
    @Param('complaintId') complaintId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    this.assertTenant(societyId, request);
    const input = parse(statusSchema, body);
    return this.complaints.changeStatus(request.principal, complaintId, input.status, input.reason);
  }

  @Post(':complaintId/reopen')
  @UseGuards(CsrfGuard)
  @RequirePermission('complaint.submit')
  @ApiOperation({ summary: 'Allow the original submitter to reopen a resolved complaint' })
  reopen(
    @Param('societyId') societyId: string,
    @Param('complaintId') complaintId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    this.assertTenant(societyId, request);
    return this.complaints.reopen(request.principal, complaintId, parse(reopenSchema, body).reason);
  }

  @Post(':complaintId/feedback')
  @UseGuards(CsrfGuard)
  @RequirePermission('complaint.submit')
  @ApiOperation({ summary: 'Submit one feedback rating after complaint resolution' })
  feedback(
    @Param('societyId') societyId: string,
    @Param('complaintId') complaintId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    this.assertTenant(societyId, request);
    const input = parse(feedbackSchema, body);
    return this.complaints.feedback(request.principal, complaintId, input.rating, input.comment);
  }

  private assertTenant(societyId: string, request: AuthenticatedRequest): void {
    assertSocietyScope(request.principal, societyId);
  }
}
