-- Every Marks of Excellence level seen on a vehicle, with the battles it took
-- (see packages/shared/src/db/schema/tank-mark-holders.ts). Written when a mark
-- is written, with no battle floor, and read by each vehicle's Marks tab in
-- place of the nightly *_top_marks_by_tank. On every region serving players
-- (eu, na, asia, cn). Written by hand: drizzle-kit cannot see factory tables.
--
-- New tables only, so nothing here waits on a lock. Fill them afterwards with
-- `pnpm --filter @unicum.gg/worker backfill-mark-holders [region]`.

SET lock_timeout = '10s';

CREATE TABLE IF NOT EXISTS public.eu_tank_mark_holders (
    tank_id integer NOT NULL,
    account_id bigint NOT NULL,
    marks smallint NOT NULL,
    marked_by integer NOT NULL,
    mark_observed boolean NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT eu_tank_mark_holders_tank_id_account_id_marks_pk PRIMARY KEY (tank_id, account_id, marks)
);
CREATE INDEX IF NOT EXISTS eu_tank_mark_holders_rank_idx
    ON public.eu_tank_mark_holders USING btree (tank_id, marks, marked_by);

CREATE TABLE IF NOT EXISTS public.na_tank_mark_holders (
    tank_id integer NOT NULL,
    account_id bigint NOT NULL,
    marks smallint NOT NULL,
    marked_by integer NOT NULL,
    mark_observed boolean NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT na_tank_mark_holders_tank_id_account_id_marks_pk PRIMARY KEY (tank_id, account_id, marks)
);
CREATE INDEX IF NOT EXISTS na_tank_mark_holders_rank_idx
    ON public.na_tank_mark_holders USING btree (tank_id, marks, marked_by);

CREATE TABLE IF NOT EXISTS public.asia_tank_mark_holders (
    tank_id integer NOT NULL,
    account_id bigint NOT NULL,
    marks smallint NOT NULL,
    marked_by integer NOT NULL,
    mark_observed boolean NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT asia_tank_mark_holders_tank_id_account_id_marks_pk PRIMARY KEY (tank_id, account_id, marks)
);
CREATE INDEX IF NOT EXISTS asia_tank_mark_holders_rank_idx
    ON public.asia_tank_mark_holders USING btree (tank_id, marks, marked_by);

CREATE TABLE IF NOT EXISTS public.cn_tank_mark_holders (
    tank_id integer NOT NULL,
    account_id bigint NOT NULL,
    marks smallint NOT NULL,
    marked_by integer NOT NULL,
    mark_observed boolean NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cn_tank_mark_holders_tank_id_account_id_marks_pk PRIMARY KEY (tank_id, account_id, marks)
);
CREATE INDEX IF NOT EXISTS cn_tank_mark_holders_rank_idx
    ON public.cn_tank_mark_holders USING btree (tank_id, marks, marked_by);
