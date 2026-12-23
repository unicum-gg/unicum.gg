// Co-located response schema. The `.api.ts` suffix is required so
// next-openapi-gen scans it (it scans route.ts + `.ts` files whose name
// contains "api"); a plain `schema.ts` resolves by name but builds empty.
import { z } from "zod";
import { BattleOutcome } from "@unicum.gg/core/battles/read";
import { BattleResultFilter } from "@unicum.gg/shared";

/** One vehicle's whole battle, as the client's own results reported it. */
const battleVehicle = z
  .object({
    id: z.number().meta({
      description: "Battle-scoped vehicle id, the key the results are mapped by.",
    }),
    account: z.number().optional().meta({
      description: "Wargaming account id, absent for a bot.",
    }),
    team: z.number(),
    tank: z.number().nullable().meta({
      description:
        "`typeCompDescr` of the vehicle the account brought, null when the client did not report it. The vehicle is still a real participant, with its account, team and counters; only the tank is unnamed, and `tank` on the battle row is then null too.",
    }),
    damage: z.number(),
    radio: z.number().meta({ description: "Damage assisted by spotting." }),
    track: z.number().meta({ description: "Damage assisted by tracking." }),
    stun: z.number().meta({ description: "Damage assisted by stunning." }),
    blocked: z.number().meta({ description: "Damage blocked by armour." }),
    received: z.number(),
    shots: z.number(),
    hits: z.number(),
    piercings: z.number(),
    spotted: z.number(),
    kills: z.number(),
    lifeTime: z.number().meta({
      description: "Seconds alive; the battle's duration when they survived it.",
    }),
    deathReason: z.number().meta({
      description:
        "`-1` when they survived, otherwise the game's own reason code, of which 0 is one.",
    }),
    capturePoints: z.number(),
    xp: z.number(),
    credits: z.number(),
    health: z.number().meta({
      description: "Hit points left, negative on the shot that overkills.",
    }),
    maxHealth: z.number(),
  })
  .meta({
    id: "BattleVehicle",
    description: "One vehicle's whole battle.",
  });

/** The vehicle a battle row names, enough to draw and to link. */
const battleTank = z
  .object({
    id: z.number().meta({
      description: "`typeCompDescr`, which is the catalogue's own tank id.",
    }),
    name: z.string(),
    shortName: z.string(),
    tier: z.number(),
    type: z.string().meta({ description: "`mediumTank`, `heavyTank`, …" }),
    nation: z.string(),
    tag: z.string().meta({
      description: "The client's own tag, which the icon is addressed by.",
    }),
    slug: z.string().nullable().meta({
      description: "Our slug for the vehicle page, null when it has none.",
    }),
    isEvent: z.boolean().meta({
      description:
        "Exists only inside an event mode, so no player has a published record on it.",
    }),
  })
  .meta({ id: "BattleTank", description: "A vehicle as a battle row names it." });

/** One tank of a vehicle that fought in several, named, with its own share. */
export const battleLineupTank = z
  .object({
    tank: battleTank.nullable().meta({
      description:
        "The tank, named. Null for one the catalogue does not carry, or one the client did not report.",
    }),
    tankId: z.number().nullable().meta({
      description: "`typeCompDescr`, kept when the catalogue cannot name it.",
    }),
    damage: z.number(),
    radio: z.number(),
    track: z.number(),
    stun: z.number(),
    blocked: z.number(),
    spotted: z.number(),
    kills: z.number(),
    xp: z.number(),
    lifeTime: z.number().meta({ description: "Seconds this tank was on the field." }),
    deathReason: z.number().meta({
      description: "`-1` when it survived, otherwise the game's own reason code.",
    }),
  })
  .meta({
    id: "BattleLineupTank",
    description:
      "One tank of a vehicle that fought in several. Frontline lets a player respawn in another tank, and the results carry one record per tank.",
  });

