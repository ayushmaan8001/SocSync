import { BadRequestException, Body, Controller, Get, Headers, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthenticatedRequest, CsrfGuard, PermissionGuard, SessionGuard } from '../auth/auth.guards.js';
import { RequirePermission } from '../auth/permission.decorator.js';
import { assertSocietyScope } from '../auth/tenant-scope.js';
import { AnnouncementsService } from './announcements.service.js';

const audienceSchema = z.discriminatedUnion('scope', [
  z.object({ scope: z.literal('society') }).strict(),
  z.object({ scope: z.literal('tower'), towerId: z.string().uuid() }).strict(),
  z.object({ scope: z.literal('floor'), towerId: z.string().uuid(), floorId: z.string().uuid() }).strict(),
]);
const createSchema = z.object({
  title: z.string().trim().min(1).max(180),
  body: z.string().trim().min(1).max(20_000),
  audiences: z.array(audienceSchema).min(1).max(100),
}).strict();
const pageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});

@ApiTags('announcements')
@Controller('societies/:societyId/announcements')
@UseGuards(SessionGuard, PermissionGuard)
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Get()
  @RequirePermission('announcement.read')
  @ApiOperation({ summary: 'List announcements targeted to the active membership audience' })
  list(@Param('societyId') societyId: string, @Query() query: unknown, @Req() request: AuthenticatedRequest) {
    assertSocietyScope(request.principal, societyId);
    const page = pageSchema.safeParse(query);
    if (!page.success) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Invalid pagination', issues: page.error.issues.map(({ path, code }) => ({ path, code })) });
    return this.announcements.list(request.principal, page.data.limit, page.data.offset);
  }

  @Post()
  @UseGuards(CsrfGuard)
  @RequirePermission('announcement.create')
  @ApiOperation({ summary: 'Publish a society, tower or tower-associated floor announcement' })
  create(
    @Param('societyId') societyId: string,
    @Body() body: unknown,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    assertSocietyScope(request.principal, societyId);
    const input = createSchema.safeParse(body);
    if (!input.success) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Invalid announcement', issues: input.error.issues.map(({ path, code }) => ({ path, code })) });
    if (!idempotencyKey || idempotencyKey.length > 128) throw new BadRequestException('A valid Idempotency-Key header is required');
    return this.announcements.create(request.principal, input.data, idempotencyKey);
  }
}
