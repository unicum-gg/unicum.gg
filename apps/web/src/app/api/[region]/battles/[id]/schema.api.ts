// Co-located response schema. The `.api.ts` suffix is required so
// next-openapi-gen scans it.
import { z } from "zod";
import {
  battleEconomy,
  battleLineupTank,
  mapOverlay,
} from "@/app/api/[region]/players/[nickname]/battles/schema.api";

/** One slot, named and pictured, or empty. */
export const BattleLoadoutSlot = z.object({
  name: z.string().nullable().meta({
    description:
      "The item's name in the reader's language, or null for a free slot. Position is kept, so a free slot is an entry rather than a gap: a device's grade and category depend on the slot it sits in.",
  }),
  image: z.string().nullable().meta({
    description:
      "The item's picture, or null where Wargaming publishes none. A named slot with no picture is drawn as its name, not as a hole.",
  }),
  overlay: z.string().nullable().meta({
    description:
      "The grade mark drawn in the corner, for a device that has one, or null.",
  }),
});

/** One kind of round loaded. */
export const BattleLoadoutShell = z.object({
  kind: z.string().meta({
    description: "AP, APCR, HEAT or HE, in the reader's language.",
  }),
  count: z.number().meta({ description: "How many were loaded." }),
  premium: z.boolean().meta({ description: "Whether the round costs gold." }),
  image: z.string().nullable().meta({
    description: "The round's icon, or null for a round no catalogue holds.",
  }),
});

/** One crew seat, with what it was taught. */
export const BattleLoadoutCrew = z.object({
  role: z.string().meta({
    description: "The seat, in the reader's language: commander, gunner, driver…",
  }),
  roleImage: z.string().nullable().meta({ description: "The seat's badge." }),
  skills: z
    .array(
      z.object({
        name: z.string(),
        image: z.string(),
      }),
    )
    .meta({
      description:
        "The skills this seat carries, taught or granted by its role, in the order they were learned.",
    }),
});

/** Both layouts of the equipment-and-directives group of one life. */
export const BattleLoadoutDeviceSetups = z.object({
  active: z.number().int().meta({
    description: "Index into `layouts` of the setup the battle was played with.",
  }),
  layouts: z.array(
    z.object({
      optDevices: z.array(BattleLoadoutSlot),
      boosters: z.array(BattleLoadoutSlot),
    }),
  ),
});

/** Both layouts of the rounds-and-consumables group of one life. */
export const BattleLoadoutAmmoSetups = z.object({
  active: z.number().int().meta({
    description: "Index into `layouts` of the setup the battle was played with.",
  }),
  layouts: z.array(
    z.object({
      consumables: z.array(BattleLoadoutSlot),
      shells: z.array(BattleLoadoutShell),
    }),
  ),
});

/** One vehicle's loadout for one life. */
export const BattleLoadoutPanel = z.object({
  life: z.number().meta({
    description:
      "Counted from zero, in the order the lives were played. Always zero outside a mode with respawns.",
  }),
  optDevices: z.array(BattleLoadoutSlot),
  boosters: z.array(BattleLoadoutSlot),
  consumables: z.array(BattleLoadoutSlot),
  shells: z.array(BattleLoadoutShell),
  fieldMods: z.array(BattleLoadoutSlot).meta({
    description:
      "The field modifications this vehicle carried, in the tree's own order. Present far more often than the rest: a recording carries these for everyone who has any.",
  }),
  deviceSetups: BattleLoadoutDeviceSetups.optional().meta({
    description:
      "Both equipment-and-directives setups, in the client's order, and which one was played. Present only when the player had a second one; `optDevices` and `boosters` are always the one played.",
  }),
  ammoSetups: BattleLoadoutAmmoSetups.optional().meta({
    description:
      "Both rounds-and-consumables setups, in the client's order, and which one was played. Independent of the equipment group, as in the game. Present only when the player had a second one.",
  }),
  crew: z.array(BattleLoadoutCrew),
}).meta({
  id: "BattleParticipantLoadout",
  description: "One vehicle's loadout for one life, named and pictured.",
});