/** What a battle earned the account that reported it. */
export const battleEconomy = z
  .object({
    creditsBase: z.number().optional(),
    creditsBooster: z.number().optional(),
    creditsEvent: z.number().optional(),
    creditsOrder: z.number().optional(),
    creditsPenalty: z.number().optional(),
    creditsCompensation: z.number().optional(),
    creditsSubtotal: z.number().optional(),
    repairCost: z.number().optional(),
    ammoCost: z.number().optional(),
    suppliesCost: z.number().optional(),
    credits: z.number().optional(),
    xpBase: z.number().optional(),
    xpBooster: z.number().optional(),
    xpEvent: z.number().optional(),
    xpPremiumVehicle: z.number().optional(),
    xpPenalty: z.number().optional(),
    xp: z.number().optional(),
    freeXp: z.number().optional(),
    freeXpBase: z.number().optional(),
    freeXpBooster: z.number().optional(),
    freeXpEvent: z.number().optional(),
    freeXpOrder: z.number().optional(),
    freeXpWotPlus: z.number().optional(),
    freeXpSubtotal: z.number().optional(),
    creditsWotPlus: z.number().optional(),
    xpWotPlus: z.number().optional(),
    piggyBank: z.number().optional(),
    xpDailyFactor: z.number().optional().meta({
      description: "The daily first-victory multiplier, times ten: 20 is the x2.",
    }),
    crewXp: z.number().optional(),
    bonds: z.number().optional(),
    bondsBase: z.number().optional(),
    premium: z.boolean().optional(),
  })
  .meta({
    id: "BattleEconomy",
    description:
      "Credits, experience and bonds as the game's own Detailed Report breaks them down. Every field is absent when it is zero.",
  });

/** One battle, read as a single player's line through it. */
const marker = z.object({ left: z.number(), top: z.number() });

/** Exported so a battle's own page describes its minimap with the same shape
 *  the list does: two spellings of one overlay would be two things to keep
 *  true. */
export const mapOverlay = z.object({
  bounds: z.object({
    bottomLeft: z.object({ x: z.number(), z: z.number() }),
    upperRight: z.object({ x: z.number(), z: z.number() }),
  }),
  widthMeters: z.number(),
  heightMeters: z.number(),
  bases: z.object({ team1: z.array(marker), team2: z.array(marker) }),
  spawns: z.object({ team1: z.array(marker), team2: z.array(marker) }),
  controlPoint: marker.nullable(),
  pois: z.array(z.object({ marker, type: z.number() })),
});

/** One loadout slot on a battle row, drawn by the same box the garage uses. */
const loadoutSlot = z.object({
  name: z.string().nullable().meta({
    description:
      "The item's name in the reader's language, or null for a free slot. Here so a preview box can carry a tooltip: ten unlabelled pictures say very little. It is why this endpoint is privately cached rather than shared.",
  }),
  filled: z.boolean().meta({
    description:
      "Whether the slot is occupied. Said outright because a row carries no names to infer it from, and because a slot filled with something no catalogue here can picture must not read as an empty one.",
  }),
  image: z.string().nullable().meta({
    description: "The item's picture, or null where Wargaming publishes none.",
  }),
  overlay: z.string().nullable().meta({
    description:
      "The grade badge drawn in the corner, which is what tells a Bounty device from an ordinary one: the picture underneath is the same.",
  }),
  categories: z.array(z.string()).optional().meta({
    description: "The Equipment 2.0 categories the game dots the box with.",
  }),
});

/** A round on a battle row: its kind named and pictured, and how many. */
const playerBattleShell = z.object({
  name: z.string().meta({
    description: "AP, APCR, HEAT or HE, in the reader's language.",
  }),
  image: z.string().nullable(),
  count: z.number().int().meta({
    description: "Rounds of this kind loaded. A kind carried at zero is listed with 0.",
  }),
  premium: z.boolean().meta({ description: "Bought with gold." }),
});

