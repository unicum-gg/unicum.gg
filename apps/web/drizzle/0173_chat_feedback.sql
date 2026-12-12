-- A reader's verdict on an answer (up or down, null for none), and the
-- Discord message the answer was logged as, which the verdict reacts on.
ALTER TABLE "chat_message" ADD COLUMN IF NOT EXISTS "feedback" text;
ALTER TABLE "chat_message" ADD COLUMN IF NOT EXISTS "discord_message_id" text;
