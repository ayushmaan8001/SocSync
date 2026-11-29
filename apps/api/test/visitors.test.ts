import { describe, expect, it } from 'vitest';
import { assertVisitorPassUsable } from '../src/visitors/visitors.service.js';

describe('visitor pass validation', () => {
  const from = new Date('2026-11-28T10:00:00Z');
  const until = new Date('2026-11-28T12:00:00Z');
  it('accepts a non-revoked pass inside its time window', () => expect(() => assertVisitorPassUsable(null, from, until, new Date('2026-11-28T11:00:00Z'))).not.toThrow());
  it('rejects expired and revoked passes', () => {
    expect(() => assertVisitorPassUsable(null, from, until, until)).toThrow();
    expect(() => assertVisitorPassUsable(new Date(), from, until, new Date('2026-11-28T11:00:00Z'))).toThrow();
  });
});
