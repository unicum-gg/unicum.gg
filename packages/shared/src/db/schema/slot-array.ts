import { customType } from "drizzle-orm/pg-core";

/**
 * A `text[]` whose elements can be null, read back WITH the nulls.
 *
 * A loadout is kept by slot, and a slot left free is a null inside the array:
 * `{camouflageNet_tier2,stereoscope_tier2,NULL}`. Neither parser between the
 * database and us knows the unquoted `NULL` token: postgres.js's
 * `arrayParser` hands the array over already split with the free slot as the
 * text "NULL", and Drizzle's own `parsePgArray`, used when the driver passes
 * the literal through instead, does the same. So the free slot reached the
 * battle page as an item called NULL with a broken picture (EU battle
 * 2321797341342652760, 2027-01-02), while the column's declared type already
 * said `(string | null)[]`. This is what makes the value agree with it.
 *
 * In the literal the two are distinct (Postgres quotes an element whose text
 * is `NULL` and writes a real null bare), and `parseSlotArray` reads it that
 * way. Once the driver has split it the quotes are gone, so there the text
 * "NULL" is taken as a free slot. That is safe for what these columns hold,
 * which is the client's own item keys (`camouflageNet_tier2`, `smallMedkit`),
 * and no item is keyed `NULL`.
 *
 * Writing needed no change: Drizzle already quoted every string and wrote a
 * null bare, which `serializeSlotArray` keeps doing.
 */
export const slotArray = customType<{
  data: (string | null)[];
  driverData: string | (string | null)[];
}>({
  dataType: () => "text[]",
  toDriver: serializeSlotArray,
  fromDriver: parseSlotArray,
});

/**
 * A one-dimensional Postgres text array, nulls kept: the literal itself, or
 * the array the driver already split it into, whichever a connection hands
 * over.
 */
export function parseSlotArray(value: string | (string | null)[]): (string | null)[] {
  if (Array.isArray(value)) return value.map((slot) => (slot === "NULL" ? null : slot));
  const out: (string | null)[] = [];
  const body = value.slice(value.indexOf("{") + 1, value.lastIndexOf("}"));
  let i = 0;
  while (i < body.length) {
    if (body[i] === '"') {
      let text = "";
      i++;
      while (i < body.length && body[i] !== '"') {
        if (body[i] === "\\") i++;
        text += body[i];
        i++;
      }
      out.push(text);
      i++;
    } else {
      const end = body.indexOf(",", i);
      const token = body.slice(i, end === -1 ? body.length : end).trim();
      out.push(token.toUpperCase() === "NULL" ? null : token);
      i = end === -1 ? body.length : end;
    }
    if (body[i] === ",") i++;
  }
  return out;
}

/** The literal Postgres reads back as the same slots: items quoted, free slots bare. */
export function serializeSlotArray(slots: (string | null)[]): string {
  const items = slots.map((slot) =>
    slot === null ? "NULL" : `"${slot.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`,
  );
  return `{${items.join(",")}}`;
}
