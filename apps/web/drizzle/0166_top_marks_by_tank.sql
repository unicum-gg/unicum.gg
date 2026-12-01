-- Who holds Marks of Excellence on each vehicle, the fastest holders of each
-- mark level (see packages/shared/src/db/schema/top-marks-by-tank.ts). Filled by the
-- nightly top-players-by-tank walk, which runs on every region serving players
-- (eu, na, asia, cn). Written by hand: drizzle-kit cannot see factory tables.
--
-- New tables only, so nothing here waits on a lock.

SET lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS public.eu_top_marks_by_tank (
    tank_id bigint NOT NULL,
    marks smallint NOT NULL,
    rank integer NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    battles integer NOT NULL,
    avg_damage real NOT NULL,
    avg_assist real NOT NULL,
    winrate real NOT NULL,
    wn7 real,
    wn8 real,
    wnx real,
    marked_by integer NOT NULL,
    mark_observed boolean NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT eu_top_marks_by_tank_tank_id_marks_rank_pk PRIMARY KEY (tank_id, marks, rank)
);

CREATE TABLE IF NOT EXISTS public.na_top_marks_by_tank (
    tank_id bigint NOT NULL,
    marks smallint NOT NULL,
    rank integer NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    battles integer NOT NULL,
    avg_damage real NOT NULL,
    avg_assist real NOT NULL,
    winrate real NOT NULL,
    wn7 real,
    wn8 real,
    wnx real,
    marked_by integer NOT NULL,
    mark_observed boolean NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT na_top_marks_by_tank_tank_id_marks_rank_pk PRIMARY KEY (tank_id, marks, rank)
);

CREATE TABLE IF NOT EXISTS public.asia_top_marks_by_tank (
    tank_id bigint NOT NULL,
    marks smallint NOT NULL,
    rank integer NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    battles integer NOT NULL,
    avg_damage real NOT NULL,
    avg_assist real NOT NULL,
    winrate real NOT NULL,
    wn7 real,
    wn8 real,
    wnx real,
    marked_by integer NOT NULL,
    mark_observed boolean NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT asia_top_marks_by_tank_tank_id_marks_rank_pk PRIMARY KEY (tank_id, marks, rank)
);

CREATE TABLE IF NOT EXISTS public.cn_top_marks_by_tank (
    tank_id bigint NOT NULL,
    marks smallint NOT NULL,
    rank integer NOT NULL,
    account_id bigint NOT NULL,
    nickname text NOT NULL,
    battles integer NOT NULL,
    avg_damage real NOT NULL,
    avg_assist real NOT NULL,
    winrate real NOT NULL,
    wn7 real,
    wn8 real,
    wnx real,
    marked_by integer NOT NULL,
    mark_observed boolean NOT NULL,
    computed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cn_top_marks_by_tank_tank_id_marks_rank_pk PRIMARY KEY (tank_id, marks, rank)
);
