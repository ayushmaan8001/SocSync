import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthService } from './auth.service.js';
import { authCookieNames, loginSchema } from './auth.schemas.js';
import { AuthenticatedRequest, BootstrapCsrfGuard, CsrfGuard, readCookie, SessionGuard } from './auth.guards.js';

@ApiTags('authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('csrf')
  @ApiOperation({ summary: 'Create a short-lived CSRF bootstrap token for login' })
  async csrf(@Res({ passthrough: true }) reply: FastifyReply) {
    const bootstrap = await this.auth.createCsrfBootstrap();
    reply.header('Set-Cookie', this.cookie(authCookieNames.csrfBootstrap, bootstrap.sessionId, 600));
    reply.header('Cache-Control', 'no-store');
    return { csrfToken: bootstrap.token };
  }

  @Post('login')
  @UseGuards(BootstrapCsrfGuard)
  @ApiOperation({ summary: 'Create a secure society-scoped development session' })
  async login(
    @Body() body: unknown,
    @Req() request: FastifyRequest,
    @Headers('x-csrf-token') csrfToken: string | undefined,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const input = loginSchema.safeParse(body);
    if (!input.success) throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: 'Invalid login request',
      issues: input.error.issues.map(({ path, code }) => ({ path, code })),
    });
    if (!csrfToken) throw new BadRequestException('CSRF token required');

    const bootstrapId = readCookie(request, authCookieNames.csrfBootstrap);
    if (!bootstrapId) throw new BadRequestException('CSRF bootstrap cookie required');
    const result = await this.auth.login(input.data.email, input.data.password, bootstrapId, request.ip);
    reply.header('Set-Cookie', [
      this.cookie(authCookieNames.session, result.sessionId, 8 * 60 * 60),
      this.cookie(authCookieNames.csrfBootstrap, '', 0),
    ]);
    reply.header('Cache-Control', 'no-store');
    return { user: this.safePrincipal(result.principal), csrfToken: result.csrfToken };
  }

  @Get('session')
  @UseGuards(SessionGuard)
  @ApiOperation({ summary: 'Return the active user and society roles' })
  session(@Req() request: AuthenticatedRequest) {
    return { user: this.safePrincipal(request.principal), csrfToken: request.principal.csrfToken };
  }

  @Post('logout')
  @UseGuards(SessionGuard, CsrfGuard)
  @ApiOperation({ summary: 'Revoke the active session' })
  async logout(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) reply: FastifyReply) {
    const sessionId = readCookie(request, authCookieNames.session);
    if (!sessionId) throw new BadRequestException('Session cookie required');
    await this.auth.logout(sessionId);
    reply.header('Set-Cookie', this.cookie(authCookieNames.session, '', 0));
    reply.header('Cache-Control', 'no-store');
    return { status: 'logged_out' as const };
  }

  private safePrincipal(principal: AuthenticatedRequest['principal'] | Awaited<ReturnType<AuthService['authenticate']>>) {
    return {
      id: principal.userId,
      displayName: principal.displayName,
      email: principal.email,
      society: { id: principal.societyId, name: principal.societyName },
      roles: principal.roleCodes,
      sessionExpiresAt: principal.expiresAt,
    };
  }

  private cookie(name: string, value: string, maxAge: number): string {
    return [
      `${name}=${encodeURIComponent(value)}`,
      'Path=/api/v1',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${maxAge}`,
      ...(this.auth.cookieSecure() ? ['Secure'] : []),
    ].join('; ');
  }
}