/** Both layouts of the equipment-and-directives group of a battle row. */
const playerBattleDeviceSetups = z.object({
  active: z.number().int().meta({
    description: "Index into `layouts` of the setup the battle was played with.",
  }),
  layouts: z.array(
    z.object({
      devices: z.array(loadoutSlot),
      boosters: z.array(loadoutSlot),
    }),
  ),
});

/** Both layouts of the rounds-and-consumables group of a battle row. */
const playerBattleAmmoSetups = z.object({
  active: z.number().int().meta({
    description: "Index into `layouts` of the setup the battle was played with.",
  }),
  layouts: z.array(
    z.object({
      consumables: z.array(loadoutSlot),
      shells: z.array(playerBattleShell),
    }),
  ),
});

export const playerBattle = z
  .object({
    id: z.string().meta({
      description:
        "The game's own battle id. A string, not a number: it runs to 19 digits, past what JSON carries.",
    }),
    startedAt: z.string().meta({
      description:
        "When the battle started, from the game's own clock rather than our receipt.",
      format: "date-time",
    }),
    map: z.string().meta({
      description: "The arena's name, `45_north_america`, not its display title.",
    }),
    mapBounds: z
      .object({
        bottomLeft: z.object({ x: z.number(), z: z.number() }),
        upperRight: z.object({ x: z.number(), z: z.number() }),
      })
      .nullable()
      .meta({
        description:
          "The arena's extent in metres, which is what places a replay's coordinates on the minimap.",
      }),
    mapImage: z.string().nullable().meta({
      description:
        "The minimap this battle was actually played on, resolved against the maps catalogue for this battle's own mode. Onslaught redraws most maps into a smaller play area and ships that as its own `_comp7` image, so a `comp7` battle is given that picture rather than the full-size one shipped under the arena's name, whether the arena is an Onslaught-only one or a map that also runs random battles.",
    }),
    mapOverlay: mapOverlay.nullable().meta({
      description:
        "What this battle's own mode puts on the minimap: base flags, spawn points, the control point and Onslaught's capturable points, already projected into `mapBounds` as percentages of the image. Null when the arena declares nothing for this mode.",
    }),
    gameplay: z.string().nullable().meta({
      description: "`ctf`, `domination`, `assault`… null when none was named.",
    }),
    battleType: z.number().meta({
      description: "The game's own `bonusType`: 1 random, 43 onslaught, 20/21 skirmishes.",
    }),
    duration: z.number().nullable().meta({ description: "Seconds." }),
    team: z.number().meta({ description: "The player's own team." }),
    outcome: z.enum(BattleOutcome).meta({
      description: "Win, loss or draw for this player; unknown when no winner was named.",
    }),
    tank: battleTank.nullable().meta({
      description:
        "The vehicle they brought, named. Null for one the catalogue does not carry, which is what an unreleased or withdrawn vehicle looks like.",
    }),
    lineup: z
      .array(battleLineupTank)
      .optional()
      .meta({
        description:
          "Every tank they fought in, when it was more than one, in the order the results listed them. Only the respawn modes (Frontline) produce one. When present, `tank` is only the first of them and `own` and `rating` cover all of them. Absent on a Frontline battle recorded before the mod reported the other tanks.",
      }),
    own: battleVehicle.meta({
      description:
        "This player's own line through the battle, summed over every tank in `lineup` when there is one.",
    }),
    rating: z
      .record(z.string(), z.number().nullable())
      .meta({
        description:
          "What this one battle scored, keyed by metric (`wn7`, `wn8`, `wnx`). The same accumulators the lifetime figures use, fed a single battle: the ratings are defined per battle and only ever averaged. Null for a metric whose expected values do not carry this vehicle.",
      }),
    devices: z
      .array(loadoutSlot)
      .optional()
      .meta({
        description:
          "The optional devices this account had fitted, by slot, as pictures only. A free slot is a null in place; a slot that was filled with something no catalogue here can picture is an object with a null image, which is a different thing. Absent for almost every battle: a loadout exists only where a recording of it carried one. The first life's, in a mode with respawns. Names are not here on purpose, since naming them would make this list vary by language and cost it its shared cache; the battle's own panel names everything.",
      }),
    boosters: z
      .array(loadoutSlot)
      .optional()
      .meta({
        description:
          "Directives fitted, by slot, as pictures. Absent when none were, which is the usual case.",
      }),
    consumables: z
      .array(loadoutSlot)
      .optional()
      .meta({ description: "Consumables carried, by slot, as pictures." }),
    shells: z
      .array(playerBattleShell)
      .optional()
      .meta({
        description:
          "The rounds loaded, as pictures, in the client's own order, each with its count.",
      }),
    fieldMods: z
      .array(loadoutSlot)
      .optional()
      .meta({
        description:
          "The field modifications this vehicle carried, as pictures, in the tree's own order so two players on one tank can be compared position by position. Present far more often than the fitted loadout: a recording carries these for everyone who has any, about twelve of the thirty.",
      }),
    deviceSetups: playerBattleDeviceSetups.optional().meta({
      description:
        "Both equipment-and-directives setups, in the client's order, and which one the battle was played with. Present only when the player had unlocked a second one; `devices` and `boosters` above are always the one played.",
    }),
    ammoSetups: playerBattleAmmoSetups.optional().meta({
      description:
        "Both rounds-and-consumables setups, in the client's order, and which one the battle was played with. Independent of the equipment group, as in the game. Present only when the player had a second one; `consumables` and `shells` above are always the one played.",
    }),
    players: z.number().meta({
      description: "Accounts the battle named, bots excluded.",
    }),
    reporters: z.number().meta({
      description:
        "How many clients reported this battle. Two means two of our players were in it.",
    }),
    personal: battleEconomy.nullable().meta({
      description:
        "What the battle earned this player, present only when it was this account's own client that reported it. The results carry an economy for the reporting client alone, so a battle somebody else uploaded has none for them at any price.",
    }),
  })
  .meta({
    id: "PlayerBattle",
    description: "One battle, as a single player's line through it.",
  });

