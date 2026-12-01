CREATE TABLE "account_setup_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"society_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "account_setup_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "society_memberships" ADD COLUMN "auth_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "password_setup_required" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "account_setup_tokens" ADD CONSTRAINT "account_setup_tokens_membership_fk" FOREIGN KEY ("society_id","membership_id") REFERENCES "public"."society_memberships"("society_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_setup_tokens_membership_idx" ON "account_setup_tokens" USING btree ("society_id","membership_id");--> statement-breakpoint
INSERT INTO role_permissions (society_id, role_id, permission_code)
SELECT society_id, id, 'people.manage' FROM society_roles WHERE code = 'manager'
ON CONFLICT DO NOTHING;
