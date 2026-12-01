import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { AuthorizationPrincipal, authCookieNames } from './auth.schemas.js';
import { AuthService } from './auth.service.js';
import { REQUIRED_PERMISSION } from './permission.decorator.js';

export interface AuthenticatedRequest extends FastifyRequest {
  principal: AuthorizationPrincipal;
}

export function readCookie(request: FastifyRequest, name: string): string | undefined {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) {
      try {
        return decodeURIComponent(rest.join('='));
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.principal = await this.auth.authenticate(readCookie(request, authCookieNames.session));
    return true;
  }
}

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const origin = request.headers.origin;
    const configuredOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
    if (origin && origin !== configuredOrigin) throw new ForbiddenException('CSRF validation failed');

    const csrfHeader = request.headers['x-csrf-token'];
    const csrfToken = Array.isArray(csrfHeader) ? csrfHeader[0] : csrfHeader;
    await this.auth.validateCsrf(
      readCookie(request, authCookieNames.session) ?? readCookie(request, authCookieNames.csrfBootstrap),
      csrfToken,
      Boolean(readCookie(request, authCookieNames.session)),
    );
    return true;
  }
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<string>(REQUIRED_PERMISSION, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!permission) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.principal) throw new UnauthorizedException('Authentication required');
    if (!(await this.auth.hasPermission(request.principal, permission))) {
      throw new ForbiddenException('Permission denied');
    }
    return true;
  }
}

@Injectable()
export class BootstrapCsrfGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<FastifyRequest>();
    const origin = request.headers.origin;
    if (origin && origin !== (process.env.WEB_ORIGIN ?? 'http://localhost:3000')) throw new ForbiddenException('CSRF validation failed');
    const header = request.headers['x-csrf-token'];
    await this.auth.validateCsrf(readCookie(request, authCookieNames.csrfBootstrap), Array.isArray(header) ? header[0] : header, false);
    return true;
  }
}
