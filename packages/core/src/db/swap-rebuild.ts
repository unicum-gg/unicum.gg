import { getTableName, sql, type SQL } from "drizzle-orm";
import { type PgTable } from "drizzle-orm/pg-core";
import { db } from ".";

type Tx = Parameters<Parameters<(typeof db)["transaction"]>[0]>[0];

/** Where a pass builds the next version of a table before it goes live. */
const REBUILD_SUFFIX = "_rebuild";

/**
 * What an index is called while it belongs to the replacement rather than to
 * the live table, completed by the OID of the index it is a copy of.
 *
 * Named off an OID rather than by suffixing the real name, which is what this
 * did first: Postgres truncates an identifier at 63 characters, so a long name
 * plus a suffix comes back CUT, and the rename afterwards then restores
 * something that is not the name the schema declares. It only bit on a probe
 * table whose prefix was longer than any region's, which is exactly how this
 * would have reached production and waited for a longer index name. An OID is
 * unique in the database and never more than ten digits.
 */
const SWAP_PREFIX = "swap_";

/**
 * How long the swap may wait for a reader to let go of the table.
 *
 * The statements under the lock are metadata and take milliseconds, so this
 * bounds the QUEUE rather than the work: a reader that was already running
 * holds the table for as long as its own query takes (the dearest read of
 * `*_player_period_ratings` measures 1.8s), and everything arriving behind the
 * swap waits for both. Five seconds is several times the slowest reader, and
 * failing is the right outcome past it: the transaction rolls back, the
 * previous rows go on being served, and the next pass rebuilds from scratch.
 */
const SWAP_LOCK_TIMEOUT = "5s";

/**
 * Rewriting a table whole costs more in its INDEXES than in its rows, and the
 * usual shape of it (`DELETE` everything, `INSERT` everything, inside one
 * transaction) pays that cost twice over: the deleted rows cannot be vacuumed
 * while the transaction that deleted them is still open, so the insert can
 * reuse none of the space, and every row descends each index tree one at a
 * time with its leaves in a random order. Repeated hourly, the indexes never
 * stop growing, because a B-tree marks a half-empty page reusable and never
 * merges it.
 *
 * Measured on `eu_player_period_ratings` (654,969 rows, 7 indexes), 2026-12-27:
 *
 *                                      duration    indexes produced
 *   DELETE + INSERT, indexes as found    931,749ms          2,790 MB
 *   DELETE + INSERT, indexes emptied      57,408ms            159 MB
 *   build on the side, indexes in bulk    14,530ms            120 MB
 *
 * The 2,790 MB is the same trap migration `0147` describes one size up: it is
 * the whole of `shared_buffers` (2,816 MB), so maintaining it evicts itself and
 * the insert reads 19.7 GB off disk per pass to keep 2.8 GB of index current.
 * Rebuilt, the same seven indexes are 120 MB and hold in memory.
 *
 * So the pass builds the next version beside the live table, indexes it in
 * bulk, and swaps the two by rename. The lock is held for the rename alone
 * (measured at 52ms, against 13.5s if the indexes were built after it), and
 * every index is new by construction, so there is nothing left to bloat.
 *
 * `createRebuildTable` makes the empty replacement and answers where to write,
 * the caller fills it, and `swapRebuiltTable` puts it live. Both run inside
 * the caller's transaction, so a failure anywhere leaves the live table
 * exactly as it was: DDL is transactional here, and nothing is dropped until
 * the replacement is complete.
 */
export async function createRebuildTable(tx: Tx, table: PgTable): Promise<SQL> {
  const live = getTableName(table);
  const rebuilt = `${live}${REBUILD_SUFFIX}`;
  // `INCLUDING CONSTRAINTS` carries the NOT NULLs and the CHECKs, and
  // deliberately not the indexes: building them before the rows is the cost
  // this whole module exists to avoid. The primary key is restored by
  // `swapRebuiltTable`, from the unique index it rebuilds like any other.
  // The DROP guards against a replacement left behind by a process that died
  // between the two calls, which a rollback would otherwise have removed.
  await tx.execute(sql`DROP TABLE IF EXISTS ${sql.identifier(rebuilt)}`);
  await tx.execute(
    sql`CREATE TABLE ${sql.identifier(rebuilt)} (LIKE ${sql.identifier(live)} INCLUDING DEFAULTS INCLUDING CONSTRAINTS)`,
  );
  return sql`${sql.identifier(rebuilt)}`;
}

/**
 * Index the filled replacement and put it live.
 *
 * The index definitions are read from the live table rather than restated here,
 * so an index added to the schema is rebuilt with it and nothing has to be kept
 * in step. Each one is reconstructed from its own `pg_get_indexdef` by keeping
 * everything from `USING` on, which carries the method, the column order, a
 * partial index's `WHERE` and any storage parameter, so only the name and the
 * table it names change.
 */
export async function swapRebuiltTable(tx: Tx, table: PgTable): Promise<void> {
  const live = getTableName(table);
  const rebuilt = `${live}${REBUILD_SUFFIX}`;
  await tx.execute(sql`
    DO $swap$
    DECLARE
      live text := ${sql.raw(`'${live}'`)};
      rebuilt text := ${sql.raw(`'${rebuilt}'`)};
      finals text[] := '{}';
      temps text[] := '{}';
      pk text;
      r record;
      tmp text;
      n int;
    BEGIN
      -- Read before anything is dropped: after the swap the replacement holds
      -- the key's unique index and not the constraint, so the name would be
      -- gone with the table that carried it.
      SELECT conname INTO pk FROM pg_constraint
      WHERE conrelid = live::regclass AND contype = 'p';

      FOR r IN
        SELECT ix.indexrelid AS oid, c.relname AS name, ix.indisunique AS uniq,
               substring(pg_get_indexdef(ix.indexrelid) from ' USING (.*)$') AS shape
        FROM pg_index ix
        JOIN pg_class c ON c.oid = ix.indexrelid
        WHERE ix.indrelid = live::regclass
      LOOP
        tmp := ${sql.raw(`'${SWAP_PREFIX}'`)} || r.oid::text;
        EXECUTE format('CREATE %s INDEX %I ON %I USING %s',
          CASE WHEN r.uniq THEN 'UNIQUE' ELSE '' END, tmp, rebuilt, r.shape);
        temps := temps || tmp;
        finals := finals || r.name;
      END LOOP;

      -- From here on it is metadata alone, and it is the only part a reader
      -- can be waiting on.
      PERFORM set_config('lock_timeout', ${sql.raw(`'${SWAP_LOCK_TIMEOUT}'`)}, true);
      EXECUTE format('DROP TABLE %I', live);
      EXECUTE format('ALTER TABLE %I RENAME TO %I', rebuilt, live);
      FOR n IN 1 .. coalesce(array_length(temps, 1), 0) LOOP
        EXECUTE format('ALTER INDEX %I RENAME TO %I', temps[n], finals[n]);
      END LOOP;
      IF pk IS NOT NULL THEN
        EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I PRIMARY KEY USING INDEX %I',
          live, pk, pk);
      END IF;
    END
    $swap$
  `);
}
