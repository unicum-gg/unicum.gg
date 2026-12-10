-- Index `*_tank_mark_holders` by account, for the rebuild that drops the marks
-- read before the portal parser was fixed (see `MARKS_RELIABLE_SINCE`): it
-- replaces one chunk of accounts' rows at a time, and the primary key leads
-- with the vehicle. Written by hand: drizzle-kit cannot see factory tables.
--
-- CONCURRENTLY, so the live writers are never blocked; psql runs each
-- statement on its own, which CONCURRENTLY requires.

CREATE INDEX CONCURRENTLY IF NOT EXISTS eu_tank_mark_holders_account_idx
    ON public.eu_tank_mark_holders USING btree (account_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS na_tank_mark_holders_account_idx
    ON public.na_tank_mark_holders USING btree (account_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS asia_tank_mark_holders_account_idx
    ON public.asia_tank_mark_holders USING btree (account_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS cn_tank_mark_holders_account_idx
    ON public.cn_tank_mark_holders USING btree (account_id);
