import { describe, expect, it } from 'vitest';
import { ConflictException, ForbiddenException } from '@nestjs/common';
import { assertCanReopen, assertManagerTransition, projectComplaint } from '../src/complaints/complaint-policy.js';

describe('complaint policy', () => {
  it('allows manager progress transitions and rejects invalid state jumps', () => {
    expect(() => assertManagerTransition('submitted', 'assigned')).not.toThrow();
    expect(() => assertManagerTransition('in_progress', 'resolved')).not.toThrow();
    expect(() => assertManagerTransition('closed', 'in_progress')).toThrow(ConflictException);
  });

  it('lets only the submitter reopen a resolved complaint', () => {
    expect(() => assertCanReopen('resolved', true)).not.toThrow();
    expect(() => assertCanReopen('resolved', false)).toThrow(ForbiddenException);
    expect(() => assertCanReopen('closed', true)).toThrow(ForbiddenException);
  });

  it('redacts hidden submitter identity and unit from resident projections but not manager views', () => {
    const complaint = {
      id: 'complaint-1', submitterMembershipId: 'member-1', unitId: 'unit-1',
      identityVisibility: 'hide' as const, title: 'Synthetic issue',
    };
    const publicView = projectComplaint(complaint, false, false);
    expect(publicView).not.toHaveProperty('submitterMembershipId');
    expect(publicView).not.toHaveProperty('unitId');
    expect(publicView.submitterLabel).toBe('Anonymous resident');
    expect(projectComplaint(complaint, true, false)).toHaveProperty('submitterMembershipId', 'member-1');
  });
});
