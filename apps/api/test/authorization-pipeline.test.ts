import { describe, expect, it } from 'vitest';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { PermissionGuard, SessionGuard } from '../src/auth/auth.guards.js';
import { AmenitiesController } from '../src/amenities/amenities.controller.js';
import { AnnouncementsController } from '../src/announcements/announcements.controller.js';
import { ComplaintsController } from '../src/complaints/complaints.controller.js';
import { FinanceController } from '../src/finance/finance.controller.js';
import { HouseholdsController } from '../src/households/households.controller.js';
import { NotificationsController } from '../src/notifications/notifications.controller.js';
import { SocietiesController } from '../src/societies/societies.controller.js';
import { VisitorsController } from '../src/visitors/visitors.controller.js';
import { WorkOrdersController } from '../src/work-orders/work-orders.controller.js';

import { PeopleController } from '../src/people/people.controller.js';

const protectedControllers = [
  PeopleController,
  AmenitiesController,
  AnnouncementsController,
  ComplaintsController,
  FinanceController,
  HouseholdsController,
  NotificationsController,
  SocietiesController,
  VisitorsController,
  WorkOrdersController,
];

describe('protected controller guard ordering', () => {
  it.each(protectedControllers)('%s authenticates before checking permissions', (controller) => {
    const guards = Reflect.getMetadata(GUARDS_METADATA, controller) as unknown[];
    expect(guards[0]).toBe(SessionGuard);
    expect(guards[1]).toBe(PermissionGuard);
  });
});
