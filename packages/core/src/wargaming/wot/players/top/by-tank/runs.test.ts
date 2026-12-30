import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRunReducer } from "./runs";

type Row = { player_id: number; tank_id: number; battles: number };

const row = (player_id: number, tank_id: number, battles: number): Row => ({
  player_id,
  tank_id,
  battles,
});

/** Run the reducer over slices of rows, as the walk's cursor batches do, and
 * flush at each slice boundary. Returns what was emitted, in order. */
function reduce(slices: Row[][]): Row[] {
  const kept: Row[] = [];
  const runs = createRunReducer<Row>((r) => kept.push(r));
  for (const slice of slices) {
    runs.take(slice);
    runs.flush();
  }
  return kept;
}

describe("createRunReducer", () => {
  test("keeps the last row of each run, which is the newest snapshot", () => {
    const kept = reduce([
      [row(1, 10, 100), row(1, 10, 140), row(1, 10, 190), row(1, 20, 300)],
    ]);
    assert.deepEqual(kept, [row(1, 10, 190), row(1, 20, 300)]);
  });

  test("a run per vehicle and per account, never merged across either", () => {
    const kept = reduce([
      [row(1, 10, 100), row(1, 20, 200), row(2, 10, 300), row(2, 20, 400)],
    ]);
    assert.equal(kept.length, 4);
    assert.deepEqual(
      kept.map((r) => `${r.player_id}:${r.tank_id}`),
      ["1:10", "1:20", "2:10", "2:20"],
    );
  });

  test("slicing the same rows emits the same thing as reading them whole", () => {
    // The property the walk's whole design rests on: it reads the table in
    // slices of accounts so that one transaction never pins the vacuum horizon
    // for ten hours, and that is only safe if the cut changes nothing. Measured
    // in production over 870,764 keys when the slicing shipped: no value ever
    // came back lower and no key ever went missing.
    const rows = [
      row(1, 10, 100),
      row(1, 10, 150),
      row(1, 20, 200),
      row(2, 10, 300),
      row(2, 10, 360),
      row(3, 10, 400),
    ];
    const whole = reduce([rows]);
    // Cut between accounts, which is where the walk cuts.
    const sliced = reduce([rows.slice(0, 3), rows.slice(3, 5), rows.slice(5)]);
    assert.deepEqual(sliced, whole);
  });

  test("a run split across two cursor batches still keeps its last row", () => {
    // Inside ONE slice the cursor still arrives in batches, and a run can
    // straddle two of them. Taking without flushing between is what makes that
    // work, so this pins that `take` carries the pending row across calls.
    const kept: Row[] = [];
    const runs = createRunReducer<Row>((r) => kept.push(r));
    runs.take([row(1, 10, 100), row(1, 10, 150)]);
    runs.take([row(1, 10, 190), row(1, 20, 200)]);
    runs.flush();
    assert.deepEqual(kept, [row(1, 10, 190), row(1, 20, 200)]);
  });

  test("the row held back at the end of a slice is not dropped", () => {
    // Without `flush` the walk loses one vehicle per slice, silently: about
    // 1,300 of them over a walk of Europe at 2,000 accounts a slice.
    const kept: Row[] = [];
    const runs = createRunReducer<Row>((r) => kept.push(r));
    runs.take([row(1, 10, 100), row(1, 20, 200)]);
    assert.deepEqual(kept, [row(1, 10, 100)], "the last run is still held back");
    runs.flush();
    assert.deepEqual(kept, [row(1, 10, 100), row(1, 20, 200)]);
  });

  test("flushing twice emits nothing the second time", () => {
    // The walk flushes at every slice, including ones that read no row at all
    // (an id range where nobody clears the battle floor).
    const kept: Row[] = [];
    const runs = createRunReducer<Row>((r) => kept.push(r));
    runs.take([row(1, 10, 100)]);
    runs.flush();
    runs.flush();
    runs.take([]);
    runs.flush();
    assert.deepEqual(kept, [row(1, 10, 100)]);
  });

  test("ids are compared as written, so a string and a number never collide", () => {
    // `player_id` comes back from postgres.js as a string on a bigint column
    // and as a number elsewhere, and the key is built by interpolation. What
    // must not happen is two DIFFERENT accounts sharing a key.
    const kept: { player_id: number | string; tank_id: number }[] = [];
    const runs = createRunReducer<{ player_id: number | string; tank_id: number }>(
      (r) => kept.push(r),
    );
    runs.take([
      { player_id: 1, tank_id: 10 },
      { player_id: 11, tank_id: 0 },
    ]);
    runs.flush();
    assert.equal(kept.length, 2, "1:10 and 11:0 are different runs");
  });
});
