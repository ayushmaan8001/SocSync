import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const platformMetadata = pgTable('platform_metadata', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  passwordSetupRequired: boolean('password_setup_required').notNull().default(false),
  displayName: text('display_name').notNull(),
  phoneNumber: text('phone_number'),
  status: text('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
}, (table) => [
  check('users_status_check', sql`${table.status} in ('active', 'suspended')`),
]);

export const societies = pgTable('societies', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  status: text('status').notNull().default('active'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  currencyCode: text('currency_code').notNull().default('INR'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('societies_status_check', sql`${table.status} in ('active', 'suspended')`),
]);

export const societyMemberships = pgTable('society_memberships', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'restrict' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  status: text('status').notNull().default('active'),
  memberType: text('member_type').notNull(),
  authVersion: integer('auth_version').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique('society_memberships_society_id_id_unique').on(table.societyId, table.id),
  unique('society_memberships_society_user_unique').on(table.societyId, table.userId),
  check('society_memberships_status_check', sql`${table.status} in ('active', 'suspended', 'ended')`),
  index('society_memberships_user_idx').on(table.userId),
]);

export const societyRoles = pgTable('society_roles', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  name: text('name').notNull(),
  isSystemRole: boolean('is_system_role').notNull().default(true),
}, (table) => [
  unique('society_roles_society_id_id_unique').on(table.societyId, table.id),
  unique('society_roles_society_code_unique').on(table.societyId, table.code),
]);

export const membershipRoleAssignments = pgTable('membership_role_assignments', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  membershipId: uuid('membership_id').notNull(),
  roleId: uuid('role_id').notNull(),
  status: text('status').notNull().default('active'),
  scopeType: text('scope_type').notNull().default('society'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({
    name: 'membership_role_assignments_membership_fk',
    columns: [table.societyId, table.membershipId],
    foreignColumns: [societyMemberships.societyId, societyMemberships.id],
  }).onDelete('cascade'),
  foreignKey({
    name: 'membership_role_assignments_role_fk',
    columns: [table.societyId, table.roleId],
    foreignColumns: [societyRoles.societyId, societyRoles.id],
  }).onDelete('restrict'),
  unique('membership_role_assignments_society_id_id_unique').on(table.societyId, table.id),
  unique('membership_role_assignments_unique').on(table.societyId, table.membershipId, table.roleId),
  check('membership_role_assignments_status_check', sql`${table.status} in ('active', 'revoked')`),
  check('membership_role_assignments_scope_check', sql`${table.scopeType} in ('society', 'tower', 'floor', 'unit')`),
]);

export const rolePermissions = pgTable('role_permissions', {
  societyId: uuid('society_id').notNull(),
  roleId: uuid('role_id').notNull(),
  permissionCode: text('permission_code').notNull(),
}, (table) => [
  foreignKey({
    name: 'role_permissions_role_fk',
    columns: [table.societyId, table.roleId],
    foreignColumns: [societyRoles.societyId, societyRoles.id],
  }).onDelete('cascade'),
  primaryKey({ columns: [table.societyId, table.roleId, table.permissionCode], name: 'role_permissions_pk' }),
]);

export const towers = pgTable('towers', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique('towers_society_id_id_unique').on(table.societyId, table.id),
  unique('towers_society_code_unique').on(table.societyId, table.code),
]);

export const floors = pgTable('floors', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  towerId: uuid('tower_id').notNull(),
  label: text('label').notNull(),
  sortOrder: integer('sort_order').notNull(),
}, (table) => [
  foreignKey({
    name: 'floors_tower_fk',
    columns: [table.societyId, table.towerId],
    foreignColumns: [towers.societyId, towers.id],
  }).onDelete('cascade'),
  unique('floors_society_id_tower_id_id_unique').on(table.societyId, table.towerId, table.id),
  unique('floors_tower_label_unique').on(table.societyId, table.towerId, table.label),
]);

