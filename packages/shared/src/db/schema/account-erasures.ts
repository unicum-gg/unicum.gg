import { sql } from "drizzle-orm";
import {
  bigint,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Why an account's data was erased.
 *
 * Kept on every row so the two sources stay distinguishable: the first is an
 * obligation and the second a choice, and a later change of policy about the
 * second must be able to find its rows.
 */
export enum ErasureReason {
  /**
   * Named in one of the deletion requests Wargaming mails its API developers
   * (a zip of SPA ids, one per month of requests). Authoritative on its own.
   */
  WargamingRequest = "wargaming_request",
  /**
   * Found by the sweep: Wargaming answers the account as erased (no record at
   * all, or every statistic reset to zero) and its name no longer resolves to
   * it. Every account of every request mailed so far reads that way from the
   * day it was requested, and so do about 0.7% of the accounts we hold that no
   * mail named, which Wargaming emptied on its own (see `@unicum.gg/core/
   * erasure/detect`). Erased too, since nothing is left upstream to show.
   */
  WipedUpstream = "wiped_upstream",
  /**
   * The player removed their own profile from the site, from the settings
   * while signed in (the Wargaming sign-in is what proves the account is
   * theirs). Their right to object to a processing based on our legitimate
   * interest (GDPR art. 21). The only reason the player can undo: the
   * account still exists, and showing it again lets the site read it afresh.
   */
  Objection = "objection",
}

/**
 * Every account whose data we erased or are about to, and why.
 *
 * This is the record of the obligation as much as the work queue: a request
 * Wargaming mailed leaves a row here whether or not we ever held the account,
 * so "was it handled" is always answerable. It is also the exclusion list the
 * database enforces: the triggers of migration `0186` refuse any write that
 * would bring a confirmed account back into the per-region tables, whichever
 * path it arrives by (a clan's event log, a tournament re-mirrored, an old
 * battle uploaded late).
 *
 * Keyed on (region, account) because the id ranges of the realms overlap.
 *
 * A row the sweep found is a CANDIDATE until a second reading at least a day
 * later agrees (`confirmed_at`), so one bad answer from Wargaming can never
 * erase anybody; a row from a mailed request is confirmed on arrival. Only
 * confirmed rows are erased and only confirmed rows are enforced.
 */
export const accountErasures = pgTable(
  "account_erasures",
  {
    /** A `Region`. */
    region: text("region").notNull(),
    accountId: bigint("account_id", { mode: "number" }).notNull(),
    /** An `ErasureReason`. */
    reason: text("reason").notNull(),
    /** Where it came from: the imported file's name, or `sweep`. */
    source: text("source"),
    detectedAt: timestamp("detected_at", { withTimezone: true }).notNull().defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    erasedAt: timestamp("erased_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.region, t.accountId] }),
    index("account_erasures_pending_idx")
      .on(t.region, t.confirmedAt)
      .where(sql`${t.confirmedAt} IS NOT NULL AND ${t.erasedAt} IS NULL`),
    index("account_erasures_candidates_idx")
      .on(t.region, t.detectedAt)
      .where(sql`${t.confirmedAt} IS NULL`),
  ],
);

/**
 * How far the erasure sweep has walked each region's accounts.
 *
 * In Postgres rather than Redis for `window_refresh_state`'s reason: the
 * instance evicts keys with no TTL, and a lost cursor would restart a pass
 * that takes about a day. One row per region.
 */
export const erasureSweepState = pgTable("erasure_sweep_state", {
  /** A `Region`. */
  region: text("region").primaryKey(),
  /** The last account id the current pass asked about; 0 starts a pass. */
  cursor: bigint("cursor", { mode: "number" }).notNull().default(0),
  passStartedAt: timestamp("pass_started_at", { withTimezone: true }),
  /** When the last complete pass ended, which is what says it keeps up. */
  passCompletedAt: timestamp("pass_completed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
