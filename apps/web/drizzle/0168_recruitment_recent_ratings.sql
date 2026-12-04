-- The 30-day WN ratings on both recruitment pools: on the clan finder's, the
-- median over the active members; on the clanless board's, the player's own.
-- Nullable: PR and WTR have no window, and an account idle past thirty days
-- has no recent figure. Both pools are rebuilt hourly, so the columns fill on
-- the next pass after the deploy.
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu', 'na', 'asia', 'cn', 'ru'] LOOP
    IF to_regclass(r || '_clan_recruitment') IS NOT NULL THEN
      EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS wn7_30d real, ADD COLUMN IF NOT EXISTS wn8_30d real, ADD COLUMN IF NOT EXISTS wnx_30d real', r || '_clan_recruitment');
    END IF;
    IF to_regclass(r || '_clanless_players') IS NOT NULL THEN
      EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS wn7_30d real, ADD COLUMN IF NOT EXISTS wn8_30d real, ADD COLUMN IF NOT EXISTS wnx_30d real', r || '_clanless_players');
    END IF;
  END LOOP;
END $$;
