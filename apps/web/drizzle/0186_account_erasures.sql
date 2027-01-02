-- Account erasure: the record of every account Wargaming deleted, and the
-- database-side guard that keeps an erased account from coming back.
-- See `@unicum.gg/core/erasure` for the why; written by hand because the
-- triggers span the per-region tables drizzle-kit cannot see.
--
-- Apply in ONE transaction: psql "$DATABASE_URL" -1 -f <this file>.
-- Creating a trigger locks its table against writes, and a lock request
-- queued behind a long transaction queues every writer behind itself, so the
-- wait is bounded: on a timeout nothing is applied, and it is safe to rerun.
SET lock_timeout = '3s';
SET client_min_messages = warning;

CREATE TABLE IF NOT EXISTS account_erasures (
  region text NOT NULL,
  account_id bigint NOT NULL,
  reason text NOT NULL,
  source text,
  detected_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  erased_at timestamptz,
  PRIMARY KEY (region, account_id)
);

CREATE INDEX IF NOT EXISTS account_erasures_pending_idx
  ON account_erasures (region, confirmed_at)
  WHERE confirmed_at IS NOT NULL AND erased_at IS NULL;

CREATE INDEX IF NOT EXISTS account_erasures_candidates_idx
  ON account_erasures (region, detected_at)
  WHERE confirmed_at IS NULL;

CREATE TABLE IF NOT EXISTS erasure_sweep_state (
  region text PRIMARY KEY,
  cursor bigint NOT NULL DEFAULT 0,
  pass_started_at timestamptz,
  pass_completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Only CONFIRMED rows are enforced: a candidate the sweep has read once is
-- still an account in use as far as every writer is concerned.
CREATE OR REPLACE FUNCTION erasure_is_confirmed(p_region text, p_account bigint)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM account_erasures
    WHERE region = p_region AND account_id = p_account AND confirmed_at IS NOT NULL
  )
$$;

-- A row that is an erased account's own is dropped on the way in, silently:
-- returning NULL from a BEFORE trigger skips the row and nothing else, so a
-- batch writing a hundred rows writes the ninety-nine that are allowed.
CREATE OR REPLACE FUNCTION erasure_skip_account_row()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.account_id IS NOT NULL AND erasure_is_confirmed(TG_ARGV[0], NEW.account_id) THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END
$$;

-- A battle belongs to every participant, so the erased player's vehicle stays
-- with its figures and loses the account on it, which the site already draws
-- as it draws a bot. Their id leaves the participant and reporter lists, their
-- wallet (`personal`, the first reporter's) goes when they reported first, and
-- the stored replay goes when it was theirs. This is also how the executor
-- scrubs a battle already held: a no-op update fires it.
CREATE OR REPLACE FUNCTION erasure_scrub_battle()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  erased bigint[];
BEGIN
  SELECT array_agg(e.account_id) INTO erased
  FROM account_erasures e
  WHERE e.region = TG_ARGV[0]
    AND e.confirmed_at IS NOT NULL
    AND e.account_id = ANY (
      coalesce(NEW.player_ids, '{}') || coalesce(NEW.reported_by, '{}')
        || coalesce(ARRAY[NEW.replay_by], '{}')
    );
  IF erased IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.reported_by IS NOT NULL AND NEW.reported_by[1] = ANY (erased) THEN
    NEW.personal := NULL;
  END IF;
  IF NEW.replay_by = ANY (erased) THEN
    NEW.replay_by := NULL;
    NEW.replay_key := NULL;
    NEW.replay_stored_at := NULL;
  END IF;
  IF NEW.player_ids IS NOT NULL THEN
    NEW.player_ids := ARRAY(SELECT x FROM unnest(NEW.player_ids) x WHERE x <> ALL (erased));
  END IF;
  IF NEW.reported_by IS NOT NULL THEN
    NEW.reported_by := ARRAY(SELECT x FROM unnest(NEW.reported_by) x WHERE x <> ALL (erased));
  END IF;
  IF NEW.vehicles IS NOT NULL THEN
    NEW.vehicles := (
      SELECT coalesce(
        jsonb_agg(
          -- Cast only what is a plain integer: one odd value must not make the
          -- whole write fail. The nested CASE is what guarantees the order.
          CASE WHEN (CASE WHEN (v ->> 'account') ~ '^[0-9]{1,18}$'
                          THEN (v ->> 'account')::bigint END) = ANY (erased)
               THEN v - 'account' ELSE v END
          ORDER BY o
        ),
        '[]'::jsonb
      )
      FROM jsonb_array_elements(NEW.vehicles) WITH ORDINALITY AS t (v, o)
    );
  END IF;
  RETURN NEW;
END
$$;

-- The guarded tables are `guardedTables()` in `@unicum.gg/core/erasure/plan`,
-- which `plan.test.ts` holds this list to. Wargaming's three realms only
-- (`RegionCapability.AccountErasure`).
DO $$
DECLARE
  r text;
  t text;
BEGIN
  FOREACH r IN ARRAY ARRAY['eu', 'na', 'asia'] LOOP
    FOREACH t IN ARRAY ARRAY[
      'player_clan_history',
      'player_garage',
      'player_languages',
      'player_marks',
      'player_name_history',
      'player_period_ratings',
      'player_ratings',
      'player_refresh_queue',
      'player_tanks',
      'player_tier_window_ratings',
      'tank_loadouts',
      'tank_mark_holders',
      'top_marks_by_tank',
      'top_players',
      'top_players_by_tank',
      'clanless_players',
      'hof_vehicle_rows',
      'maneuvers_players',
      'maneuvers_player_history',
      'onslaught_daily',
      'onslaught_rating_history',
      'onslaught_ratings',
      'tournament_player_ratings',
      'tournament_player_skills',
      'tournament_team_players',
      'clan_members',
      'clan_recent_events',
      'battle_loadouts',
      'players'
    ] LOOP
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', r || '_' || t || '_erasure', r || '_' || t);
      EXECUTE format(
        'CREATE TRIGGER %I BEFORE INSERT ON %I FOR EACH ROW EXECUTE FUNCTION erasure_skip_account_row(%L)',
        r || '_' || t || '_erasure', r || '_' || t, r
      );
    END LOOP;
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', r || '_battles_erasure', r || '_battles');
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE INSERT OR UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION erasure_scrub_battle(%L)',
      r || '_battles_erasure', r || '_battles', r
    );
  END LOOP;
END
$$;