/** A participant's public identity, as the site's one naming format takes it. */
const battlePlayer = z
  .object({
    accountId: z.number(),
    nickname: z.string(),
    clanTag: z.string().nullable(),
    clanColor: z.string().nullable(),
    isVerified: z.boolean().meta({
      description: "The owner signed in here with this Wargaming account.",
    }),
    isSupporter: z.boolean().meta({
      description: "An active, non-anonymous support subscription.",
    }),
    twitchLogin: z.string().nullable().meta({
      description: "Their Twitch channel, when the account has linked one.",
    }),
    tournamentWins: z.number(),
    tournamentFeaturedWins: z.number(),
    tournamentBestTitle: z.string().nullable(),
    onslaughtBestTier: z.string().nullable(),
    onslaughtBestRank: z.number().nullable(),
    onslaughtSeasons: z.number(),
  })
  .meta({
    id: "BattlePlayer",
    description: "A participant's public identity.",
  });

/** One participant, named and rated. */
const battleParticipant = z
  .object({
    id: z.number().meta({
      description: "Battle-scoped vehicle id, unique within the battle.",
    }),
    account: z.number().optional().meta({
      description: "Wargaming account id, absent for a bot.",
    }),
    player: battlePlayer.nullable().meta({
      description:
        "How the site names this player: the nickname, the clan they wear and the crests they have earned. Null for a bot, or for an account nobody has ever looked up here.",
    }),
    team: z.number(),
    squad: z.number().optional().meta({
      description:
        "Their platoon's number within their team, from 1, as the game's own results screen numbers it. Absent when they went in alone, in a mode with no platoons (a training room among them), and on battles recorded before platoons were reported.",
    }),
    tank: z
      .object({
        id: z.number(),
        name: z.string(),
        shortName: z.string(),
        tier: z.number(),
        type: z.string(),
        nation: z.string(),
        tag: z.string(),
        slug: z.string().nullable(),
        isEvent: z.boolean().meta({
          description:
            "Exists only inside an event mode, so no player has a published record on it.",
        }),
        viewRange: z.number().nullable().optional().meta({
          description:
            "The vehicle's view range in metres, in its top configuration and before crew, equipment or directives. Null when the catalogue holds no specs for it.",
        }),
      })
      .nullable()
      .meta({ id: "BattleParticipantTank" }),
    vision: z
      .object({
        moving: z.number(),
        still: z.number(),
      })
      .nullable()
      .optional()
      .meta({
        id: "BattleParticipantVision",
        description:
          "The view range this vehicle had in the battle, in metres, with its crew, devices, directives, consumables and field modifications, moving and stationary (the binoculars only work once it stands still). Uncapped: the game spots no farther than 445 m whatever this says. Only for a vehicle whose whole loadout the recording holds, which is its recorder's; null for everybody else.",
      }),
    lineup: z
      .array(battleLineupTank)
      .optional()
      .meta({
        description:
          "Every tank this vehicle fought in, when it was more than one (Frontline respawns). `tank` is then only the first, and `own` and `rating` cover all of them.",
      }),
    own: z.record(z.string(), z.number()).meta({
      description:
        "Their whole line, exactly as the client's results reported it: damage, radio, track, stun, blocked, received, shots, hits, piercings, spotted, kills, lifeTime, deathReason, capturePoints, xp, credits, health, maxHealth.",
    }),
    medals: z.array(z.number()).optional().meta({
      description:
        "The medals this battle awarded them, by the game's own ids. Absent when there are none, which is the usual case.",
    }),
    rating: z.record(z.string(), z.number().nullable()).meta({
      description:
        "What this battle scored them, keyed by metric (`wn7`, `wn8`, `wnx`), against their own vehicle's expected values.",
    }),
    loadouts: z
      .array(BattleLoadoutPanel)
      .optional()
      .meta({
        description:
          "What this vehicle had fitted, one entry per life, named in the requested language and pictured. Absent for almost every participant, and that is the designed state: a loadout exists only where a recording of the battle carried it, which means the player who recorded it and any team mate they followed after dying. Nothing is ever known this way about the other team, because the server strips the devices out of every other vehicle's public information before it is broadcast.",
      }),
  })
  .meta({
    id: "BattleParticipant",
    description: "One vehicle in a battle, named and rated.",
  });

