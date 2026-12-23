-- When the player last left the game, as Wargaming reports it (`logout_at` on
-- `account/info`), shown on the profile as "last seen online".
--
-- Not to be confused with `last_seen_at`, which is when WE last read the
-- account, nor with `last_battle_at`: a player can log in, sit in the garage
-- and log out without fighting, which moves this and not that.
--
-- Nullable with no default, so each ALTER is a catalogue change and rewrites
-- nothing. Rows fill on each account's next read of `account/info` (the
-- snapshot pipeline reads it for every due account, played or not), and the
-- profile hides the line while it is null. No backfill: no snapshot ever
-- stored the value.
--
-- Apply it with a lock timeout, never as is while the nightly pg_dump runs:
-- the ALTER needs ACCESS EXCLUSIVE, the dump holds ACCESS SHARE on every
-- table for hours, and the waiting ALTER blocks every query behind it (81 of
-- them in two minutes on 2026-12-23). The `lock_timeout` below makes a blocked
-- attempt fail after 3s instead; retry until it passes.
--
-- Additive only, written by hand (the schema factory pattern makes drizzle-kit
-- blind to the per-region tables).
SET lock_timeout = '3s';

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu','na','asia','cn'] LOOP
    EXECUTE format('ALTER TABLE %1$I_players ADD COLUMN IF NOT EXISTS logout_at timestamptz', r);
  END LOOP;
END $$;
