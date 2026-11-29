CREATE TABLE "announcement_audiences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"announcement_id" uuid NOT NULL,
	"scope_type" text NOT NULL,
	"tower_id" uuid,
	"floor_id" uuid,
	CONSTRAINT "announcement_audiences_scope_check" CHECK (
    ("announcement_audiences"."scope_type" = 'society' and "announcement_audiences"."tower_id" is null and "announcement_audiences"."floor_id" is null)
    or ("announcement_audiences"."scope_type" = 'tower' and "announcement_audiences"."tower_id" is not null and "announcement_audiences"."floor_id" is null)
    or ("announcement_audiences"."scope_type" = 'floor' and "announcement_audiences"."tower_id" is not null and "announcement_audiences"."floor_id" is not null)
  )
);
--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"publisher_membership_id" uuid NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"idempotency_key" text NOT NULL,
	"request_hash" text NOT NULL,
	CONSTRAINT "announcements_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "announcements_idempotency_unique" UNIQUE("society_id","publisher_membership_id","idempotency_key"),
	CONSTRAINT "announcements_status_check" CHECK ("announcements"."status" in ('published', 'cancelled'))
);
--> statement-breakpoint
ALTER TABLE "announcement_audiences" ADD CONSTRAINT "announcement_audiences_announcement_fk" FOREIGN KEY ("society_id","announcement_id") REFERENCES "public"."announcements"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement_audiences" ADD CONSTRAINT "announcement_audiences_tower_fk" FOREIGN KEY ("society_id","tower_id") REFERENCES "public"."towers"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement_audiences" ADD CONSTRAINT "announcement_audiences_floor_fk" FOREIGN KEY ("society_id","tower_id","floor_id") REFERENCES "public"."floors"("society_id","tower_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_publisher_fk" FOREIGN KEY ("society_id","publisher_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "announcements_published_idx" ON "announcements" USING btree ("society_id","status","published_at");