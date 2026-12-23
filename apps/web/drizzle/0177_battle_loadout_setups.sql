-- Both setup groups of a battle's loadout, whole: every layout of the
-- equipment-and-directives group and of the rounds-and-consumables group, and
-- which one was active.
--
-- The flat columns keep holding the ACTIVE layout, which is what every
-- aggregate reads. This one is for drawing a battle the way the garage is
-- drawn: the second setup beside the one played. The recording always carried
-- both; until now only the active one was kept.
--
-- A nullable column with no default, so adding it rewrites nothing. The lock
-- timeout is there because an ALTER waits behind whatever holds the table (the
-- nightly pg_dump above all) and everything queued behind the ALTER waits with
-- it: better to fail fast and run the file again.
SET lock_timeout = '5s';

ALTER TABLE eu_battle_loadouts   ADD COLUMN IF NOT EXISTS setups jsonb;
ALTER TABLE na_battle_loadouts   ADD COLUMN IF NOT EXISTS setups jsonb;
ALTER TABLE asia_battle_loadouts ADD COLUMN IF NOT EXISTS setups jsonb;
ALTER TABLE cn_battle_loadouts   ADD COLUMN IF NOT EXISTS setups jsonb;