/** Response of `GET /{region}/battles/{id}`. */
export const BattleDetailResponse = z
  .object({
    mapImage: z.string().nullable().meta({
      description:
        "The minimap this battle was played on, resolved for its own mode: a mode that redraws the map into a smaller play area ships its own picture, and this is that one.",
    }),
    mapBounds: z
      .object({
        bottomLeft: z.object({ x: z.number(), z: z.number() }),
        upperRight: z.object({ x: z.number(), z: z.number() }),
      })
      .nullable()
      .meta({
        description:
          "The arena's extent in metres, which places a replay's coordinates on that image.",
      }),
    mapOverlay: mapOverlay.nullable().meta({
      description:
        "What this battle's mode puts on the minimap, already projected into `mapBounds`. Null when the arena declares nothing for it.",
    }),
    id: z.string(),
    startedAt: z.string().meta({ format: "date-time" }),
    map: z.string(),
    gameplay: z.string().nullable(),
    battleType: z.number(),
    duration: z.number().nullable(),
    winnerTeam: z.number().nullable(),
    finishReason: z.number().nullable(),
    clientVersion: z.string().nullable(),
    server: z.string().nullable().meta({
      description: "The cluster it ran on, when the results carried one.",
    }),
    reporters: z.number().meta({
      description: "How many clients reported this battle.",
    }),
    hasReplay: z.boolean().meta({
      description:
        "Whether the archive holds this battle's replay file, and so whether the 2D viewer has anything to draw. False for most battles: a replay only exists when a player who was there had recording on.",
    }),
    mark: z
      .object({
        percent: z.number(),
        previous: z.number().nullable(),
        account: z.number(),
      })
      .nullable()
      .meta({
        description:
          "Where one player's mark of excellence stood when this battle ended, and where it stood at the end of their previous battle in the same tank, with `account` naming whose gun it is. The figure comes from that client's own results and belongs to them alone, so a reader showing another participant must not show it. The game gives no 'before' of its own, so the movement is only knowable by looking at the battle before. Null when the reporting client is too old to send it, when the mode does not count towards marks, or when no earlier battle in that tank is held.",
      }),
    recorders: z
      .array(
        z.object({
          accountId: z.number(),
          nickname: z.string(),
          clanTag: z.string().nullable(),
          personal: battleEconomy.nullable().meta({
            description: "Their economy, from their own results in the file.",
          }),
          details: z
            .array(
              z.object({
                vehicle: z.number().meta({ description: "The enemy's battle-scoped vehicle id." }),
                spotted: z.boolean(),
                assisted: z.number().meta({ description: "Assisted damage on it: spotting, tracking and stunning." }),
                crits: z.boolean().meta({ description: "Whether they damaged a module or crew member of it." }),
                damageDealt: z.number(),
                directHits: z.number(),
                piercings: z.number(),
                killed: z.boolean(),
              }),
            )
            .meta({
              description:
                "What they did to each vehicle they interacted with: the game's own 'battle performance', from their results.",
            }),
          markOfMastery: z.number().meta({
            description: "The mastery badge the battle earned them: 0 none, 1 to 3 third to first class, 4 Ace Tanker.",
          }),
          views: z.number(),
          downloads: z.number(),
        }),
      )
      .meta({
        description:
          "Every archived recording of the battle, one per recorder: each is that player's own point of view, with what their own results say. Players who keep their battle list private and accounts we do not track are left out.",
      }),
    reportedBy: z
      .array(z.object({ accountId: z.number(), nickname: z.string() }))
      .meta({
        description:
          "Every client that reported the battle and may be named, in the order they reported it. Players who keep their battle list private and accounts we do not track are left out, so this can be shorter than `reporters`.",
      }),
    personal: z
      .object({ accountId: z.number(), economy: battleEconomy })
      .nullable()
      .meta({
        description:
          "The economy of the first reporter, whose results are the ones kept, with `accountId` naming whose it is. Null when they keep their battle list private.",
      }),
    medals: z
      .record(
        z.string(),
        z.object({
          key: z.string().meta({ description: "The game's own name for the medal." }),
          name: z.string().meta({ description: "Its title in the requested language." }),
          image: z.string(),
        }),
      )
      .meta({
        description:
          "The medals awarded in this battle, keyed by the record id a participant's `medals` lists, named in the requested language and pictured. An id that is no medal is absent.",
      }),
    participants: z.array(battleParticipant).meta({
      description: "Every vehicle, both teams, by team then by damage.",
    }),
  })
  .meta({
    id: "BattleDetailResponse",
    description: "A whole battle, as the clients that played it reported it.",
  });