export const units = pgTable('units', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  towerId: uuid('tower_id').notNull(),
  floorId: uuid('floor_id').notNull(),
  unitNumber: text('unit_number').notNull(),
}, (table) => [
  foreignKey({
    name: 'units_floor_fk',
    columns: [table.societyId, table.towerId, table.floorId],
    foreignColumns: [floors.societyId, floors.towerId, floors.id],
  }).onDelete('cascade'),
  unique('units_society_id_id_unique').on(table.societyId, table.id),
  unique('units_tower_number_unique').on(table.societyId, table.towerId, table.unitNumber),
  index('units_society_floor_idx').on(table.societyId, table.floorId),
]);

export const unitOccupancies = pgTable('unit_occupancies', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  unitId: uuid('unit_id').notNull(),
  membershipId: uuid('membership_id').notNull(),
  relationship: text('relationship').notNull(),
  status: text('status').notNull().default('active'),
  validFrom: timestamp('valid_from', { withTimezone: true }).notNull().defaultNow(),
  validUntil: timestamp('valid_until', { withTimezone: true }),
}, (table) => [
  foreignKey({
    name: 'unit_occupancies_unit_fk',
    columns: [table.societyId, table.unitId],
    foreignColumns: [units.societyId, units.id],
  }).onDelete('restrict'),
  foreignKey({
    name: 'unit_occupancies_membership_fk',
    columns: [table.societyId, table.membershipId],
    foreignColumns: [societyMemberships.societyId, societyMemberships.id],
  }).onDelete('restrict'),
  unique('unit_occupancies_society_id_id_unique').on(table.societyId, table.id),
  unique('unit_occupancies_unit_member_unique').on(table.societyId, table.unitId, table.membershipId),
  check('unit_occupancies_relationship_check', sql`${table.relationship} in ('owner', 'tenant')`),
  check('unit_occupancies_status_check', sql`${table.status} in ('active', 'ended')`),
]);

export const householdMembers = pgTable('household_members', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  unitId: uuid('unit_id').notNull(),
  name: text('name').notNull(),
  relationship: text('relationship').notNull(),
  addedByMembershipId: uuid('added_by_membership_id').notNull(),
  idempotencyKey: text('idempotency_key'),
  requestHash: text('request_hash'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({
    name: 'household_members_unit_fk',
    columns: [table.societyId, table.unitId],
    foreignColumns: [units.societyId, units.id],
  }).onDelete('restrict'),
  foreignKey({
    name: 'household_members_added_by_fk',
    columns: [table.societyId, table.addedByMembershipId],
    foreignColumns: [societyMemberships.societyId, societyMemberships.id],
  }).onDelete('restrict'),
  unique('household_members_society_id_id_unique').on(table.societyId, table.id),
  unique('household_members_idempotency_unique').on(table.societyId, table.addedByMembershipId, table.idempotencyKey),
  index('household_members_unit_idx').on(table.societyId, table.unitId, table.createdAt),
]);

export const announcements = pgTable('announcements', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  publisherMembershipId: uuid('publisher_membership_id').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull(),
  status: text('status').notNull().default('published'),
  publishedAt: timestamp('published_at', { withTimezone: true }).notNull().defaultNow(),
  idempotencyKey: text('idempotency_key').notNull(),
  requestHash: text('request_hash').notNull(),
}, (table) => [
  foreignKey({
    name: 'announcements_publisher_fk',
    columns: [table.societyId, table.publisherMembershipId],
    foreignColumns: [societyMemberships.societyId, societyMemberships.id],
  }).onDelete('restrict'),
  unique('announcements_society_id_id_unique').on(table.societyId, table.id),
  unique('announcements_idempotency_unique').on(table.societyId, table.publisherMembershipId, table.idempotencyKey),
  index('announcements_published_idx').on(table.societyId, table.status, table.publishedAt),
  check('announcements_status_check', sql`${table.status} in ('published', 'cancelled')`),
]);

