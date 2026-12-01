import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq } from 'drizzle-orm';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Redis } from 'ioredis';
import { DRIZZLE_DB, VALKEY_CLIENT } from '../database/database.module.js';
import * as schema from '../database/schema/index.js';
import { verifyPassword } from './password-hasher.js';
import {
  AuthorizationPrincipal,
  csrfLifetimeSeconds,
  SessionRecord,
  sessionLifetimeSeconds,
} from './auth.schemas.js';
import { Inject } from '@nestjs/common';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

type Database = NodePgDatabase<typeof schema>;

function digest(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function newOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE_DB) private readonly db: Database,
    @Inject(VALKEY_CLIENT) private readonly valkey: Redis,
    private readonly config: ConfigService,
  ) {}

  async createCsrfBootstrap(): Promise<{ sessionId: string; token: string }> {
    const sessionId = newOpaqueToken();
    const token = newOpaqueToken();
    await this.valkey.set(this.csrfKey(sessionId), token, 'EX', csrfLifetimeSeconds);
    return { sessionId, token };
  }

  async validateCsrf(cookieSessionId: string | undefined, token: string | undefined, authenticated: boolean): Promise<void> {
    if (!cookieSessionId || !token) throw new ForbiddenException('CSRF validation failed');

    const key = authenticated ? this.sessionKey(cookieSessionId) : this.csrfKey(cookieSessionId);
    const raw = await this.valkey.get(key);
    if (!raw) throw new ForbiddenException('CSRF validation failed');

    const expected = authenticated ? this.parseSession(raw)?.csrfToken : raw;
    if (!expected || !constantTimeMatch(expected, token)) {
      throw new ForbiddenException('CSRF validation failed');
    }
  }

  async login(email: string, password: string, csrfSessionId: string, ipAddress: string): Promise<{
    sessionId: string;
    csrfToken: string;
    principal: AuthorizationPrincipal;
  }> {
    await this.applyLoginLimit(email, ipAddress);

    const [user] = await this.db.select().from(schema.users)
      .where(and(eq(schema.users.email, email), eq(schema.users.status, 'active'))).limit(1);
    const validPassword = user && !user.passwordSetupRequired ? await verifyPassword(user.passwordHash, password) : false;
    if (!user || !validPassword) throw new UnauthorizedException('Invalid email or password');

    const memberships = await this.db.select({
      membershipId: schema.societyMemberships.id,
      societyId: schema.societyMemberships.societyId,
      societyName: schema.societies.name,
      authVersion: schema.societyMemberships.authVersion,
    }).from(schema.societyMemberships)
      .innerJoin(schema.societies, eq(schema.societies.id, schema.societyMemberships.societyId))
      .where(and(
        eq(schema.societyMemberships.userId, user.id),
        eq(schema.societyMemberships.status, 'active'),
        eq(schema.societies.status, 'active'),
      ));

    const membership = memberships[0];
    if (!membership) throw new UnauthorizedException('No active society membership');
    // Recheck after capturing membership version: concurrent reset cannot attach an old password to a new session version.
    const [currentUser] = await this.db.select({ passwordHash: schema.users.passwordHash, passwordSetupRequired: schema.users.passwordSetupRequired }).from(schema.users).where(eq(schema.users.id, user.id));
    if (!currentUser || currentUser.passwordSetupRequired || currentUser.passwordHash !== user.passwordHash) throw new UnauthorizedException('Invalid email or password');

    const sessionId = newOpaqueToken();
    const csrfToken = newOpaqueToken();
    const record: SessionRecord = {
      userId: user.id,
      membershipId: membership.membershipId,
      authVersion: membership.authVersion,
      societyId: membership.societyId,
      csrfToken,
      expiresAt: new Date(Date.now() + sessionLifetimeSeconds * 1000).toISOString(),
    };

    await this.valkey.set(this.sessionKey(sessionId), JSON.stringify(record), 'EX', sessionLifetimeSeconds);
    await this.valkey.del(this.csrfKey(csrfSessionId));
    await this.db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));

    const principal = await this.loadPrincipal(record);
    if (!principal) {
      await this.valkey.del(this.sessionKey(sessionId));
      throw new UnauthorizedException('Unable to establish a valid session');
    }
    return { sessionId, csrfToken, principal };
  }

  async authenticate(sessionId: string | undefined): Promise<AuthorizationPrincipal> {
    if (!sessionId) throw new UnauthorizedException('Authentication required');
    const raw = await this.valkey.get(this.sessionKey(sessionId));
    const record = raw ? this.parseSession(raw) : null;
    if (!record || Date.parse(record.expiresAt) <= Date.now()) {
      if (raw) await this.valkey.del(this.sessionKey(sessionId));
      throw new UnauthorizedException('Session expired');
    }
    const principal = await this.loadPrincipal(record);
    if (!principal) {
      await this.valkey.del(this.sessionKey(sessionId));
      throw new UnauthorizedException('Session expired');
    }
    return principal;
  }

  async logout(sessionId: string): Promise<void> {
    await this.valkey.del(this.sessionKey(sessionId));
  }

  async hasPermission(principal: AuthorizationPrincipal, permissionCode: string): Promise<boolean> {
    const grants = await this.db.select({ code: schema.rolePermissions.permissionCode })
      .from(schema.membershipRoleAssignments)
      .innerJoin(schema.societyRoles, and(
        eq(schema.societyRoles.societyId, schema.membershipRoleAssignments.societyId),
        eq(schema.societyRoles.id, schema.membershipRoleAssignments.roleId),
      ))
      .innerJoin(schema.rolePermissions, and(
        eq(schema.rolePermissions.societyId, schema.societyRoles.societyId),
        eq(schema.rolePermissions.roleId, schema.societyRoles.id),
      ))
      .where(and(
        eq(schema.membershipRoleAssignments.societyId, principal.societyId),
        eq(schema.membershipRoleAssignments.membershipId, principal.membershipId),
        eq(schema.membershipRoleAssignments.status, 'active'),
        eq(schema.rolePermissions.permissionCode, permissionCode),
      )).limit(1);
    return grants.length > 0;
  }

  private async loadPrincipal(record: SessionRecord): Promise<AuthorizationPrincipal | null> {
    const [row] = await this.db.select({
      userId: schema.users.id,
      email: schema.users.email,
      displayName: schema.users.displayName,
      membershipId: schema.societyMemberships.id,
      societyId: schema.societies.id,
      societyName: schema.societies.name,
      authVersion: schema.societyMemberships.authVersion,
    }).from(schema.societyMemberships)
      .innerJoin(schema.users, eq(schema.users.id, schema.societyMemberships.userId))
      .innerJoin(schema.societies, eq(schema.societies.id, schema.societyMemberships.societyId))
      .where(and(
        eq(schema.societyMemberships.id, record.membershipId),
        eq(schema.societyMemberships.societyId, record.societyId),
        eq(schema.societyMemberships.userId, record.userId),
        eq(schema.societyMemberships.status, 'active'),
        eq(schema.users.status, 'active'),
        eq(schema.users.passwordSetupRequired, false),
        eq(schema.societies.status, 'active'),
      )).limit(1);
    if (!row || row.authVersion !== (record.authVersion ?? 0)) return null;

    const roles = await this.db.select({ code: schema.societyRoles.code })
      .from(schema.membershipRoleAssignments)
      .innerJoin(schema.societyRoles, and(
        eq(schema.societyRoles.societyId, schema.membershipRoleAssignments.societyId),
        eq(schema.societyRoles.id, schema.membershipRoleAssignments.roleId),
      ))
      .where(and(
        eq(schema.membershipRoleAssignments.societyId, record.societyId),
        eq(schema.membershipRoleAssignments.membershipId, record.membershipId),
        eq(schema.membershipRoleAssignments.status, 'active'),
      ));
    if (!roles.length) return null;

    return {
      ...record,
      userId: row.userId,
      membershipId: row.membershipId,
      societyId: row.societyId,
      email: row.email,
      displayName: row.displayName,
      societyName: row.societyName,
      roleCodes: roles.map((role) => role.code),
    };
  }

  private parseSession(raw: string): SessionRecord | null {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) return null;
      const value = parsed as Record<string, unknown>;
      if (typeof value.userId !== 'string' || typeof value.membershipId !== 'string'
        || typeof value.societyId !== 'string' || typeof value.csrfToken !== 'string'
        || typeof value.expiresAt !== 'string'
        || (value.authVersion !== undefined && (!Number.isSafeInteger(value.authVersion) || Number(value.authVersion) < 0))) return null;
      return {
        userId: value.userId,
        authVersion: typeof value.authVersion === 'number' ? value.authVersion : 0,
        membershipId: value.membershipId,
        societyId: value.societyId,
        csrfToken: value.csrfToken,
        expiresAt: value.expiresAt,
      };
    } catch {
      return null;
    }
  }

  private sessionKey(sessionId: string): string {
    return `socsync:session:${digest(sessionId)}`;
  }

  private csrfKey(sessionId: string): string {
    return `socsync:csrf:${digest(sessionId)}`;
  }

  private async applyLoginLimit(email: string, ipAddress: string): Promise<void> {
    const limitKey = `socsync:login-limit:${digest(`${ipAddress}:${email}`)}`;
    const attempts = await this.valkey.incr(limitKey);
    if (attempts === 1) await this.valkey.expire(limitKey, 15 * 60);
    if (attempts > 10) throw new HttpException('Too many login attempts', HttpStatus.TOO_MANY_REQUESTS);
  }

  async limitPasswordSetup(ipAddress: string): Promise<void> {
    const key = `socsync:setup-limit:${digest(ipAddress)}`;
    const attempts = await this.valkey.incr(key);
    if (attempts === 1) await this.valkey.expire(key, 15 * 60);
    if (attempts > 20) throw new HttpException('Too many setup attempts', HttpStatus.TOO_MANY_REQUESTS);
  }

  cookieSecure(): boolean {
    return this.config.get<string>('NODE_ENV') === 'production';
  }
}

function constantTimeMatch(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
