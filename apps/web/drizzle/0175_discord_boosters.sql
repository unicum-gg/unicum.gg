CREATE TABLE IF NOT EXISTS "discord_boosters" (
  "discord_user_id" text PRIMARY KEY NOT NULL,
  "since" timestamp with time zone NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
