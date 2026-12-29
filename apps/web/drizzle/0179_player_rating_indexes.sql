-- The lifetime player board ranks on a rating and nothing indexed one.
--
-- `*_players` carried nine indexes and not one of them on `wnx`, `wn8`, `wn7`,
-- `pr` or `wtr`, while `hr` has had a partial index since 0075 for a mode that
-- ended in May 2016. So `/{region}/players/top` without a language filter read
-- every row of the table and sorted it: measured on Europe, 2026-12-29, on a
-- quiet database, a `Parallel Seq Scan` over 2.56M rows keeping 1.03M, plus a
-- top-N heapsort, at 4,870ms. With these it is an `Index Scan` at 4.7ms.
--
-- Partial on the board's own floor (`LIFETIME_BOARD_MIN_BATTLES`), which is
-- 1.03M of Europe's rows and 22MB an index, so the five come to about 110MB
-- there and a tenth of that on the other realms. The predicate has to be
-- spelled the same way in the query for the planner to match it.
--
-- **`DESC NULLS LAST` is load-bearing on both sides.** Postgres reads a bare
-- `ORDER BY x DESC` as `DESC NULLS FIRST`, which no `NULLS LAST` index can
-- serve, so the board has to ask for `NULLS LAST` too or these buy nothing:
-- that is the state 0075 left `hr` in, used to find the rows and never to order
-- them (560ms against 1.0ms, same measurement). It is also the right ordering
-- for a ranking, since an account with no rating must not lead one.
--
-- Written by hand: `drizzle-kit` cannot see tables built by a
-- `makeXxxTable(region)` factory (see AGENTS.md) and would emit DROP TABLE for
-- every per-region one. Built CONCURRENTLY so nothing blocks the snapshot
-- pipeline's writes; about two minutes an index on Europe, seconds elsewhere.
-- `IF NOT EXISTS` because Europe's were built by hand before this file.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "eu_players_wn7_idx"   ON "eu_players"   ("wn7" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "eu_players_wn8_idx"   ON "eu_players"   ("wn8" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "eu_players_wnx_idx"   ON "eu_players"   ("wnx" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "eu_players_pr_idx"    ON "eu_players"   ("pr"  DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "eu_players_wtr_idx"   ON "eu_players"   ("wtr" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS "na_players_wn7_idx"   ON "na_players"   ("wn7" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "na_players_wn8_idx"   ON "na_players"   ("wn8" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "na_players_wnx_idx"   ON "na_players"   ("wnx" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "na_players_pr_idx"    ON "na_players"   ("pr"  DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "na_players_wtr_idx"   ON "na_players"   ("wtr" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS "asia_players_wn7_idx" ON "asia_players" ("wn7" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "asia_players_wn8_idx" ON "asia_players" ("wn8" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "asia_players_wnx_idx" ON "asia_players" ("wnx" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "asia_players_pr_idx"  ON "asia_players" ("pr"  DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "asia_players_wtr_idx" ON "asia_players" ("wtr" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;

CREATE INDEX CONCURRENTLY IF NOT EXISTS "cn_players_wn7_idx"   ON "cn_players"   ("wn7" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "cn_players_wn8_idx"   ON "cn_players"   ("wn8" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "cn_players_wnx_idx"   ON "cn_players"   ("wnx" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "cn_players_pr_idx"    ON "cn_players"   ("pr"  DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS "cn_players_wtr_idx"   ON "cn_players"   ("wtr" DESC NULLS LAST) WHERE "battles" >= 10000 AND "soft_deleted_at" IS NULL;
