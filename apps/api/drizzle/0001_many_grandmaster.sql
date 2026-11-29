CREATE TABLE "floors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"tower_id" uuid NOT NULL,
	"label" text NOT NULL,
	"sort_order" integer NOT NULL,
	CONSTRAINT "floors_society_id_tower_id_id_unique" UNIQUE("society_id","tower_id","id"),
	CONSTRAINT "floors_tower_label_unique" UNIQUE("society_id","tower_id","label")
);
--> statement-breakpoint
CREATE TABLE "household_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"name" text NOT NULL,
	"relationship" text NOT NULL,
	"added_by_membership_id" uuid NOT NULL,
	"idempotency_key" text,
	"request_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "household_members_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "household_members_idempotency_unique" UNIQUE("society_id","added_by_membership_id","idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "membership_role_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"scope_type" text DEFAULT 'society' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "membership_role_assignments_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "membership_role_assignments_unique" UNIQUE("society_id","membership_id","role_id"),
	CONSTRAINT "membership_role_assignments_status_check" CHECK ("membership_role_assignments"."status" in ('active', 'revoked')),
	CONSTRAINT "membership_role_assignments_scope_check" CHECK ("membership_role_assignments"."scope_type" in ('society', 'tower', 'floor', 'unit'))
);
--> statement-breakpoint
CREATE TABLE "role_permissions" (
	"society_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"permission_code" text NOT NULL,
	CONSTRAINT "role_permissions_pk" PRIMARY KEY("society_id","role_id","permission_code")
);
--> statement-breakpoint
CREATE TABLE "societies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"timezone" text DEFAULT 'Asia/Kolkata' NOT NULL,
	"currency_code" text DEFAULT 'INR' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "societies_slug_unique" UNIQUE("slug"),
	CONSTRAINT "societies_status_check" CHECK ("societies"."status" in ('active', 'suspended'))
);
--> statement-breakpoint
CREATE TABLE "society_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"member_type" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "society_memberships_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "society_memberships_society_user_unique" UNIQUE("society_id","user_id"),
	CONSTRAINT "society_memberships_status_check" CHECK ("society_memberships"."status" in ('active', 'suspended', 'ended'))
);
--> statement-breakpoint
CREATE TABLE "society_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"is_system_role" boolean DEFAULT true NOT NULL,
	CONSTRAINT "society_roles_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "society_roles_society_code_unique" UNIQUE("society_id","code")
);
--> statement-breakpoint
CREATE TABLE "towers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "towers_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "towers_society_code_unique" UNIQUE("society_id","code")
);
--> statement-breakpoint
CREATE TABLE "unit_occupancies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"unit_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"relationship" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"valid_from" timestamp with time zone DEFAULT now() NOT NULL,
	"valid_until" timestamp with time zone,
	CONSTRAINT "unit_occupancies_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "unit_occupancies_unit_member_unique" UNIQUE("society_id","unit_id","membership_id"),
	CONSTRAINT "unit_occupancies_relationship_check" CHECK ("unit_occupancies"."relationship" in ('owner', 'tenant')),
	CONSTRAINT "unit_occupancies_status_check" CHECK ("unit_occupancies"."status" in ('active', 'ended'))
);
--> statement-breakpoint
CREATE TABLE "units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"tower_id" uuid NOT NULL,
	"floor_id" uuid NOT NULL,
	"unit_number" text NOT NULL,
	CONSTRAINT "units_society_id_id_unique" UNIQUE("society_id","id"),
	CONSTRAINT "units_tower_number_unique" UNIQUE("society_id","tower_id","unit_number")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"display_name" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_status_check" CHECK ("users"."status" in ('active', 'suspended'))
);
--> statement-breakpoint
ALTER TABLE "floors" ADD CONSTRAINT "floors_tower_fk" FOREIGN KEY ("society_id","tower_id") REFERENCES "public"."towers"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "household_members" ADD CONSTRAINT "household_members_unit_fk" FOREIGN KEY ("society_id","unit_id") REFERENCES "public"."units"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "household_members" ADD CONSTRAINT "household_members_added_by_fk" FOREIGN KEY ("society_id","added_by_membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_role_assignments" ADD CONSTRAINT "membership_role_assignments_membership_fk" FOREIGN KEY ("society_id","membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_role_assignments" ADD CONSTRAINT "membership_role_assignments_role_fk" FOREIGN KEY ("society_id","role_id") REFERENCES "public"."society_roles"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_fk" FOREIGN KEY ("society_id","role_id") REFERENCES "public"."society_roles"("society_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "society_memberships" ADD CONSTRAINT "society_memberships_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "society_memberships" ADD CONSTRAINT "society_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "society_roles" ADD CONSTRAINT "society_roles_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "towers" ADD CONSTRAINT "towers_society_id_societies_id_fk" FOREIGN KEY ("society_id") REFERENCES "public"."societies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_occupancies" ADD CONSTRAINT "unit_occupancies_unit_fk" FOREIGN KEY ("society_id","unit_id") REFERENCES "public"."units"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_occupancies" ADD CONSTRAINT "unit_occupancies_membership_fk" FOREIGN KEY ("society_id","membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "units" ADD CONSTRAINT "units_floor_fk" FOREIGN KEY ("society_id","tower_id","floor_id") REFERENCES "public"."floors"("society_id","tower_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "household_members_unit_idx" ON "household_members" USING btree ("society_id","unit_id","created_at");--> statement-breakpoint
CREATE INDEX "society_memberships_user_idx" ON "society_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "units_society_floor_idx" ON "units" USING btree ("society_id","floor_id");