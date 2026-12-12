-- AI chat: conversations, messages, the usage meter, paid-model credit and the
-- one-answer-in-flight lock. All global (they hang off the login), so no
-- per-region tables and nothing for the factory pattern to hide.

CREATE TABLE IF NOT EXISTS "chat_conversation" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "title" text,
  "region" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "chat_conversation_user_idx"
  ON "chat_conversation" ("user_id", "updated_at");

CREATE TABLE IF NOT EXISTS "chat_message" (
  "id" text PRIMARY KEY NOT NULL,
  "conversation_id" text NOT NULL REFERENCES "chat_conversation"("id") ON DELETE CASCADE,
  "role" text NOT NULL,
  "parts" jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "chat_message_conversation_idx"
  ON "chat_message" ("conversation_id", "created_at");

CREATE TABLE IF NOT EXISTS "chat_usage" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "tier" text NOT NULL,
  "model" text NOT NULL,
  "input_tokens" integer DEFAULT 0 NOT NULL,
  "cached_tokens" integer DEFAULT 0 NOT NULL,
  "output_tokens" integer DEFAULT 0 NOT NULL,
  "cost_micros" bigint DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "chat_usage_user_idx"
  ON "chat_usage" ("user_id", "tier", "created_at");

CREATE TABLE IF NOT EXISTS "chat_credit" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "source" text NOT NULL,
  "charge_id" text UNIQUE,
  "granted_micros" bigint NOT NULL,
  "remaining_micros" bigint NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "chat_credit_user_idx"
  ON "chat_credit" ("user_id", "expires_at");

CREATE TABLE IF NOT EXISTS "chat_inflight" (
  "user_id" text PRIMARY KEY NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "until" timestamp with time zone NOT NULL
);
