import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Region } from "@unicum.gg/wargaming";
import {
  REGION_CAPABILITIES,
  RegionCapability,
  regionHas,
  regionServesAnything,
  regionsWith,
} from "./capabilities";

const ALL = Object.values(RegionCapability);

describe("REGION_CAPABILITIES", () => {
  test("gives Europe, North America and Asia every capability", () => {
    for (const region of [Region.EU, Region.NA, Region.ASIA]) {
      assert.deepEqual([...REGION_CAPABILITIES[region]].sort(), [...ALL].sort());
    }
  });

  test("gives China what was measured to answer there", () => {
    assert.deepEqual([...REGION_CAPABILITIES[Region.CN]].sort(), [
      RegionCapability.Clans,
      RegionCapability.Encyclopedia,
      RegionCapability.Battles,
      RegionCapability.Login,
      RegionCapability.PlayerSweep,
      RegionCapability.Players,
      RegionCapability.PremiumShop,
      RegionCapability.Stronghold,
      RegionCapability.Tournaments,
    ].sort());
  });

  test("withholds from China the server counter, Onslaught, Maneuvers and the portal sweep", () => {
    for (const capability of [
      RegionCapability.Servers,
      RegionCapability.Onslaught,
      RegionCapability.Maneuvers,
      RegionCapability.PlayerPortalSweep,
    ]) {
      assert.equal(regionHas(Region.CN, capability), false, capability);
    }
  });

  test("gives China the battles section, which its own readers are the only feed for", () => {
    // Withheld until 2026-12-31 on the reading that the realm holds no battle,
    // which had closed on itself: `/api/replays/upload` carries no region, so a
    // signed-in Chinese player could upload a replay and then find the
    // catalogue, the battle page and the whole `/{region}/battles` API
    // answering 404 to the thing they had just published. Nothing is asked of
    // Wargaming for this section, so it costs that realm's request budget
    // nothing.
    assert.equal(regionHas(Region.CN, RegionCapability.Battles), true);
  });

  test("gives Russia nothing", () => {
    assert.deepEqual(REGION_CAPABILITIES[Region.RU], []);
    assert.equal(regionServesAnything(Region.RU), false);
  });
});

describe("regionHas", () => {
  test("counts nothing for a realm that is not served, whatever it declares", () => {
    for (const capability of ALL) {
      assert.equal(regionHas(Region.RU, capability), false);
    }
  });

  test("answers for a served realm from its declared list", () => {
    assert.equal(regionHas(Region.EU, RegionCapability.Servers), true);
    assert.equal(regionHas(Region.CN, RegionCapability.Players), true);
  });
});

describe("regionsWith", () => {
  test("lists the regions holding a capability in served order", () => {
    assert.deepEqual(regionsWith(RegionCapability.Players), [
      Region.EU,
      Region.NA,
      Region.ASIA,
      Region.CN,
    ]);
  });

  test("leaves China out of the jobs it is not fed for", () => {
    const withoutChina = [Region.EU, Region.NA, Region.ASIA];
    assert.deepEqual(regionsWith(RegionCapability.Servers), withoutChina);
    assert.deepEqual(regionsWith(RegionCapability.PlayerPortalSweep), withoutChina);
    assert.deepEqual(regionsWith(RegionCapability.Maneuvers), withoutChina);
  });

  test("erases only on Wargaming's three realms, which its deletion requests cover", () => {
    assert.deepEqual(regionsWith(RegionCapability.AccountErasure), [
      Region.EU,
      Region.NA,
      Region.ASIA,
    ]);
  });

  test("keeps China in the documented-API sweep it carries again", () => {
    assert.ok(regionsWith(RegionCapability.PlayerSweep).includes(Region.CN));
  });

  test("never lists an unserved realm", () => {
    for (const capability of ALL) {
      assert.equal(
        (regionsWith(capability) as Region[]).includes(Region.RU),
        false,
      );
    }
  });
});

describe("regionServesAnything", () => {
  test("is true for every served realm", () => {
    for (const region of [Region.EU, Region.NA, Region.ASIA, Region.CN]) {
      assert.equal(regionServesAnything(region), true);
    }
  });
});
