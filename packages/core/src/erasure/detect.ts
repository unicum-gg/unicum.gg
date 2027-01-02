/**
 * How an account Wargaming has deleted reads from its API, and the verdict.
 *
 * Wargaming mails its API developers the SPA ids of the accounts deleted each
 * month and publishes no list anywhere else, so this is the way to act on them
 * without anybody forwarding a mail. Measured on 2027-01-02 against six of
 * those mails (July to December 2026, 67,286 ids):
 *
 * - **Every requested account reads as erased, from the month it was
 *   requested.** Of the 844 we held from the first three mails, on all three
 *   realms, 209 answered no record at all and 635 answered a record with every
 *   statistic reset: `battles` 0 where we had stored up to 109,454, no clan, no
 *   rating, sometimes a nickname replaced by `user<digits>`. Not one answered
 *   normally, and 600 sampled across all six mails read the same way.
 * - **Its name no longer leads back to it.** `account/list` searched with the
 *   name we stored or the one the realm now answers returns nothing, or an
 *   account that has since taken the name (0 of 119 resolved), where 51 of 53
 *   accounts that merely never played resolve to themselves.
 * - **A battle count cannot go down.** Nothing else in the game resets one, so
 *   a reading of 0 under a count we stored is the erasure itself.
 *
 * Those three together are the rule. The name is asked because the first two
 * readings are shared with innocent states: `account/info` answers no record
 * for an account Wargaming has locked, which still resolves by name, and 0
 * battles for an account that never played, which does too.
 *
 * **It finds more than the mails name, and that is deliberate.** Of 5,000 EU
 * accounts drawn at random from outside the mails, 33 read the same way, with
 * reset dates spread over the same months the mails cover and none of them in
 * any mail. Wargaming empties those on its own (bans or purges, presumably:
 * not measured). Nothing upstream is left to show for them, so they are erased
 * too and recorded under their own reason, where a change of mind can find
 * them.
 */

/** What the realm answered for one account, or null for no record at all. */
export type AccountReading = { battles: number; nickname: string } | null;

export enum ErasureSignal {
  /** The account answers with a battle count: it exists and is played. */
  None = "none",
  /** The realm holds no record for it any more. */
  Vanished = "vanished",
  /** A record whose statistics are all zero. */
  Reset = "reset",
}

/**
 * The first half of the verdict, from `account/info` alone.
 *
 * A reset is signalled whatever we had stored, including nothing: an account
 * we only ever held as a name from a roster is the case that reading cannot
 * tell from one that never played, and the name check decides it.
 */
export function erasureSignal(reading: AccountReading): ErasureSignal {
  if (reading === null) return ErasureSignal.Vanished;
  return reading.battles === 0 ? ErasureSignal.Reset : ErasureSignal.None;
}

export type ErasureCandidate = {
  accountId: number;
  /** Every name the account is known by: the one we stored, the one the realm
   * answers now. Empty strings are ignored. */
  names: readonly string[];
};

/** The names to ask `account/list` about for a set of candidates, once each. */
export function namesToResolve(candidates: readonly ErasureCandidate[]): string[] {
  const seen = new Map<string, string>();
  for (const candidate of candidates) {
    for (const raw of candidate.names) {
      const name = raw.trim();
      if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
    }
  }
  return [...seen.values()];
}

/**
 * The second half: which candidates no name leads back to.
 *
 * `resolvedIds` is every account id `account/list` answered for the names
 * `namesToResolve` produced. A candidate with no name at all is NEVER
 * confirmed: with nothing to ask, the only evidence would be the reading that
 * a locked account shares, and erasing on that is the one mistake this module
 * must not make.
 */
export function confirmedErasures(
  candidates: readonly ErasureCandidate[],
  resolvedIds: ReadonlySet<number>,
): number[] {
  return candidates
    .filter((c) => c.names.some((n) => n.trim() !== ""))
    .filter((c) => !resolvedIds.has(c.accountId))
    .map((c) => c.accountId);
}

/**
 * Accounts asked before the share of candidates is worth judging. Below it, a
 * handful of erased accounts in one clan's id block is enough to trip it.
 */
export const BREAKER_MIN_ASKED = 1_000;

/**
 * The share of asked accounts above which a pass is presumed to be reading a
 * broken answer rather than the realm.
 *
 * It was 5%, seven times the 0.66% of a random EU draw (33 of 5,000), and a
 * random draw is the wrong reference: the walk goes in id order, so it meets
 * accounts by creation wave, and Wargaming purges by wave. Measured on Asia
 * on 2027-01-02, the accounts created from January to April 2016 (ids around
 * 2,011,000,000 to 2,013,000,000, dormant since 2016) read as erased at 6 to
 * 9% and tripped it on every tick, with every sampled candidate a genuine
 * erasure (reset or vanished, its name leading nowhere) and the live control
 * accounts answering normally. A broken answer is what the control accounts
 * catch from the first request, so this only has to stop a slow drift, and a
 * real wave must pass.
 */
export const BREAKER_MAX_SHARE = 0.1;

/**
 * Whether a pass has found implausibly many erased accounts and must stop.
 *
 * The double reading a day apart already stops a single bad answer; this stops
 * a bad day, such as a search index that answers nothing for anybody while the
 * account endpoint hiccups, from queueing a realm's worth of candidates.
 */
export function breakerTripped(asked: number, signalled: number): boolean {
  return asked >= BREAKER_MIN_ASKED && signalled / asked > BREAKER_MAX_SHARE;
}

/** How long a candidate waits before the reading that confirms it. */
export const CONFIRMATION_DELAY_MS = 24 * 60 * 60 * 1000;

/**
 * Live accounts asked about beside every batch, whose answers say whether the
 * realm is answering at all.
 *
 * The breaker above judges a share, so it only fires once a thousand accounts
 * have been asked, and it cannot judge the confirming reading, where nearly
 * every account asked IS erased. A control that is known to be alive judges
 * both from the first request: when every one of them reads as erased, or a
 * name search does not return any of them, the answer is broken (an empty
 * `account/info`, or an `INVALID_SEARCH` the SDK turns into an empty list) and
 * nothing in that batch can be trusted.
 */
export const CONTROL_ACCOUNTS = 3;

/** Whether at least one control account read as an ordinary live account. */
export function controlsAnswered(
  readings: ReadonlyMap<number, AccountReading>,
  controlIds: readonly number[],
): boolean {
  return controlIds.some((id) => erasureSignal(readings.get(id) ?? null) === ErasureSignal.None);
}

/** Whether a name search found at least one control account. */
export function controlsResolved(found: ReadonlySet<number>, controlIds: readonly number[]): boolean {
  return controlIds.some((id) => found.has(id));
}
