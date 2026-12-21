-- New fastest three-mark holders per vehicle, detected by
-- mark-records-cron from *_tank_mark_holders and announced on Discord.
CREATE TABLE IF NOT EXISTS mark_records (
  region text NOT NULL,
  tank_id bigint NOT NULL,
  account_id bigint NOT NULL,
  nickname text NOT NULL,
  marked_by integer NOT NULL,
  marked_at timestamptz NOT NULL,
  previous_account_id bigint,
  previous_nickname text,
  previous_marked_by integer,
  detected_at timestamptz NOT NULL DEFAULT now(),
  announced_at timestamptz,
  message_id text,
  PRIMARY KEY (region, tank_id, account_id)
);
CREATE INDEX IF NOT EXISTS mark_records_pending_idx
  ON mark_records (announced_at, detected_at);

-- What mark-records-cron reads every two minutes: the three-mark holders we
-- saw earn the mark, by when they were recorded. Partial, so it holds a few
-- thousand rows of the tens of millions. CONCURRENTLY, so run outside a
-- transaction (psql -f runs each statement on its own).
CREATE INDEX CONCURRENTLY IF NOT EXISTS eu_tank_mark_holders_fresh3_idx
  ON eu_tank_mark_holders (recorded_at) WHERE marks = 3 AND mark_observed;
CREATE INDEX CONCURRENTLY IF NOT EXISTS na_tank_mark_holders_fresh3_idx
  ON na_tank_mark_holders (recorded_at) WHERE marks = 3 AND mark_observed;
CREATE INDEX CONCURRENTLY IF NOT EXISTS asia_tank_mark_holders_fresh3_idx
  ON asia_tank_mark_holders (recorded_at) WHERE marks = 3 AND mark_observed;
CREATE INDEX CONCURRENTLY IF NOT EXISTS cn_tank_mark_holders_fresh3_idx
  ON cn_tank_mark_holders (recorded_at) WHERE marks = 3 AND mark_observed;
