-- The streamers board (`/players/streamers`): each channel's follower count,
-- refreshed daily by the reconcile cron, and the viewers of every live WoT
-- stream sampled every five minutes, the only history of it anywhere since
-- Twitch keeps none a stranger can read back. See
-- `packages/shared/src/db/schema/streamers.ts`.
--
-- Additive only, written by hand.
SET lock_timeout = '10s';

ALTER TABLE public.streamers
  ADD COLUMN IF NOT EXISTS followers integer,
  ADD COLUMN IF NOT EXISTS followers_at timestamp with time zone;

CREATE TABLE IF NOT EXISTS public.streamer_live_samples (
  twitch_user_id text NOT NULL,
  sampled_at timestamp with time zone NOT NULL,
  viewers integer NOT NULL,
  PRIMARY KEY (twitch_user_id, sampled_at)
);
CREATE INDEX IF NOT EXISTS streamer_live_samples_sampled_at_idx
  ON public.streamer_live_samples USING btree (sampled_at);
