import { z } from 'zod';

export const apiBaseUrlSchema = z.object({
  apiBaseUrl: z.url().max(300),
});

export const healthResponseSchema = z.object({
  status: z.enum(['ready', 'unavailable']),
  checks: z.object({
    database: z.enum(['up', 'down']),
    valkey: z.enum(['up', 'down']),
  }),
});

export type ApiBaseUrlInput = z.infer<typeof apiBaseUrlSchema>;
