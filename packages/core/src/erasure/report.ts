import { ErasureReason } from "@unicum.gg/shared/db/schema/account-erasures";

/**
 * What one tick of the erasure did on one realm, and the line it says on
 * Discord. Pure, so the wording is tested rather than read in a channel.
 */
export type ErasureTickReport = {
  region: string;
  /** Accounts the walk asked the realm about. */
  asked: number;
  /** First readings recorded as candidates. */
  candidates: number;
  /** Candidates a second reading confirmed. */
  confirmed: number;
  /** Candidates a second reading cleared. */
  cleared: number;
  /** Accounts erased, by reason. */
  erased: Record<ErasureReason, number>;
  rows: number;
  replays: number;
  /** Signed-in accounts linked to an erased one, for a person to handle. */
  signedIn: string[];
  /** The walk stopped on implausibly many candidates. */
  breaker: boolean;
  /** The walk reached the end of the realm's accounts. */
  passCompleted: boolean;
  /** Why a batch of erasures failed, if one did. */
  failed: string | null;
};

export function emptyReport(region: string): ErasureTickReport {
  return {
    region,
    asked: 0,
    candidates: 0,
    confirmed: 0,
    cleared: 0,
    erased: {
      [ErasureReason.WargamingRequest]: 0,
      [ErasureReason.WipedUpstream]: 0,
      [ErasureReason.Objection]: 0,
    },
    rows: 0,
    replays: 0,
    signedIn: [],
    breaker: false,
    passCompleted: false,
    failed: null,
  };
}

/**
 * The logins among `signedIn` a person has to close by hand: every one but
 * those of players who removed their own profile, whose login is exactly what
 * must stay (they are still a user of the site, only no longer on it).
 */
export function loginsToClose(
  region: string,
  signedIn: readonly string[],
  pending: readonly { accountId: number; reason: ErasureReason }[],
): string[] {
  const kept = new Set(
    pending.filter((p) => p.reason === ErasureReason.Objection).map((p) => `${region}-${p.accountId}`),
  );
  return signedIn.filter((login) => !kept.has(login));
}

const n = (value: number) => value.toLocaleString("en-US");

/**
 * The lines worth a person's attention, or none.
 *
 * Silent on an ordinary tick (a walk that found nothing, or candidates still
 * waiting for their second reading), so the channel carries what was erased,
 * what needs a hand, and what looks wrong, and nothing else.
 */
export function reportLines(report: ErasureTickReport): string[] {
  const lines: string[] = [];
  const requested = report.erased[ErasureReason.WargamingRequest];
  const wiped = report.erased[ErasureReason.WipedUpstream];
  // A removal from the settings is erased on the spot and only reaches a tick
  // when that failed and the row was left for the cron to finish.
  const objected = report.erased[ErasureReason.Objection];
  const total = requested + wiped + objected;
  if (total > 0) {
    const parts = [
      requested > 0 ? `${n(requested)} requested by Wargaming` : null,
      wiped > 0 ? `${n(wiped)} wiped upstream` : null,
      objected > 0 ? `${n(objected)} removed by the player` : null,
    ].filter(Boolean);
    const replays = report.replays > 0 ? `, ${n(report.replays)} replay(s)` : "";
    lines.push(
      `🧹 [erasure] ${report.region}: erased ${n(total)} account(s) (${parts.join(", ")}), ${n(report.rows)} row(s)${replays}.`,
    );
  }
  if (report.signedIn.length > 0) {
    lines.push(
      `⚠️ [erasure] ${report.region}: ${report.signedIn.length} erased account(s) have a unicum.gg login to close by hand: ${report.signedIn.join(", ")}.`,
    );
  }
  if (report.breaker) {
    lines.push(
      `🚨 [erasure] ${report.region}: stopped, ${n(report.candidates)} of ${n(report.asked)} accounts read as erased, which is not plausible. Nothing was erased on this reading; check Wargaming's API before the next tick.`,
    );
  }
  if (report.failed) {
    lines.push(
      `🚨 [erasure] ${report.region}: a batch of erasures failed and is retried next tick: ${report.failed}`,
    );
  }
  return lines;
}
