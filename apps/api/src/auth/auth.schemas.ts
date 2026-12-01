import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(256),
}).strict();

export type LoginInput = z.infer<typeof loginSchema>;

export const authCookieNames = {
  session: 'socsync_session',
  csrfBootstrap: 'socsync_csrf_session',
} as const;

export const sessionLifetimeSeconds = 8 * 60 * 60;
export const csrfLifetimeSeconds = 10 * 60;

export interface SessionRecord {
  authVersion?: number;
  userId: string;
  membershipId: string;
  societyId: string;
  csrfToken: string;
  expiresAt: string;
}

export interface AuthorizationPrincipal extends SessionRecord {
  displayName: string;
  email: string;
  societyName: string;
  roleCodes: string[];
}
