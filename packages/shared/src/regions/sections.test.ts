import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Region } from "@unicum.gg/wargaming";
import { RegionCapability, regionHas } from "./capabilities";
import { capabilityForPath } from "./sections";

describe("capabilityForPath", () => {
  test("the longest prefix wins over the section around it", () => {
    assert.equal(capabilityForPath("/clans/stronghold"), RegionCapability.Stronghold);
    assert.equal(capabilityForPath("/clans/stronghold/10"), RegionCapability.Stronghold);
    assert.equal(capabilityForPath("/players/onslaught"), RegionCapability.Onslaught);
    assert.equal(capabilityForPath("/players/Straik"), RegionCapability.Players);
    assert.equal(capabilityForPath("/clans/FAME"), RegionCapability.Clans);
  });

  test("both Onslaught boards belong to the mode", () => {
    // `/clans/onslaught` once fell through to `/clans` and answered 200 on a
    // realm serving no Onslaught.
    assert.equal(capabilityForPath("/clans/onslaught"), RegionCapability.Onslaught);
  });

  test("the servers page needs players, the population endpoints the counter", () => {
    assert.equal(capabilityForPath("/servers"), RegionCapability.Players);
    assert.equal(capabilityForPath("/server/stats"), RegionCapability.Servers);
    assert.equal(capabilityForPath("/server/online/sse"), RegionCapability.Servers);
  });

  test("a prefix matches whole segments only", () => {
    assert.equal(capabilityForPath("/clansx"), null);
    assert.equal(capabilityForPath("/tanksfoo/is-7"), null);
  });

  test("a region's own landing page needs nothing", () => {
    assert.equal(capabilityForPath("/"), null);
  });
});

describe("what China serves", () => {
  // Mirrors the proxy's `servesSection`: the region from the first segment,
  // the capability from the rest.
  const serves = (region: Region, path: string) => {
    const capability = capabilityForPath(path);
    return capability === null || regionHas(region, capability);
  };

  test("serves its players, clans, stronghold, tournaments and catalogue", () => {
    for (const path of ["/", "/players/Straik", "/clans", "/clans/stronghold", "/tournaments", "/tanks", "/servers"])
      assert.equal(serves(Region.CN, path), true, path);
  });

  test("serves the battles its own readers upload, link and all", () => {
    // The upload endpoint carries no region, so this realm could always be
    // given a battle and could never open one: every path below answered 404
    // to the player who had just published it.
    for (const path of ["/battles", "/battles/123"])
      assert.equal(serves(Region.CN, path), true, path);
  });

  test("does not serve Onslaught, Maneuvers, nor the counter", () => {
    for (const path of ["/players/onslaught", "/clans/onslaught", "/clans/maneuvers", "/server/stats"])
      assert.equal(serves(Region.CN, path), false, path);
  });

  test("the three Wargaming realms serve everything", () => {
    for (const region of [Region.EU, Region.NA, Region.ASIA])
      for (const capability of Object.values(RegionCapability))
        assert.equal(regionHas(region, capability), true, `${region} ${capability}`);
  });
});
