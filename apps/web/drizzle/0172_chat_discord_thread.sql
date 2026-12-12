-- The private Discord forum post each AI chat conversation is logged to, so
-- every later exchange of the conversation lands in the same post.
ALTER TABLE "chat_conversation" ADD COLUMN IF NOT EXISTS "discord_thread_id" text;
