-- When the PORTAL half of a clan read last answered: `languages` and the
-- recruiting policy, which live on the portal and nowhere else.
--
-- The rotation paid the portal twice per clan, one `clanPortalLookup` inside
-- the info batch and one events pull, and measured on Europe 2027-01-02 that is
-- 120,714 requests a day against a bucket of about one a second, so the realm
-- answered for 1,521 of its 13,987 clans at 30+ members inside their own day.
-- Neither field the lookup buys has a window anywhere on the site, so it moves
-- to `CLAN_PORTAL_CADENCE_MS` (30 days) instead of every cycle.
--
-- Written by hand (see AGENTS.md): `db:generate` cannot see a table declared
-- inside `makeClansTable(region)` and asks whether every per-region table was
-- renamed, which is the prompt that precedes the DROP TABLEs.
--
-- Column only, so it is safe ahead of the deploy: nothing reads it until the
-- code that does lands.
SET lock_timeout = '2s';

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu', 'na', 'asia', 'cn'] LOOP
    EXECUTE format('ALTER TABLE %I ADD COLUMN IF NOT EXISTS portal_refreshed_at timestamp with time zone', r || '_clans');
  END LOOP;
END $$;

-- Seeded from `last_refreshed_at` rather than left null, because null means
-- "never read" and that is not what these rows are: until this migration a full
-- rotation ALWAYS read the portal, so the instant the rotation last ran is the
-- instant the portal last answered. Left null, every living clan would be due
-- at once, 231,509 of them on Europe, which is the starvation this change
-- exists to end.
--
-- And SPREAD over the cadence rather than copied straight across, which is the
-- half that took measuring: Europe's rows are not evenly aged, 146,939 of them
-- were refreshed inside three days, so a straight copy would come due together
-- in a month and move the same pile thirty days down the road. Subtracting
-- `id % 30` days puts each clan on its own day of the cycle, so the realm lands
-- on the steady state immediately, about 7,717 portal reads a day on Europe,
-- and a thirtieth of the catalogue is due tomorrow rather than all of it.
--
-- Clans the id-space walk wrote are the known exception: they reached the table
-- through `skipPortal`, so they carry a refresh stamp with no portal read
-- behind it and are seeded as though they had one. 83,380 Europe rows wait up
-- to a month for their first language rather than being read today, which is
-- the deliberate trade: they have held no language since the walk either way,
-- and marking them due would put the realm back where it started.
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu', 'na', 'asia', 'cn'] LOOP
    EXECUTE format(
      'UPDATE %I SET portal_refreshed_at = last_refreshed_at - make_interval(days => (id %% 30)::int) WHERE last_refreshed_at IS NOT NULL',
      r || '_clans');
  END LOOP;
END $$;

-- The rotation claims on this column, so it needs the same index
-- `last_refreshed_at` has.
CREATE INDEX IF NOT EXISTS "eu_clans_portal_refreshed_at_idx" ON "eu_clans" ("portal_refreshed_at");
CREATE INDEX IF NOT EXISTS "na_clans_portal_refreshed_at_idx" ON "na_clans" ("portal_refreshed_at");
CREATE INDEX IF NOT EXISTS "asia_clans_portal_refreshed_at_idx" ON "asia_clans" ("portal_refreshed_at");
CREATE INDEX IF NOT EXISTS "cn_clans_portal_refreshed_at_idx" ON "cn_clans" ("portal_refreshed_at");
