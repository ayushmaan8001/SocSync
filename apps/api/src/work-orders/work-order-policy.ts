import { ConflictException, ForbiddenException } from '@nestjs/common';

export type WorkOrderStatus = 'planned' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

const transitions: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  planned: ['assigned', 'in_progress', 'cancelled'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function assertWorkOrderTransition(from: WorkOrderStatus, to: WorkOrderStatus): void {
  if (!transitions[from].includes(to)) throw new ConflictException(`Work order cannot transition from ${from} to ${to}`);
}

export function assertAssignedOperator(isManager: boolean, isAssigned: boolean): void {
  if (!isManager && !isAssigned) throw new ForbiddenException('Work order access denied');
}
