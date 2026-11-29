import { BadRequestException, Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { AuthenticatedRequest, CsrfGuard, PermissionGuard, SessionGuard } from '../auth/auth.guards.js';
import { RequirePermission } from '../auth/permission.decorator.js';
import { assertSocietyScope } from '../auth/tenant-scope.js';
import { SocietiesService } from './societies.service.js';

const towerInput = z.object({ name: z.string().trim().min(1).max(100), code: z.string().trim().min(1).max(24) }).strict();
const floorInput = z.object({ label: z.string().trim().min(1).max(32), sortOrder: z.number().int().min(-100).max(1000) }).strict();
const unitInput = z.object({ unitNumber: z.string().trim().min(1).max(32) }).strict();

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Invalid request', issues: result.error.issues.map(({ path, code }) => ({ path, code })) });
  return result.data;
}

@ApiTags('societies')
@Controller('societies/:societyId')
@UseGuards(SessionGuard, PermissionGuard)
export class SocietiesController {
  constructor(private readonly societies: SocietiesService) {}

  @Get('structure')
  @RequirePermission('society.read')
  @ApiOperation({ summary: 'Read the active membership society structure' })
  structure(@Param('societyId') societyId: string, @Req() request: AuthenticatedRequest) {
    assertSocietyScope(request.principal, societyId);
    return this.societies.structure(request.principal);
  }

  @Post('towers')
  @UseGuards(CsrfGuard)
  @RequirePermission('society.structure.manage')
  @ApiOperation({ summary: 'Add a tower to the active society' })
  createTower(@Param('societyId') societyId: string, @Body() body: unknown, @Req() request: AuthenticatedRequest) {
    assertSocietyScope(request.principal, societyId);
    return this.societies.createTower(request.principal, parse(towerInput, body));
  }

  @Post('towers/:towerId/floors')
  @UseGuards(CsrfGuard)
  @RequirePermission('society.structure.manage')
  @ApiOperation({ summary: 'Add a floor under a tower in the active society' })
  createFloor(
    @Param('societyId') societyId: string,
    @Param('towerId') towerId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    assertSocietyScope(request.principal, societyId);
    return this.societies.createFloor(request.principal, towerId, parse(floorInput, body));
  }

  @Post('towers/:towerId/floors/:floorId/units')
  @UseGuards(CsrfGuard)
  @RequirePermission('society.structure.manage')
  @ApiOperation({ summary: 'Add a unit to a floor explicitly associated with the tower' })
  createUnit(
    @Param('societyId') societyId: string,
    @Param('towerId') towerId: string,
    @Param('floorId') floorId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    assertSocietyScope(request.principal, societyId);
    return this.societies.createUnit(request.principal, towerId, floorId, parse(unitInput, body).unitNumber);
  }
}
