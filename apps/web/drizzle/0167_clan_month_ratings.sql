-- Every clan's form over the last 30 days, one row per (clan, metric), so the
-- /clans board can offer its 30-day window under the language filter (see
-- packages/shared/src/db/schema/clan-month-ratings.ts). Rewritten hourly by the
-- top-clans cron on every region serving clans (eu, na, asia, cn). Written by
-- hand: drizzle-kit cannot see factory tables.
--
-- New tables only, so nothing here waits on a lock.

SET lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS public.eu_clan_month_ratings (
    metric text NOT NULL,
    clan_id bigint NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    color text NOT NULL,
    emblem text,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    members_count integer NOT NULL,
    tracked_members_count integer NOT NULL,
    rated_members_count integer NOT NULL,
    avg_value numeric NOT NULL,
    battles integer NOT NULL,
    winrate real,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT eu_clan_month_ratings_metric_clan_id_pk PRIMARY KEY (metric, clan_id)
);
CREATE INDEX IF NOT EXISTS eu_clan_month_ratings_metric_avg_idx
    ON public.eu_clan_month_ratings USING btree (metric, avg_value DESC);

CREATE TABLE IF NOT EXISTS public.na_clan_month_ratings (
    metric text NOT NULL,
    clan_id bigint NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    color text NOT NULL,
    emblem text,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    members_count integer NOT NULL,
    tracked_members_count integer NOT NULL,
    rated_members_count integer NOT NULL,
    avg_value numeric NOT NULL,
    battles integer NOT NULL,
    winrate real,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT na_clan_month_ratings_metric_clan_id_pk PRIMARY KEY (metric, clan_id)
);
CREATE INDEX IF NOT EXISTS na_clan_month_ratings_metric_avg_idx
    ON public.na_clan_month_ratings USING btree (metric, avg_value DESC);

CREATE TABLE IF NOT EXISTS public.asia_clan_month_ratings (
    metric text NOT NULL,
    clan_id bigint NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    color text NOT NULL,
    emblem text,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    members_count integer NOT NULL,
    tracked_members_count integer NOT NULL,
    rated_members_count integer NOT NULL,
    avg_value numeric NOT NULL,
    battles integer NOT NULL,
    winrate real,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT asia_clan_month_ratings_metric_clan_id_pk PRIMARY KEY (metric, clan_id)
);
CREATE INDEX IF NOT EXISTS asia_clan_month_ratings_metric_avg_idx
    ON public.asia_clan_month_ratings USING btree (metric, avg_value DESC);

CREATE TABLE IF NOT EXISTS public.cn_clan_month_ratings (
    metric text NOT NULL,
    clan_id bigint NOT NULL,
    tag text NOT NULL,
    name text NOT NULL,
    color text NOT NULL,
    emblem text,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    members_count integer NOT NULL,
    tracked_members_count integer NOT NULL,
    rated_members_count integer NOT NULL,
    avg_value numeric NOT NULL,
    battles integer NOT NULL,
    winrate real,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cn_clan_month_ratings_metric_clan_id_pk PRIMARY KEY (metric, clan_id)
);
CREATE INDEX IF NOT EXISTS cn_clan_month_ratings_metric_avg_idx
    ON public.cn_clan_month_ratings USING btree (metric, avg_value DESC);
