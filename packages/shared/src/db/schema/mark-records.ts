import {
  bigint,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Every time a vehicle got a new fastest three-mark holder, waiting to be
 * announced on Discord and kept once it has been.
 *
 * Queued by `mark-records-cron` from `*_tank_mark_holders` (see
 * `@unicum.gg/core/mark-records/detect` for what counts) and stamped once the
 * card carrying it is posted. In Postgres rather than Redis for
 * `changelog_state`'s reason: it is the record of what the channel was told.
 *
 * One table for every region, since the channel is one.
 * Keyed on (region, vehicle, account), so a player who takes the lead, loses
 * it and takes it back is announced once.
 */
export const markRecords = pgTable(
  "mark_records",
  {
    region: text("region").notNull(),
    tankId: bigint("tank_id", { mode: "number" }).notNull(),
    accountId: bigint("account_id", { mode: "number" }).notNull(),
    nickname: text("nickname").notNull(),
    /** Battles at the first snapshot carrying the third mark, an upper bound
     * (see `*_top_marks_by_tank.marked_by`). */
    markedBy: integer("marked_by").notNull(),
    /** When that snapshot was taken. */
    markedAt: timestamp("marked_at", { withTimezone: true }).notNull(),
    /** Who led before, null when nobody held three marks on the vehicle. */
    previousAccountId: bigint("previous_account_id", { mode: "number" }),
    previousNickname: text("previous_nickname"),
    previousMarkedBy: integer("previous_marked_by"),
    detectedAt: timestamp("detected_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** Set once the card carrying it is posted, with that card's message. */
    announcedAt: timestamp("announced_at", { withTimezone: true }),
    messageId: text("message_id"),
  },
  (t) => [
    primaryKey({ columns: [t.region, t.tankId, t.accountId] }),
    index("mark_records_pending_idx").on(t.announcedAt, t.detectedAt),
  ],
);
