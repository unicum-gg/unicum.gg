-- How a clan takes members (open / restricted / closed) and its published
-- minimums, off the portal claninfo call the clan refresh already makes for
-- the languages. Nullable: a clan reads as unknown until its next refresh.
-- Copied onto the clan finder's pool, which is rebuilt hourly from the clans.
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu', 'na', 'asia'] LOOP
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS recruiting_policy text, ADD COLUMN IF NOT EXISTS recruiting_min_winrate real, ADD COLUMN IF NOT EXISTS recruiting_min_battles integer', r || '_clans');
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS recruiting_policy text, ADD COLUMN IF NOT EXISTS recruiting_min_winrate real, ADD COLUMN IF NOT EXISTS recruiting_min_battles integer', r || '_clan_recruitment');
  END LOOP;
END $$;
