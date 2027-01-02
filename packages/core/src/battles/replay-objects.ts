/**
 * The names of the objects one replay occupies in the bucket. Pure, so the
 * account erasure and the replay route agree on them without loading the
 * store (which reads the environment at import).
 */

/**
 * Where the viewer's answer for one replay is kept once it has been decoded.
 *
 * Decoding is a megabyte of Blowfish, an inflate and a walk over ~3 MB of
 * packets, all on the web's event loop, and the endpoint used to pay it on
 * every view of a battle that can never change. Measured in production: 0.3 to
 * 2 s on a quiet process and 15 s on a busy one, during which nothing else that
 * process serves gets a turn. So it is paid once and the answer is kept beside
 * the file, gzipped (~70 KB against the replay's 1 MB, under a tenth of the
 * quota the file already takes).
 *
 * The answer's FORMAT is in the key, so a change of shape is a cache miss by
 * construction rather than something to purge: the old objects are simply
 * never asked for again.
 */
export function replayViewKey(key: string, format: number): string {
  return `${key}.view${format}.json.gz`;
}

/**
 * The current format of that answer, and the replay route's ETag version. Bump
 * it where the route documents why (`/api/[region]/battles/[id]/replay`); it is
 * kept here so the erasure knows every format an answer may have been stored
 * under.
 */
export const REPLAY_VIEW_FORMAT = 23;

/**
 * The format the decoded answer was first kept under: the store arrived with
 * format 20 (a4d651557, 2026-12-01), so no object exists under an earlier one
 * and asking the bucket to delete it would be a request for nothing.
 */
export const FIRST_STORED_VIEW_FORMAT = 20;

/**
 * Every object a replay may have left in the bucket: the file, and the
 * decoded answer under each format it can have been kept in. A kept answer
 * holds the names and positions of everyone in the battle, so deleting the
 * file alone would leave its recorder in the bucket.
 */
export function replayObjectKeys(key: string): string[] {
  return [
    key,
    ...Array.from({ length: REPLAY_VIEW_FORMAT - FIRST_STORED_VIEW_FORMAT + 1 }, (_, i) =>
      replayViewKey(key, FIRST_STORED_VIEW_FORMAT + i),
    ),
  ];
}