export const announcementAudiences = pgTable('announcement_audiences', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  announcementId: uuid('announcement_id').notNull(),
  scopeType: text('scope_type').notNull(),
  towerId: uuid('tower_id'),
  floorId: uuid('floor_id'),
}, (table) => [
  foreignKey({
    name: 'announcement_audiences_announcement_fk',
    columns: [table.societyId, table.announcementId],
    foreignColumns: [announcements.societyId, announcements.id],
  }).onDelete('cascade'),
  foreignKey({
    name: 'announcement_audiences_tower_fk',
    columns: [table.societyId, table.towerId],
    foreignColumns: [towers.societyId, towers.id],
  }).onDelete('restrict'),
  foreignKey({
    name: 'announcement_audiences_floor_fk',
    columns: [table.societyId, table.towerId, table.floorId],
    foreignColumns: [floors.societyId, floors.towerId, floors.id],
  }).onDelete('restrict'),
  check('announcement_audiences_scope_check', sql`
    (${table.scopeType} = 'society' and ${table.towerId} is null and ${table.floorId} is null)
    or (${table.scopeType} = 'tower' and ${table.towerId} is not null and ${table.floorId} is null)
    or (${table.scopeType} = 'floor' and ${table.towerId} is not null and ${table.floorId} is not null)
  `),
]);

export const complaints = pgTable('complaints', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  ticketNumber: text('ticket_number').notNull(),
  submitterMembershipId: uuid('submitter_membership_id').notNull(),
  unitId: uuid('unit_id').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  visibility: text('visibility').notNull(),
  identityVisibility: text('identity_visibility').notNull().default('show'),
  audienceTowerId: uuid('audience_tower_id'),
  audienceFloorId: uuid('audience_floor_id'),
  status: text('status').notNull().default('submitted'),
  assignedToMembershipId: uuid('assigned_to_membership_id'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  idempotencyKey: text('idempotency_key').notNull(),
  requestHash: text('request_hash').notNull(),
}, (table) => [
  foreignKey({
    name: 'complaints_submitter_fk',
    columns: [table.societyId, table.submitterMembershipId],
    foreignColumns: [societyMemberships.societyId, societyMemberships.id],
  }).onDelete('restrict'),
  foreignKey({
    name: 'complaints_unit_fk',
    columns: [table.societyId, table.unitId],
    foreignColumns: [units.societyId, units.id],
  }).onDelete('restrict'),
  foreignKey({
    name: 'complaints_assignee_fk',
    columns: [table.societyId, table.assignedToMembershipId],
    foreignColumns: [societyMemberships.societyId, societyMemberships.id],
  }).onDelete('restrict'),
  foreignKey({
    name: 'complaints_audience_tower_fk',
    columns: [table.societyId, table.audienceTowerId],
    foreignColumns: [towers.societyId, towers.id],
  }).onDelete('restrict'),
  foreignKey({
    name: 'complaints_audience_floor_fk',
    columns: [table.societyId, table.audienceTowerId, table.audienceFloorId],
    foreignColumns: [floors.societyId, floors.towerId, floors.id],
  }).onDelete('restrict'),
  unique('complaints_society_id_id_unique').on(table.societyId, table.id),
  unique('complaints_ticket_unique').on(table.societyId, table.ticketNumber),
  unique('complaints_idempotency_unique').on(table.societyId, table.submitterMembershipId, table.idempotencyKey),
  index('complaints_society_status_idx').on(table.societyId, table.status, table.submittedAt),
  index('complaints_submitter_idx').on(table.societyId, table.submitterMembershipId, table.submittedAt),
  check('complaints_visibility_check', sql`${table.visibility} in ('private', 'society', 'area')`),
  check('complaints_identity_check', sql`${table.identityVisibility} in ('show', 'hide')`),
  check('complaints_status_check', sql`${table.status} in ('submitted', 'assigned', 'in_progress', 'resolved', 'reopened', 'closed')`),
  check('complaints_area_scope_check', sql`
    (${table.visibility} in ('private', 'society') and ${table.audienceTowerId} is null and ${table.audienceFloorId} is null)
    or (${table.visibility} = 'area' and ${table.audienceTowerId} is not null)
  `),
]);