/** Every value each battles filter can take for this account, counted. */
export const playerBattleFacets = z
  .object({
    modes: z
      .array(z.object({ value: z.number(), count: z.number() }))
      .meta({ description: "Modes by the game's own `bonusType`, most played first." }),
    tanks: z
      .array(
        z.object({
          value: z.object({
            id: z.number(),
            name: z.string(),
            shortName: z.string(),
            tier: z.number(),
          }),
          count: z.number(),
        }),
      )
      .meta({ description: "Vehicles this account brought, most played first." }),
    maps: z
      .array(z.object({ value: z.string(), count: z.number() }))
      .meta({ description: "Arenas by the game's own id, most played first." }),
    results: z
      .array(z.object({ value: z.enum(BattleResultFilter), count: z.number() }))
      .meta({ description: "Wins, losses and draws, in that order." }),
  })
  .meta({
    id: "PlayerBattleFacets",
    description:
      "What the battles list can be filtered to, counted over every battle we hold for the account rather than over the filtered page.",
  });

/** Response of `GET /{region}/players/{nickname}/battles`. */
export const PlayerBattlesResponse = z
  .object({
    accountId: z.number(),
    nickname: z.string().meta({
      description: "The nickname this account carries now, which may differ from the one asked for.",
    }),
    battles: z.array(playerBattle).meta({
      description: "Newest first.",
    }),
    total: z.number().meta({
      description:
        "How many battles match the filters across every page, which is what was shared rather than everything they played.",
    }),
    facets: playerBattleFacets.optional().meta({
      description: "Present when `facets=true` was asked for.",
    }),
    hidden: z.boolean().optional().meta({
      description:
        "The player keeps their battle list to themselves. Anyone else then gets an empty list and a zero total; the player, signed in, gets their own battles as usual.",
    }),
  })
  .meta({
    id: "PlayerBattlesResponse",
    description:
      "A player's most recent battles, as the clients that played them reported.",
  });
