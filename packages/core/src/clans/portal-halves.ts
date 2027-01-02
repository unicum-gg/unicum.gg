/**
 * Split a rotation batch into the clans whose portal half is due and those
 * whose is not, read each half on its own call, and report which clans were
 * really read.
 *
 * Pure and transport-free so it can be tested: the read is injected, which is
 * what lets the cases below be proved without a database or a Wargaming call.
 * `clan-backfill-cron` supplies `refreshClansByIdsBatch` and is the thin
 * adapter over this.
 *
 * TWO `clans/info` calls rather than one, and the trade is lopsided in our
 * favour. The documented endpoint batches a hundred clans to the request, so
 * the second call costs ONE request on a bucket measured at 0.0 of 2 rps on the
 * realm where it was checked, and it saves up to twenty on the PORTAL bucket
 * the rotation is bound by. Measured on Europe 2027-01-02, that portal bucket
 * is the whole problem: 120,714 requests a day of demand against about one a
 * second, and 1,521 of 13,987 clans at 30+ members answered for inside their own
 * day.
 *
 * Splitting inside `getClansFullInfoBatch` would be the other shape and is
 * worse: `skipPortal` decides per CALL which columns a refresh may overwrite
 * (`languages`, the recruiting policy and now the portal stamp itself), so a
 * per-clan flag would have to be threaded through the write as well, where one
 * missed branch writes an empty language list over a real one.
 */

/**
 * What a batch read came back with: the clans that answered, and the clans a
 * call was really made for.
 *
 * The two are not the same list and conflating them is the bug this shape
 * exists to prevent. The caller walks `read` and treats a clan missing from
 * `infos` as a GHOST, stamping it and sending it to the back of the rotation,
 * which is right for a clan Wargaming no longer serves and wrong for one whose
 * call merely got refused: that spends its one slot of the day on a refusal
 * that had nothing to do with it. Measured on China 2026-12-05, where the
 * shared key refuses the batch once the realm's own traffic saturates it: every
 * tick reported `done: 0 ok, 20 failed` and the stale pool fell 82 to 62 to 42
 * as the cron ate its own work twenty clans at a time. So a half that threw
 * leaves its clans out of `read` entirely and they stay due.
 */
export type ClanBatchRead<T> = {
  infos: Map<number, T>;
  read: number[];
};

/** Reads one half of a batch. `skipPortal` is the call's own, not a clan's. */
export type ClanHalfReader<T> = (
  ids: number[],
  skipPortal: boolean,
) => Promise<Map<number, T>>;

export async function readClanHalves<T>(
  clanIds: number[],
  portalDueIds: readonly number[],
  read: ClanHalfReader<T>,
  onError: (ids: number[], skipPortal: boolean, err: unknown) => void,
): Promise<ClanBatchRead<T>> {
  const portalDue = new Set(portalDueIds);
  // The clan's own order is kept inside each half, because the claim is already
  // ordered by how far past due each one is and the loop that follows reads in
  // that order.
  const halves: [number[], boolean][] = [
    [clanIds.filter((id) => portalDue.has(id)), false],
    [clanIds.filter((id) => !portalDue.has(id)), true],
  ];
  const infos = new Map<number, T>();
  const read_: number[] = [];
  await Promise.all(
    halves.map(async ([ids, skipPortal]) => {
      // An empty half makes no call at all, which is the ordinary state of a
      // realm in steady state: a thirtieth of the catalogue is due on the
      // portal on any given day, so most ticks are one call, not two.
      if (ids.length === 0) return;
      try {
        const half = await read(ids, skipPortal);
        for (const [id, info] of half) infos.set(id, info);
        read_.push(...ids);
      } catch (err) {
        onError(ids, skipPortal, err);
      }
    }),
  );
  return { infos, read: read_ };
}