export const complaintComments = pgTable('complaint_comments', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  complaintId: uuid('complaint_id').notNull(),
  authorMembershipId: uuid('author_membership_id').notNull(),
  body: text('body').notNull(),
  visibility: text('visibility').notNull().default('resident'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'complaint_comments_complaint_fk', columns: [table.societyId, table.complaintId], foreignColumns: [complaints.societyId, complaints.id] }).onDelete('cascade'),
  foreignKey({ name: 'complaint_comments_author_fk', columns: [table.societyId, table.authorMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  unique('complaint_comments_society_id_id_unique').on(table.societyId, table.id),
  index('complaint_comments_thread_idx').on(table.societyId, table.complaintId, table.createdAt),
  check('complaint_comments_visibility_check', sql`${table.visibility} in ('resident', 'internal')`),
]);

export const complaintStatusHistory = pgTable('complaint_status_history', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  complaintId: uuid('complaint_id').notNull(),
  fromStatus: text('from_status'),
  toStatus: text('to_status').notNull(),
  actorMembershipId: uuid('actor_membership_id').notNull(),
  reason: text('reason'),
  changedAt: timestamp('changed_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'complaint_status_history_complaint_fk', columns: [table.societyId, table.complaintId], foreignColumns: [complaints.societyId, complaints.id] }).onDelete('cascade'),
  foreignKey({ name: 'complaint_status_history_actor_fk', columns: [table.societyId, table.actorMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  unique('complaint_status_history_society_id_id_unique').on(table.societyId, table.id),
  index('complaint_status_history_idx').on(table.societyId, table.complaintId, table.changedAt),
]);

export const complaintFeedback = pgTable('complaint_feedback', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  complaintId: uuid('complaint_id').notNull(),
  submitterMembershipId: uuid('submitter_membership_id').notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'complaint_feedback_complaint_fk', columns: [table.societyId, table.complaintId], foreignColumns: [complaints.societyId, complaints.id] }).onDelete('cascade'),
  foreignKey({ name: 'complaint_feedback_submitter_fk', columns: [table.societyId, table.submitterMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  unique('complaint_feedback_one_per_submitter').on(table.societyId, table.complaintId, table.submitterMembershipId),
  check('complaint_feedback_rating_check', sql`${table.rating} between 1 and 5`),
]);

export const workOrders = pgTable('work_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  workOrderNumber: text('work_order_number').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  originComplaintId: uuid('origin_complaint_id'),
  locationTowerId: uuid('location_tower_id'),
  locationFloorId: uuid('location_floor_id'),
  audience: text('audience').notNull().default('society'),
  status: text('status').notNull().default('planned'),
  priority: text('priority').notNull().default('normal'),
  createdByMembershipId: uuid('created_by_membership_id').notNull(),
  idempotencyKey: text('idempotency_key').notNull(),
  requestHash: text('request_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
}, (table) => [
  foreignKey({ name: 'work_orders_creator_fk', columns: [table.societyId, table.createdByMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  foreignKey({ name: 'work_orders_complaint_fk', columns: [table.societyId, table.originComplaintId], foreignColumns: [complaints.societyId, complaints.id] }).onDelete('restrict'),
  foreignKey({ name: 'work_orders_tower_fk', columns: [table.societyId, table.locationTowerId], foreignColumns: [towers.societyId, towers.id] }).onDelete('restrict'),
  foreignKey({ name: 'work_orders_floor_fk', columns: [table.societyId, table.locationTowerId, table.locationFloorId], foreignColumns: [floors.societyId, floors.towerId, floors.id] }).onDelete('restrict'),
  unique('work_orders_society_id_id_unique').on(table.societyId, table.id),
  unique('work_orders_number_unique').on(table.societyId, table.workOrderNumber),
  unique('work_orders_idempotency_unique').on(table.societyId, table.createdByMembershipId, table.idempotencyKey),
  index('work_orders_society_status_idx').on(table.societyId, table.status, table.createdAt),
  check('work_orders_audience_check', sql`${table.audience} in ('society', 'tower', 'floor')`),
  check('work_orders_status_check', sql`${table.status} in ('planned', 'assigned', 'in_progress', 'completed', 'cancelled')`),
  check('work_orders_priority_check', sql`${table.priority} in ('low', 'normal', 'high', 'urgent')`),
  check('work_orders_location_check', sql`
    (${table.audience} = 'society' and ${table.locationTowerId} is null and ${table.locationFloorId} is null)
    or (${table.audience} = 'tower' and ${table.locationTowerId} is not null and ${table.locationFloorId} is null)
    or (${table.audience} = 'floor' and ${table.locationTowerId} is not null and ${table.locationFloorId} is not null)
  `),
]);

export const workOrderAssignees = pgTable('work_order_assignees', {
  societyId: uuid('society_id').notNull(),
  workOrderId: uuid('work_order_id').notNull(),
  membershipId: uuid('membership_id').notNull(),
  assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'work_order_assignees_order_fk', columns: [table.societyId, table.workOrderId], foreignColumns: [workOrders.societyId, workOrders.id] }).onDelete('cascade'),
  foreignKey({ name: 'work_order_assignees_membership_fk', columns: [table.societyId, table.membershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  primaryKey({ columns: [table.societyId, table.workOrderId, table.membershipId], name: 'work_order_assignees_pk' }),
]);

export const workOrderUpdates = pgTable('work_order_updates', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  workOrderId: uuid('work_order_id').notNull(),
  authorMembershipId: uuid('author_membership_id').notNull(),
  status: text('status').notNull(),
  message: text('message').notNull(),
  audience: text('audience').notNull().default('resident'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'work_order_updates_order_fk', columns: [table.societyId, table.workOrderId], foreignColumns: [workOrders.societyId, workOrders.id] }).onDelete('cascade'),
  foreignKey({ name: 'work_order_updates_author_fk', columns: [table.societyId, table.authorMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  unique('work_order_updates_society_id_id_unique').on(table.societyId, table.id),
  index('work_order_updates_timeline_idx').on(table.societyId, table.workOrderId, table.createdAt),
  check('work_order_updates_audience_check', sql`${table.audience} in ('resident', 'internal')`),
]);

export const financeVisibilitySettings = pgTable('finance_visibility_settings', {
  societyId: uuid('society_id').primaryKey().references(() => societies.id, { onDelete: 'cascade' }),
  aggregateVisibility: text('aggregate_visibility').notNull().default('hidden'),
  societyFundVisible: boolean('society_fund_visible').notNull().default(false),
  reason: text('reason'),
  updatedByMembershipId: uuid('updated_by_membership_id').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'finance_visibility_updater_fk', columns: [table.societyId, table.updatedByMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  check('finance_visibility_aggregate_check', sql`${table.aggregateVisibility} in ('overall', 'tower', 'both', 'hidden')`),
]);

export const maintenanceLedgerEntries = pgTable('maintenance_ledger_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  unitId: uuid('unit_id'),
  towerId: uuid('tower_id'),
  kind: text('kind').notNull(),
  amountPaise: integer('amount_paise').notNull(),
  description: text('description').notNull(),
  period: text('period'),
  externalReference: text('external_reference'),
  createdByMembershipId: uuid('created_by_membership_id').notNull(),
  idempotencyKey: text('idempotency_key').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'maintenance_entry_unit_fk', columns: [table.societyId, table.unitId], foreignColumns: [units.societyId, units.id] }).onDelete('restrict'),
  foreignKey({ name: 'maintenance_entry_tower_fk', columns: [table.societyId, table.towerId], foreignColumns: [towers.societyId, towers.id] }).onDelete('restrict'),
  foreignKey({ name: 'maintenance_entry_actor_fk', columns: [table.societyId, table.createdByMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  unique('maintenance_entry_idempotency_unique').on(table.societyId, table.createdByMembershipId, table.idempotencyKey),
  index('maintenance_entry_report_idx').on(table.societyId, table.kind, table.towerId, table.createdAt),
  check('maintenance_entry_kind_check', sql`${table.kind} in ('assessed', 'collected', 'expense')`),
  check('maintenance_entry_amount_check', sql`${table.amountPaise} > 0`),
]);

export const visitorPasses = pgTable('visitor_passes', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  hostMembershipId: uuid('host_membership_id').notNull(),
  unitId: uuid('unit_id').notNull(),
  visitorName: text('visitor_name').notNull(),
  visitorPhone: text('visitor_phone'),
  tokenHash: text('token_hash').notNull(),
  idempotencyKey: text('idempotency_key').notNull(),
  validFrom: timestamp('valid_from', { withTimezone: true }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'visitor_pass_host_fk', columns: [table.societyId, table.hostMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  foreignKey({ name: 'visitor_pass_unit_fk', columns: [table.societyId, table.unitId], foreignColumns: [units.societyId, units.id] }).onDelete('restrict'),
  unique('visitor_passes_society_id_id_unique').on(table.societyId, table.id),
  unique('visitor_pass_token_hash_unique').on(table.tokenHash),
  unique('visitor_pass_idempotency_unique').on(table.societyId, table.hostMembershipId, table.idempotencyKey),
  index('visitor_pass_host_idx').on(table.societyId, table.hostMembershipId, table.createdAt),
  check('visitor_pass_window_check', sql`${table.expiresAt} > ${table.validFrom}`),
]);

export const visitorVisits = pgTable('visitor_visits', {
  id: uuid('id').defaultRandom().primaryKey(),
  societyId: uuid('society_id').notNull(),
  passId: uuid('pass_id').notNull(),
  checkedInByMembershipId: uuid('checked_in_by_membership_id').notNull(),
  checkedInAt: timestamp('checked_in_at', { withTimezone: true }).notNull().defaultNow(),
  checkedOutByMembershipId: uuid('checked_out_by_membership_id'),
  checkedOutAt: timestamp('checked_out_at', { withTimezone: true }),
}, (table) => [
  foreignKey({ name: 'visitor_visit_pass_fk', columns: [table.societyId, table.passId], foreignColumns: [visitorPasses.societyId, visitorPasses.id] }).onDelete('cascade'),
  foreignKey({ name: 'visitor_visit_checkin_actor_fk', columns: [table.societyId, table.checkedInByMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  foreignKey({ name: 'visitor_visit_checkout_actor_fk', columns: [table.societyId, table.checkedOutByMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  unique('visitor_visit_active_pass_unique').on(table.societyId, table.passId),
]);

export const amenities = pgTable('amenities', {
  id: uuid('id').defaultRandom().primaryKey(), societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), facilityType: text('facility_type').notNull().default('reservable'), enabled: boolean('enabled').notNull().default(true), openingTime: text('opening_time').notNull(), closingTime: text('closing_time').notNull(),
  restrictedHours: boolean('restricted_hours').notNull().default(false), offHoursFeePaise: integer('off_hours_fee_paise').notNull().default(0),
  bookingMode: text('booking_mode').notNull().default('reservation'),
  residentIdentityVisibility: text('resident_identity_visibility').notNull().default('hidden'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique('amenity_name_unique').on(table.societyId, table.name), unique('amenities_society_id_id_unique').on(table.societyId, table.id),
  check('amenity_fee_check', sql`${table.offHoursFeePaise} >= 0`), check('amenity_identity_check', sql`${table.residentIdentityVisibility} in ('hidden', 'visible')`), check('amenity_booking_mode_check', sql`${table.bookingMode} in ('reservation', 'open_use')`), check('amenity_type_check', sql`${table.facilityType} in ('sports', 'reservable')`), check('amenity_hours_order_check', sql`${table.closingTime} > ${table.openingTime}`), check('amenity_sport_policy_check', sql`${table.facilityType} <> 'sports' or (${table.bookingMode} = 'open_use' and (not ${table.restrictedHours} or ${table.offHoursFeePaise} > 0))`),
]);

export const amenityBookings = pgTable('amenity_bookings', {
  id: uuid('id').defaultRandom().primaryKey(), societyId: uuid('society_id').notNull(), amenityId: uuid('amenity_id').notNull(),
  bookedByMembershipId: uuid('booked_by_membership_id').notNull(), startsAt: timestamp('starts_at', { withTimezone: true }).notNull(), endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  feePaise: integer('fee_paise').notNull().default(0), identityVisible: boolean('identity_visible').notNull().default(false), status: text('status').notNull().default('confirmed'), idempotencyKey: text('idempotency_key').notNull(), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'amenity_booking_amenity_fk', columns: [table.societyId, table.amenityId], foreignColumns: [amenities.societyId, amenities.id] }).onDelete('restrict'),
  foreignKey({ name: 'amenity_booking_member_fk', columns: [table.societyId, table.bookedByMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  unique('amenity_booking_idempotency_unique').on(table.societyId, table.bookedByMembershipId, table.idempotencyKey),
  index('amenity_booking_calendar_idx').on(table.societyId, table.amenityId, table.startsAt),
  check('amenity_booking_window_check', sql`${table.endsAt} > ${table.startsAt}`), check('amenity_booking_fee_check', sql`${table.feePaise} >= 0`), check('amenity_booking_status_check', sql`${table.status} in ('confirmed', 'cancelled')`),
]);

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(), societyId: uuid('society_id').notNull(), recipientMembershipId: uuid('recipient_membership_id').notNull(),
  type: text('type').notNull(), title: text('title').notNull(), body: text('body').notNull(), resourceType: text('resource_type'), resourceId: uuid('resource_id'), readAt: timestamp('read_at', { withTimezone: true }), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [foreignKey({ name: 'notification_recipient_fk', columns: [table.societyId, table.recipientMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('cascade'), index('notification_inbox_idx').on(table.societyId, table.recipientMembershipId, table.createdAt)]);

export const auditRecords = pgTable('audit_records', {
  id: uuid('id').defaultRandom().primaryKey(), societyId: uuid('society_id').notNull().references(() => societies.id, { onDelete: 'cascade' }),
  actorMembershipId: uuid('actor_membership_id').notNull(), action: text('action').notNull(), resourceType: text('resource_type').notNull(), resourceId: uuid('resource_id'), metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [foreignKey({ name: 'audit_actor_fk', columns: [table.societyId, table.actorMembershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'), index('audit_society_time_idx').on(table.societyId, table.createdAt)]);

export type SocietyUser = typeof users.$inferSelect;
export type SocietyMembership = typeof societyMemberships.$inferSelect;

export const accountSetupTokens = pgTable('account_setup_tokens', {
  id: uuid('id').defaultRandom().primaryKey(), societyId: uuid('society_id').notNull(), membershipId: uuid('membership_id').notNull(),
  tokenHash: text('token_hash').notNull().unique(), expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ name: 'account_setup_tokens_membership_fk', columns: [table.societyId, table.membershipId], foreignColumns: [societyMemberships.societyId, societyMemberships.id] }).onDelete('restrict'),
  index('account_setup_tokens_membership_idx').on(table.societyId, table.membershipId),
]);
