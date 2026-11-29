CREATE TABLE "complaint_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"complaint_id" uuid NOT NULL,
	"author_membership_id" uuid NOT NULL,
	"body" text NOT NULL,
	"visibility" text DEFAULT 'resident' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "complaint_comments_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "complaint_comments_visibility_check" CHECK ("complaint_comments"."visibility" in ('resident', 'internal'))
);
--> statement-breakpoint
CREATE TABLE "complaint_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"complaint_id" uuid NOT NULL,
	"submitter_membership_id" uuid NOT NULL,
	"rating" integer NOT NULL,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "complaint_feedback_one_per_submitter" UNIQUE("society_id","complaint_id","submitter_membership_id"),
	CONSTRAINT "complaint_feedback_rating_check" CHECK ("complaint_feedback"."rating" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "complaint_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"complaint_id" uuid NOT NULL,
	"from_status" text,
	"to_status" text NOT NULL,
	"actor_membership_id" uuid NOT NULL,
	"reason" text,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "complaint_status_history_society_id_id_unique" UNIQUE("society_id","id")
);
--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"ticket_number" text NOT NULL,
	"submitter_membership_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"category" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"visibility" text NOT NULL,
	"identity_visibility" text DEFAULT 'show' NOT NULL,
	"audience_tower_id" uuid,
	"audience_floor_id" uuid,
	"status" text DEFAULT 'submitted' NOT NULL,
	"assigned_to_membership_id" uuid,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	"idempotency_key" text NOT NULL,
	"request_hash" text NOT NULL,
	CONSTRAINT "complaints_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "complaints_ticket_unique" UNIQUE("society_id","ticket_number"),
	CONSTRAINT "complaints_idempotency_unique" UNIQUE("society_id","submitter_membership_id","idempotency_key"),
	CONSTRAINT "complaints_visibility_check" CHECK ("complaints"."visibility" in ('private', 'society', 'area')),
	CONSTRAINT "complaints_identity_check" CHECK ("complaints"."identity_visibility" in ('show', 'hide')),
	CONSTRAINT "complaints_status_check" CHECK ("complaints"."status" in ('submitted', 'assigned', 'in_progress', 'resolved', 'reopened', 'closed')),
	CONSTRAINT "complaints_area_scope_check" CHECK (
    ("complaints"."visibility" in ('private', 'society') and "complaints"."audience_tower_id" is null and "complaints"."audience_floor_id" is null)
    or ("complaints"."visibility" = 'area' and "complaints"."audience_tower_id" is not null)
  )
);
--> statement-breakpoint
ALTER TABLE "complaint_comments" ADD CONSTRAINT "complaint_comments_complaint_fk" FOREIGN KEY ("society_id","complaint_id") REFERENCES "public"."complaints"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_comments" ADD CONSTRAINT "complaint_comments_author_fk" FOREIGN KEY ("society_id","author_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_feedback" ADD CONSTRAINT "complaint_feedback_complaint_fk" FOREIGN KEY ("society_id","complaint_id") REFERENCES "public"."complaints"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_feedback" ADD CONSTRAINT "complaint_feedback_submitter_fk" FOREIGN KEY ("society_id","submitter_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_status_history" ADD CONSTRAINT "complaint_status_history_complaint_fk" FOREIGN KEY ("society_id","complaint_id") REFERENCES "public"."complaints"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaint_status_history" ADD CONSTRAINT "complaint_status_history_actor_fk" FOREIGN KEY ("society_id","actor_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_submitter_fk" FOREIGN KEY ("society_id","submitter_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_unit_fk" FOREIGN KEY ("society_id","unit_id") REFERENCES "public"."units"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_assignee_fk" FOREIGN KEY ("society_id","assigned_to_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_audience_tower_fk" FOREIGN KEY ("society_id","audience_tower_id") REFERENCES "public"."towers"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_audience_floor_fk" FOREIGN KEY ("society_id","audience_tower_id","audience_floor_id") REFERENCES "public"."floors"("society_id","tower_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "complaint_comments_thread_idx" ON "complaint_comments" USING btree ("society_id","complaint_id","created_at");--> statement-breakpoint
CREATE INDEX "complaint_status_history_idx" ON "complaint_status_history" USING btree ("society_id","complaint_id","changed_at");--> statement-breakpoint
CREATE INDEX "complaints_society_status_idx" ON "complaints" USING btree ("society_id","status","submitted_at");--> statement-breakpoint
CREATE INDEX "complaints_submitter_idx" ON "complaints" USING btree ("society_id","submitter_membership_id","submitted_at");