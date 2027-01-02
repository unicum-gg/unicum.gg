-- When the rotation should next ask about a clan's Clan Wars.
--
-- The rotation's last per-clan call and the one that buys least: one
-- `globalmap/claninfo` per clan per cycle, on the documented-API bucket the
-- snapshot pipeline holds continuously. Measured on Europe 2027-01-02, clans
-- whose newest snapshot carries a Clan Wars battle or a province: 4,234 of
-- 13,986 at 30+ members, 3,053 of 28,384, 2,589 of 104,539 and 747 of 84,600.
-- 10,623 of 231,509, so 95.4% of those calls come back empty.
--
-- A queue in a column, like `stronghold_due_at` beside it and for the same
-- reason: claiming is an indexed read and a restart loses nothing, because the
-- schedule lives in the table. A clan ON the map is stamped due at once and so
-- keeps being read every cycle; one off it waits `CLAN_GLOBAL_MAP_CADENCE_MS`.
--
-- Written by hand (see AGENTS.md): `db:generate` cannot see a table declared
-- inside `makeClansTable(region)`.
--
-- Defaults to the epoch so every existing row is immediately due, which is
-- exactly today's behaviour, and the realm drifts onto the cadence as the
-- rotation reaches each clan. No seeding and no spreading needed: this column
-- gates a call INSIDE the rotation's own loop rather than selecting clans of
-- its own, so it can never ask for more work than the rotation was already
-- doing. That is the difference from `portal_refreshed_at`, which had to be
-- spread because null there means "due" for a claim that runs on its own.
SET lock_timeout = '2s';

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu', 'na', 'asia', 'cn'] LOOP
    EXECUTE format(
      'ALTER TABLE %I ADD COLUMN IF NOT EXISTS global_map_due_at timestamp with time zone DEFAULT ''epoch'' NOT NULL',
      r || '_clans');
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS "eu_clans_global_map_due_at_idx" ON "eu_clans" ("global_map_due_at");
CREATE INDEX IF NOT EXISTS "na_clans_global_map_due_at_idx" ON "na_clans" ("global_map_due_at");
CREATE INDEX IF NOT EXISTS "asia_clans_global_map_due_at_idx" ON "asia_clans" ("global_map_due_at");
CREATE INDEX IF NOT EXISTS "cn_clans_global_map_due_at_idx" ON "cn_clans" ("global_map_due_at");
