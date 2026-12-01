-- A player who left a clan recently is on the clanless board whatever their
-- 30-day count, and that count is null when no snapshot pair covers the window.
-- Null reads as "rhythm unknown" in the fit, where a zero would read as idle.
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu', 'na', 'asia'] LOOP
    EXECUTE format('ALTER TABLE %I ALTER COLUMN battles_30d DROP NOT NULL', r || '_clanless_players');
  END LOOP;
END $$;
