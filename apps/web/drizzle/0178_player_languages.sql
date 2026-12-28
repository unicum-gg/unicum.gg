-- Each account's inferred languages, kept apart from the boards that read them
-- (see packages/shared/src/db/schema/player-languages.ts), so the lifetime
-- language board can rank every player of a language instead of the ones a
-- region-wide top-10,000 happened to hold. On every region serving players
-- (eu, na, asia, cn). Written by hand: drizzle-kit cannot see factory tables.
--
-- The new tables wait on no lock. The worker's top-players cron fills them on
-- its next tick, a full pass while the table is empty: about 26 minutes on EU,
-- during which the lifetime language board keeps its previous rows.

SET lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS public.eu_player_languages (
    account_id bigint PRIMARY KEY NOT NULL,
    languages text[] NOT NULL,
    history_fetched_at timestamp with time zone,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS eu_player_languages_history_fetched_at_idx
    ON public.eu_player_languages USING btree (history_fetched_at);
CREATE INDEX IF NOT EXISTS eu_player_languages_computed_at_idx
    ON public.eu_player_languages USING btree (computed_at);

CREATE TABLE IF NOT EXISTS public.na_player_languages (
    account_id bigint PRIMARY KEY NOT NULL,
    languages text[] NOT NULL,
    history_fetched_at timestamp with time zone,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS na_player_languages_history_fetched_at_idx
    ON public.na_player_languages USING btree (history_fetched_at);
CREATE INDEX IF NOT EXISTS na_player_languages_computed_at_idx
    ON public.na_player_languages USING btree (computed_at);

CREATE TABLE IF NOT EXISTS public.asia_player_languages (
    account_id bigint PRIMARY KEY NOT NULL,
    languages text[] NOT NULL,
    history_fetched_at timestamp with time zone,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS asia_player_languages_history_fetched_at_idx
    ON public.asia_player_languages USING btree (history_fetched_at);
CREATE INDEX IF NOT EXISTS asia_player_languages_computed_at_idx
    ON public.asia_player_languages USING btree (computed_at);

CREATE TABLE IF NOT EXISTS public.cn_player_languages (
    account_id bigint PRIMARY KEY NOT NULL,
    languages text[] NOT NULL,
    history_fetched_at timestamp with time zone,
    computed_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS cn_player_languages_history_fetched_at_idx
    ON public.cn_player_languages USING btree (history_fetched_at);
CREATE INDEX IF NOT EXISTS cn_player_languages_computed_at_idx
    ON public.cn_player_languages USING btree (computed_at);

-- How far each region's full pass got, so a pass a redeploy interrupts is
-- resumed rather than read as complete.
CREATE TABLE IF NOT EXISTS public.player_languages_state (
    region text PRIMARY KEY NOT NULL,
    full_pass_at timestamp with time zone,
    full_pass_cursor bigint,
    ratings_synced_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- `*_player_ratings` now holds every account with 10,000 battles and a
-- language (895,000 rows on EU) and is upserted row by row, so a board's
-- freshness is its newest row, read through this index.
CREATE INDEX IF NOT EXISTS eu_player_ratings_computed_at_idx
    ON public.eu_player_ratings USING btree (computed_at);
CREATE INDEX IF NOT EXISTS na_player_ratings_computed_at_idx
    ON public.na_player_ratings USING btree (computed_at);
CREATE INDEX IF NOT EXISTS asia_player_ratings_computed_at_idx
    ON public.asia_player_ratings USING btree (computed_at);
CREATE INDEX IF NOT EXISTS cn_player_ratings_computed_at_idx
    ON public.cn_player_ratings USING btree (computed_at);

-- The hourly pass reads the histories written since the last one, which needs
-- an index on when a history was written: without it each pass reads the whole
-- table (2.5 GB of heap on EU). CONCURRENTLY so the history writers keep going,
-- which is also why this file must run outside a transaction (plain `psql -f`).
SET lock_timeout = 0;
CREATE INDEX CONCURRENTLY IF NOT EXISTS eu_player_clan_history_fetched_at_idx
    ON public.eu_player_clan_history USING btree (fetched_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS na_player_clan_history_fetched_at_idx
    ON public.na_player_clan_history USING btree (fetched_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS asia_player_clan_history_fetched_at_idx
    ON public.asia_player_clan_history USING btree (fetched_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS cn_player_clan_history_fetched_at_idx
    ON public.cn_player_clan_history USING btree (fetched_at);
