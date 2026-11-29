import { describe, expect, it } from 'vitest';
import { assertAssignedOperator, assertWorkOrderTransition } from '../src/work-orders/work-order-policy.js';

describe('work order policy', () => {
  it('permits forward progress and terminal completion', () => {
    expect(() => assertWorkOrderTransition('planned', 'assigned')).not.toThrow();
    expect(() => assertWorkOrderTransition('in_progress', 'completed')).not.toThrow();
  });
  it('rejects reopening terminal work and unassigned operator access', () => {
    expect(() => assertWorkOrderTransition('completed', 'in_progress')).toThrow();
    expect(() => assertAssignedOperator(false, false)).toThrow();
    expect(() => assertAssignedOperator(false, true)).not.toThrow();
  });
});
