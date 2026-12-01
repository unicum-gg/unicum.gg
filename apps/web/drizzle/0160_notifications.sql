-- What the site has to tell a signed-in account: the bell in the top bar.
-- Written by hand (see AGENTS.md, Database migrations). One new global table,
-- so nothing waits on a lock and it is safe ahead of the deploy.
CREATE TABLE IF NOT EXISTS "notifications" (
  "id" serial PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "kind" text NOT NULL,
  "payload" jsonb NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "read_at" timestamp with time zone
);

CREATE INDEX IF NOT EXISTS "notifications_user_idx"
  ON "notifications" ("user_id", "created_at");
