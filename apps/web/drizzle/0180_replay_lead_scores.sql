-- What the recorder did in a battle, copied onto the recording so the catalogue
-- can rank on it without unpacking every battle's `vehicles` per page.
--
-- Measured on EU, 2026-12-30, one page of twenty ranked by damage: the lateral
-- unpacked 2,294 battles to return 20 rows and the query took 349ms, against
-- 111ms reading these columns and 40ms once the page is also cut before the
-- nickname and the clan are joined on.
--
-- Safe to copy once rather than keep in step, because a battle's own row never
-- rewrites them: `storeBattles` upserts `reported_by` and nothing else, on the
-- stated grounds that two senders of one battle report the same server-side
-- results. Null therefore means only "not read yet", which is a recording
-- written before its battle, and the backfill below closes that.
--
-- No index, deliberately: a realm holds a few thousand recordings, so the
-- top-N sort over them is about a millisecond and an index would only make
-- every upload pay a write. Revisit if a realm ever grows past that.
ALTER TABLE "battle_replays" ADD COLUMN IF NOT EXISTS "lead_damage" integer;
ALTER TABLE "battle_replays" ADD COLUMN IF NOT EXISTS "lead_xp" integer;
ALTER TABLE "battle_replays" ADD COLUMN IF NOT EXISTS "lead_kills" integer;
ALTER TABLE "battle_replays" ADD COLUMN IF NOT EXISTS "lead_assist" integer;

-- The backfill, one statement per realm because the battles live in a table per
-- realm while the recordings share one. The MAX is what the lateral computed
-- per order: a respawn mode gives one account several lines, and each order
-- ranks on its own maximum, so the four columns need not name the same line.
-- Re-runnable: it only writes the rows that hold no score yet.
UPDATE "battle_replays" rr SET
  "lead_damage" = s.damage, "lead_xp" = s.xp,
  "lead_kills" = s.kills, "lead_assist" = s.assist
FROM (
  SELECT b."arena_unique_id", b."started_at", (v->>'account')::bigint AS account_id,
         max(coalesce((v->>'damage')::int, 0)) AS damage,
         max(coalesce((v->>'xp')::int, 0)) AS xp,
         max(coalesce((v->>'kills')::int, 0)) AS kills,
         max(coalesce((v->>'radio')::int, 0) + coalesce((v->>'track')::int, 0)
             + coalesce((v->>'stun')::int, 0)) AS assist
  FROM "eu_battles" b, LATERAL jsonb_array_elements(b."vehicles") v
  WHERE v ? 'account'
  GROUP BY 1, 2, 3
) s
WHERE rr."region" = 'eu' AND rr."lead_damage" IS NULL
  AND rr."arena_unique_id" = s."arena_unique_id"
  AND rr."started_at" = s."started_at"
  AND rr."account_id" = s.account_id;

UPDATE "battle_replays" rr SET
  "lead_damage" = s.damage, "lead_xp" = s.xp,
  "lead_kills" = s.kills, "lead_assist" = s.assist
FROM (
  SELECT b."arena_unique_id", b."started_at", (v->>'account')::bigint AS account_id,
         max(coalesce((v->>'damage')::int, 0)) AS damage,
         max(coalesce((v->>'xp')::int, 0)) AS xp,
         max(coalesce((v->>'kills')::int, 0)) AS kills,
         max(coalesce((v->>'radio')::int, 0) + coalesce((v->>'track')::int, 0)
             + coalesce((v->>'stun')::int, 0)) AS assist
  FROM "na_battles" b, LATERAL jsonb_array_elements(b."vehicles") v
  WHERE v ? 'account'
  GROUP BY 1, 2, 3
) s
WHERE rr."region" = 'na' AND rr."lead_damage" IS NULL
  AND rr."arena_unique_id" = s."arena_unique_id"
  AND rr."started_at" = s."started_at"
  AND rr."account_id" = s.account_id;

UPDATE "battle_replays" rr SET
  "lead_damage" = s.damage, "lead_xp" = s.xp,
  "lead_kills" = s.kills, "lead_assist" = s.assist
FROM (
  SELECT b."arena_unique_id", b."started_at", (v->>'account')::bigint AS account_id,
         max(coalesce((v->>'damage')::int, 0)) AS damage,
         max(coalesce((v->>'xp')::int, 0)) AS xp,
         max(coalesce((v->>'kills')::int, 0)) AS kills,
         max(coalesce((v->>'radio')::int, 0) + coalesce((v->>'track')::int, 0)
             + coalesce((v->>'stun')::int, 0)) AS assist
  FROM "asia_battles" b, LATERAL jsonb_array_elements(b."vehicles") v
  WHERE v ? 'account'
  GROUP BY 1, 2, 3
) s
WHERE rr."region" = 'asia' AND rr."lead_damage" IS NULL
  AND rr."arena_unique_id" = s."arena_unique_id"
  AND rr."started_at" = s."started_at"
  AND rr."account_id" = s.account_id;

UPDATE "battle_replays" rr SET
  "lead_damage" = s.damage, "lead_xp" = s.xp,
  "lead_kills" = s.kills, "lead_assist" = s.assist
FROM (
  SELECT b."arena_unique_id", b."started_at", (v->>'account')::bigint AS account_id,
         max(coalesce((v->>'damage')::int, 0)) AS damage,
         max(coalesce((v->>'xp')::int, 0)) AS xp,
         max(coalesce((v->>'kills')::int, 0)) AS kills,
         max(coalesce((v->>'radio')::int, 0) + coalesce((v->>'track')::int, 0)
             + coalesce((v->>'stun')::int, 0)) AS assist
  FROM "cn_battles" b, LATERAL jsonb_array_elements(b."vehicles") v
  WHERE v ? 'account'
  GROUP BY 1, 2, 3
) s
WHERE rr."region" = 'cn' AND rr."lead_damage" IS NULL
  AND rr."arena_unique_id" = s."arena_unique_id"
  AND rr."started_at" = s."started_at"
  AND rr."account_id" = s.account_id;
