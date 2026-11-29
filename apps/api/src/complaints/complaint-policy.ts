import { ForbiddenException, ConflictException } from '@nestjs/common';

export type ComplaintStatus = 'submitted' | 'assigned' | 'in_progress' | 'resolved' | 'reopened' | 'closed';
export type ComplaintIdentityVisibility = 'show' | 'hide';

const managerTransitions: Record<ComplaintStatus, ComplaintStatus[]> = {
  submitted: ['assigned', 'in_progress', 'resolved'],
  assigned: ['in_progress', 'resolved'],
  in_progress: ['resolved'],
  resolved: ['closed'],
  reopened: ['assigned', 'in_progress', 'resolved'],
  closed: [],
};

export function assertManagerTransition(from: ComplaintStatus, to: ComplaintStatus): void {
  if (!managerTransitions[from].includes(to)) {
    throw new ConflictException(`Complaint cannot transition from ${from} to ${to}`);
  }
}

export function assertCanReopen(status: ComplaintStatus, isSubmitter: boolean): void {
  if (!isSubmitter || status !== 'resolved') throw new ForbiddenException('Only the submitter can reopen a resolved complaint');
}

export function projectComplaint<T extends {
  submitterMembershipId: string;
  unitId: string;
  identityVisibility: string;
}>(complaint: T, isManager: boolean, isSubmitter: boolean) {
  if (isManager || isSubmitter || complaint.identityVisibility !== 'hide') return complaint;
  const safe = Object.fromEntries(Object.entries(complaint).filter(([key]) => key !== 'submitterMembershipId' && key !== 'unitId'));
  return { ...safe, submitterLabel: 'Anonymous resident' };
}
