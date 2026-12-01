import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AuthenticatedRequest, BootstrapCsrfGuard, CsrfGuard, PermissionGuard, SessionGuard } from '../auth/auth.guards.js';
import { AuthService } from '../auth/auth.service.js';
import { RequirePermission } from '../auth/permission.decorator.js';
import { assertSocietyScope } from '../auth/tenant-scope.js';
import { PeopleService } from './people.service.js';
import { assertManagerActor, managedRoles } from './people.policy.js';

const role = z.enum(['owner', 'tenant', 'security_guard', 'security_supervisor', 'treasurer', 'maintenance_manager', 'committee_member', 'vendor']);
const assignment = z.object({ role, unitId: z.string().uuid().optional() }).strict();
const create = assignment.extend({ displayName: z.string().trim().min(1).max(160), email: z.string().trim().email().max(254).transform(v => v.toLowerCase()), phoneNumber: z.string().trim().min(6).max(30).optional() });
const pagination = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20), offset: z.coerce.number().int().min(0).max(10000).default(0) });
const status = z.object({ status: z.enum(['active', 'suspended', 'ended']) }).strict();
const setup = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/), password: z.string().min(12).max(128) }).strict();
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'Check the account details and try again', issues: result.error.issues.map(({ path, code }) => ({ path, code })) });
  return result.data;
}

@ApiTags('people and access')
@Controller('societies/:societyId/people')
@UseGuards(SessionGuard, PermissionGuard)
@RequirePermission('people.manage')
export class PeopleController {
  constructor(private readonly people: PeopleService) {}
  @Get()
  @ApiOperation({ summary: 'List society people without credentials or setup tokens' })
  list(@Param('societyId') societyId: string, @Query() query: unknown, @Req() req: AuthenticatedRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    this.scope(societyId, req); reply.header('Cache-Control', 'no-store'); const page = parse(pagination, query);
    return this.people.list(req.principal, page.limit, page.offset);
  }
  @Get('roles')
  @ApiOperation({ summary: 'List roles assignable by a society manager; excludes manager and family roles' })
  roles(@Param('societyId') societyId: string, @Req() req: AuthenticatedRequest) { this.scope(societyId, req); return { items: managedRoles }; }
  @Get('activity')
  @ApiOperation({ summary: 'Read the latest 50 account audit actions within the society' })
  activity(@Param('societyId') societyId: string, @Req() req: AuthenticatedRequest) { this.scope(societyId, req); return this.people.activity(req.principal); }
  @Post()
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: 'Create a society account and return its one-time password setup token' })
  create(@Param('societyId') societyId: string, @Body() body: unknown, @Req() req: AuthenticatedRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    this.scope(societyId, req); reply.header('Cache-Control', 'no-store'); return this.people.create(req.principal, parse(create, body));
  }
  @Patch(':membershipId')
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: 'Change role or tenant unit without transferring property ownership' })
  update(@Param('societyId') societyId: string, @Param('membershipId') id: string, @Body() body: unknown, @Req() req: AuthenticatedRequest) {
    this.scope(societyId, req); return this.people.update(req.principal, parse(z.string().uuid(), id), parse(assignment, body));
  }
  @Post(':membershipId/access')
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: 'Suspend, reactivate or end society access while retaining historical records' })
  access(@Param('societyId') societyId: string, @Param('membershipId') id: string, @Body() body: unknown, @Req() req: AuthenticatedRequest) {
    this.scope(societyId, req); return this.people.access(req.principal, parse(z.string().uuid(), id), parse(status, body).status);
  }
  @Post(':membershipId/setup-link')
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: 'Invalidate old setup links and sessions; return a fresh 24-hour setup token' })
  link(@Param('societyId') societyId: string, @Param('membershipId') id: string, @Req() req: AuthenticatedRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    this.scope(societyId, req); reply.header('Cache-Control', 'no-store'); return this.people.setupLink(req.principal, parse(z.string().uuid(), id));
  }
  private scope(societyId: string, req: AuthenticatedRequest) { assertManagerActor(req.principal.roleCodes); assertSocietyScope(req.principal, parse(z.string().uuid(), societyId)); }
}

@ApiTags('authentication')
@Controller('auth')
export class PasswordSetupController {
  constructor(private readonly people: PeopleService, private readonly auth: AuthService) {}
  @Post('password-setup')
  @UseGuards(BootstrapCsrfGuard)
  @ApiOperation({ summary: 'Consume an unexpired setup token once and set an Argon2id password' })
  async setup(@Body() body: unknown, @Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    reply.header('Cache-Control', 'no-store');
    await this.auth.limitPasswordSetup(req.ip);
    const input = parse(setup, body); return this.people.completeSetup(input.token, input.password);
  }
}
