import { BadRequestException, Body, Controller, Get, Headers, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthenticatedRequest, CsrfGuard, PermissionGuard, SessionGuard } from '../auth/auth.guards.js';
import { RequirePermission } from '../auth/permission.decorator.js';
import { assertSocietyScope } from '../auth/tenant-scope.js';
import { HouseholdsService } from './households.service.js';

const memberInput = z.object({
  name: z.string().trim().min(1).max(120),
  relationship: z.string().trim().min(1).max(64),
}).strict();
const pageInput = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  unitId: z.string().uuid().optional(),
});

@ApiTags('households')
@Controller('societies/:societyId')
@UseGuards(SessionGuard, PermissionGuard)
export class HouseholdsController {
  constructor(private readonly households: HouseholdsService) {}

  @Get('household-members')
  @RequirePermission('household.read')
  @ApiOperation({ summary: 'List authorized household members with bounded pagination' })
  list(@Param('societyId') societyId: string, @Query() query: unknown, @Req() request: AuthenticatedRequest) {
    assertSocietyScope(request.principal, societyId);
    const options = pageInput.safeParse(query);
    if (!options.success) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Invalid pagination', issues: options.error.issues.map(({ path, code }) => ({ path, code })) });
    return this.households.list(request.principal, options.data);
  }

  @Post('units/:unitId/household-members')
  @UseGuards(CsrfGuard)
  @RequirePermission('household.member.add')
  @ApiOperation({ summary: 'Add a synthetic household member to an authorized unit' })
  add(
    @Param('societyId') societyId: string,
    @Param('unitId') unitId: string,
    @Body() body: unknown,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    assertSocietyScope(request.principal, societyId);
    const input = memberInput.safeParse(body);
    if (!input.success) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Invalid household member', issues: input.error.issues.map(({ path, code }) => ({ path, code })) });
    if (!idempotencyKey || idempotencyKey.length > 128) throw new BadRequestException('A valid Idempotency-Key header is required');
    return this.households.add(request.principal, unitId, input.data, idempotencyKey);
  }
}
