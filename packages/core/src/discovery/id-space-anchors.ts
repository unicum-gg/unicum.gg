/**
 * The lowest and highest id of a set, read by walking it once.
 *
 * Pure and import-free on purpose, like `db/transient` beside the sweep it was
 * written for: `clan-id-space.ts` opens the connection pool on import, so no
 * unit test can load it, and what broke in it was arithmetic rather than IO.
 *
 * It exists because `Math.min(...ids)` does not scale, and the way it does not
 * scale is invisible until the set is big enough. Spreading an iterable puts
 * one ARGUMENT on the stack per element, so past some size the call dies with
 * `RangeError: Maximum call stack size exceeded`, and the size is the engine's
 * rather than anything a caller declares: measured on Node 26.13 on 2027-01-02,
 * 65,536 ids pass and 125,000 do not.
 *
 * Every realm but one sat under that ceiling (North America 36,765, China
 * 40,914, Asia 15,800) and Europe held 176,271, which is the whole story of
 * this file: `enumerate-clans` crashed on Europe before asking its first
 * question, and only on Europe. That is why the walk had "only ever run on
 * China", a line this project wrote as though it were a choice. It was a
 * RangeError, and it had hidden the one realm with something to find, where the
 * gap is about 110,000 living clans against 45 on North America and Asia put
 * together.
 */
export function idSpaceAnchors(
  ids: Iterable<number>,
): { lo: number; hi: number } | null {
  let lo: number | undefined;
  let hi: number | undefined;
  for (const id of ids) {
    if (lo === undefined || id < lo) lo = id;
    if (hi === undefined || id > hi) hi = id;
  }
  // Null rather than a pair of sentinels, so "this realm holds no clan at all"
  // stays a state the caller answers for: it is the one case where the walk has
  // no realm-shaped place to start and must say so rather than guess one.
  return lo === undefined || hi === undefined ? null : { lo, hi };
}
