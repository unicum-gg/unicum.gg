import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { eventCatalogues } from "./event-catalogues";

const po = (entries: Record<string, string>) =>
  Object.entries(entries)
    .map(([key, value]) => `msgid "${key}"\nmsgstr "${value}"\n`)
    .join("\n");

const artefacts: Record<string, string> = {
  comp7: po({ "comp7_berserk/name": "Fury", "comp7_aoe_heal/name": "Field Repairs" }),
  halloween: po({ "hw_pumpkin/name": "Pumpkin" }),
};

const read = async (pack: string, catalogue: string) =>
  catalogue === "artefacts" ? (artefacts[pack] ?? "") : "";

describe("eventCatalogues", () => {
  test("merges the names of every pack the listing returns", async () => {
    const out = await eventCatalogues({
      packs: async () => ["comp7", "halloween"],
      read,
    });
    assert.deepEqual(out.equipment, {
      comp7_berserk: "Fury",
      comp7_aoe_heal: "Field Repairs",
      hw_pumpkin: "Pumpkin",
    });
  });

  test("rejects when the packs cannot be listed, rather than reading a partial list", async () => {
    // What a rate-limited GitHub API answered in the translations workflow: the
    // generator then wrote the files without the Onslaught reserves.
    const refused = new Error("api.github.com: HTTP 403");
    await assert.rejects(
      eventCatalogues({ packs: async () => Promise.reject(refused), read }),
      refused,
    );
  });

  test("rejects when a pack's catalogue fails to read", async () => {
    await assert.rejects(
      eventCatalogues({
        packs: async () => ["comp7"],
        read: async () => Promise.reject(new Error("HTTP 502")),
      }),
      /HTTP 502/,
    );
  });
});
