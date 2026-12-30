-- How many tanks each account has played, by tier, for the tanks board
-- (`/players/tanks`): one row per account, written by `recordCurrentSnapshot`
-- every time it holds an account's `tanks/stats` list, and seeded for
-- everybody else by `pnpm --filter @unicum.gg/worker backfill-player-tanks`.
--
-- Denormalised because counting tanks per player on the read path is a walk
-- of `*_tank_snapshots`, the largest table we have. See
-- `packages/shared/src/db/schema/player-tanks.ts`.
--
-- Additive CREATE TABLE only, written by hand (the per-region factory makes
-- drizzle-kit blind to these tables).
SET lock_timeout = '10s';

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu','na','asia','cn'] LOOP
    EXECUTE format($f$
      CREATE TABLE IF NOT EXISTS public.%I_player_tanks (
        account_id bigint PRIMARY KEY NOT NULL,
        tanks_by_tier integer[] DEFAULT '{}' NOT NULL,
        tanks_total integer DEFAULT 0 NOT NULL,
        battles integer DEFAULT 0 NOT NULL,
        measured_at timestamp with time zone DEFAULT now() NOT NULL
      )
    $f$, r);
    EXECUTE format($f$
      CREATE INDEX IF NOT EXISTS %I_player_tanks_total_idx
        ON public.%I_player_tanks USING btree (tanks_total DESC)
        WHERE tanks_total > 0
    $f$, r, r);
  END LOOP;
END $$;
