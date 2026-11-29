CREATE TABLE "amenities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"name" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"opening_time" text NOT NULL,
	"closing_time" text NOT NULL,
	"restricted_hours" boolean DEFAULT false NOT NULL,
	"off_hours_fee_paise" integer DEFAULT 0 NOT NULL,
	"booking_mode" text DEFAULT 'reservation' NOT NULL,
	"resident_identity_visibility" text DEFAULT 'hidden' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "amenity_name_unique" UNIQUE("society_id","name"),
	CONSTRAINT "amenities_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "amenity_fee_check" CHECK ("amenities"."off_hours_fee_paise" >= 0),
	CONSTRAINT "amenity_identity_check" CHECK ("amenities"."resident_identity_visibility" in ('hidden', 'visible')),
	CONSTRAINT "amenity_booking_mode_check" CHECK ("amenities"."booking_mode" in ('reservation', 'open_use'))
);
--> statement-breakpoint
CREATE TABLE "amenity_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"amenity_id" uuid NOT NULL,
	"booked_by_membership_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"fee_paise" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'confirmed' NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "amenity_booking_idempotency_unique" UNIQUE("society_id","booked_by_membership_id","idempotency_key"),
	CONSTRAINT "amenity_booking_window_check" CHECK ("amenity_bookings"."ends_at" > "amenity_bookings"."starts_at"),
	CONSTRAINT "amenity_booking_fee_check" CHECK ("amenity_bookings"."fee_paise" >= 0),
	CONSTRAINT "amenity_booking_status_check" CHECK ("amenity_bookings"."status" in ('confirmed', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "audit_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"actor_membership_id" uuid NOT NULL,
	"action" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" uuid,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "finance_visibility_settings" (
	"society_id" uuid PRIMARY KEY NOT NULL,
	"aggregate_visibility" text DEFAULT 'hidden' NOT NULL,
	"society_fund_visible" boolean DEFAULT false NOT NULL,
	"reason" text,
	"updated_by_membership_id" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "finance_visibility_aggregate_check" CHECK ("finance_visibility_settings"."aggregate_visibility" in ('overall', 'tower', 'both', 'hidden'))
);
--> statement-breakpoint
CREATE TABLE "maintenance_ledger_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"unit_id" uuid,
	"tower_id" uuid,
	"kind" text NOT NULL,
	"amount_paise" integer NOT NULL,
	"description" text NOT NULL,
	"period" text,
	"external_reference" text,
	"created_by_membership_id" uuid NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "maintenance_entry_idempotency_unique" UNIQUE("society_id","created_by_membership_id","idempotency_key"),
	CONSTRAINT "maintenance_entry_kind_check" CHECK ("maintenance_ledger_entries"."kind" in ('assessed', 'collected', 'expense')),
	CONSTRAINT "maintenance_entry_amount_check" CHECK ("maintenance_ledger_entries"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"recipient_membership_id" uuid NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"resource_type" text,
	"resource_id" uuid,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visitor_passes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"host_membership_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"visitor_name" text NOT NULL,
	"visitor_phone" text,
	"token_hash" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "visitor_passes_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "visitor_pass_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "visitor_pass_idempotency_unique" UNIQUE("society_id","host_membership_id","idempotency_key"),
	CONSTRAINT "visitor_pass_window_check" CHECK ("visitor_passes"."expires_at" > "visitor_passes"."valid_from")
);
--> statement-breakpoint
CREATE TABLE "visitor_visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"pass_id" uuid NOT NULL,
	"checked_in_by_membership_id" uuid NOT NULL,
	"checked_in_at" timestamp with time zone DEFAULT now() NOT NULL,
	"checked_out_by_membership_id" uuid,
	"checked_out_at" timestamp with time zone,
	CONSTRAINT "visitor_visit_active_pass_unique" UNIQUE("society_id","pass_id")
);
--> statement-breakpoint
CREATE TABLE "work_order_assignees" (
	"society_id" uuid NOT NULL,
	"work_order_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "work_order_assignees_pk" PRIMARY KEY("society_id","work_order_id","membership_id")
);
--> statement-breakpoint
CREATE TABLE "work_order_updates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"work_order_id" uuid NOT NULL,
	"author_membership_id" uuid NOT NULL,
	"status" text NOT NULL,
	"message" text NOT NULL,
	"audience" text DEFAULT 'resident' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "work_order_updates_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "work_order_updates_audience_check" CHECK ("work_order_updates"."audience" in ('resident', 'internal'))
);
--> statement-breakpoint
CREATE TABLE "work_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"work_order_number" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"origin_complaint_id" uuid,
	"location_tower_id" uuid,
	"location_floor_id" uuid,
	"audience" text DEFAULT 'society' NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"priority" text DEFAULT 'normal' NOT NULL,
	"created_by_membership_id" uuid NOT NULL,
	"idempotency_key" text NOT NULL,
	"request_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "work_orders_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "work_orders_number_unique" UNIQUE("society_id","work_order_number"),
	CONSTRAINT "work_orders_idempotency_unique" UNIQUE("society_id","created_by_membership_id","idempotency_key"),
	CONSTRAINT "work_orders_audience_check" CHECK ("work_orders"."audience" in ('society', 'tower', 'floor')),
	CONSTRAINT "work_orders_status_check" CHECK ("work_orders"."status" in ('planned', 'assigned', 'in_progress', 'completed', 'cancelled')),
	CONSTRAINT "work_orders_priority_check" CHECK ("work_orders"."priority" in ('low', 'normal', 'high', 'urgent')),
	CONSTRAINT "work_orders_location_check" CHECK (
    ("work_orders"."audience" = 'society' and "work_orders"."location_tower_id" is null and "work_orders"."location_floor_id" is null)
    or ("work_orders"."audience" = 'tower' and "work_orders"."location_tower_id" is not null and "work_orders"."location_floor_id" is null)
    or ("work_orders"."audience" = 'floor' and "work_orders"."location_tower_id" is not null and "work_orders"."location_floor_id" is not null)
  )
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phone_number" text;--> statement-breakpoint
ALTER TABLE "amenities" ADD CONSTRAINT "amenities_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "amenity_bookings" ADD CONSTRAINT "amenity_booking_amenity_fk" FOREIGN KEY ("society_id","amenity_id") REFERENCES "public"."amenities"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "amenity_bookings" ADD CONSTRAINT "amenity_booking_member_fk" FOREIGN KEY ("society_id","booked_by_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_records" ADD CONSTRAINT "audit_records_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_records" ADD CONSTRAINT "audit_actor_fk" FOREIGN KEY ("society_id","actor_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_visibility_settings" ADD CONSTRAINT "finance_visibility_settings_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_visibility_settings" ADD CONSTRAINT "finance_visibility_updater_fk" FOREIGN KEY ("society_id","updated_by_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_ledger_entries" ADD CONSTRAINT "maintenance_ledger_entries_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_ledger_entries" ADD CONSTRAINT "maintenance_entry_unit_fk" FOREIGN KEY ("society_id","unit_id") REFERENCES "public"."units"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_ledger_entries" ADD CONSTRAINT "maintenance_entry_tower_fk" FOREIGN KEY ("society_id","tower_id") REFERENCES "public"."towers"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maintenance_ledger_entries" ADD CONSTRAINT "maintenance_entry_actor_fk" FOREIGN KEY ("society_id","created_by_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notification_recipient_fk" FOREIGN KEY ("society_id","recipient_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitor_passes" ADD CONSTRAINT "visitor_passes_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitor_passes" ADD CONSTRAINT "visitor_pass_host_fk" FOREIGN KEY ("society_id","host_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitor_passes" ADD CONSTRAINT "visitor_pass_unit_fk" FOREIGN KEY ("society_id","unit_id") REFERENCES "public"."units"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitor_visits" ADD CONSTRAINT "visitor_visit_pass_fk" FOREIGN KEY ("society_id","pass_id") REFERENCES "public"."visitor_passes"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitor_visits" ADD CONSTRAINT "visitor_visit_checkin_actor_fk" FOREIGN KEY ("society_id","checked_in_by_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visitor_visits" ADD CONSTRAINT "visitor_visit_checkout_actor_fk" FOREIGN KEY ("society_id","checked_out_by_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_assignees" ADD CONSTRAINT "work_order_assignees_order_fk" FOREIGN KEY ("society_id","work_order_id") REFERENCES "public"."work_orders"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_assignees" ADD CONSTRAINT "work_order_assignees_membership_fk" FOREIGN KEY ("society_id","membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_updates" ADD CONSTRAINT "work_order_updates_order_fk" FOREIGN KEY ("society_id","work_order_id") REFERENCES "public"."work_orders"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_order_updates" ADD CONSTRAINT "work_order_updates_author_fk" FOREIGN KEY ("society_id","author_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_creator_fk" FOREIGN KEY ("society_id","created_by_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_complaint_fk" FOREIGN KEY ("society_id","origin_complaint_id") REFERENCES "public"."complaints"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_tower_fk" FOREIGN KEY ("society_id","location_tower_id") REFERENCES "public"."towers"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_floor_fk" FOREIGN KEY ("society_id","location_tower_id","location_floor_id") REFERENCES "public"."floors"("society_id","tower_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "amenity_booking_calendar_idx" ON "amenity_bookings" USING btree ("society_id","amenity_id","starts_at");--> statement-breakpoint
CREATE INDEX "audit_society_time_idx" ON "audit_records" USING btree ("society_id","created_at");--> statement-breakpoint
CREATE INDEX "maintenance_entry_report_idx" ON "maintenance_ledger_entries" USING btree ("society_id","kind","tower_id","created_at");--> statement-breakpoint
CREATE INDEX "notification_inbox_idx" ON "notifications" USING btree ("society_id","recipient_membership_id","created_at");--> statement-breakpoint
CREATE INDEX "visitor_pass_host_idx" ON "visitor_passes" USING btree ("society_id","host_membership_id","created_at");--> statement-breakpoint
CREATE INDEX "work_order_updates_timeline_idx" ON "work_order_updates" USING btree ("society_id","work_order_id","created_at");--> statement-breakpoint
CREATE INDEX "work_orders_society_status_idx" ON "work_orders" USING btree ("society_id","status","created_at");
