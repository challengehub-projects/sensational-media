-- Native Web Push (VAPID) subscriptions and broadcast history.
-- Idempotent: safe to run more than once.

CREATE TABLE IF NOT EXISTS "push_subscriptions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "endpoint" text NOT NULL,
  "p256dh" text NOT NULL,
  "auth" text NOT NULL,
  "user_agent" text,
  "is_active" boolean DEFAULT true NOT NULL,
  "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "push_subscriptions_endpoint_uidx" UNIQUE ("endpoint")
);

CREATE INDEX IF NOT EXISTS "push_subscriptions_active_idx"
  ON "push_subscriptions" ("is_active");

CREATE TABLE IF NOT EXISTS "push_broadcasts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" varchar(200) NOT NULL,
  "body" text NOT NULL,
  "url" text,
  "image" text,
  "post_id" uuid REFERENCES "posts" ("id") ON DELETE SET NULL,
  "status" varchar(20) DEFAULT 'sending' NOT NULL,
  "total_count" integer DEFAULT 0 NOT NULL,
  "sent_count" integer DEFAULT 0 NOT NULL,
  "failed_count" integer DEFAULT 0 NOT NULL,
  "removed_count" integer DEFAULT 0 NOT NULL,
  "sent_by" varchar(255) DEFAULT 'admin' NOT NULL,
  "error" text,
  "sent_at" timestamp with time zone DEFAULT now() NOT NULL,
  "completed_at" timestamp with time zone
);

CREATE INDEX IF NOT EXISTS "push_broadcasts_sent_at_idx"
  ON "push_broadcasts" ("sent_at");
