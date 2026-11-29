import { describe, expect, it } from 'vitest';
import { householdRequestHash } from '../src/households/households.service.js';

describe('household request safety', () => {
  it('uses a stable payload hash for idempotent household-member creation', () => {
    const body = { name: 'Synthetic Family Member', relationship: 'parent' };
    expect(householdRequestHash('unit-1', body)).toBe(householdRequestHash('unit-1', body));
    expect(householdRequestHash('unit-1', body)).not.toBe(householdRequestHash('unit-2', body));
  });
});
