// Co-located response schema (`.api.ts` so next-openapi-gen scans it). Client-
// safe (only zod): the player page parses with it.
import { z } from "zod";
import { MarkWindow } from "@unicum.gg/shared";
import type { EnumMeta } from "@/services/openapi/schemas";

// --- Player detail (GET /api/{region}/players/{nickname}) ---
// Everything the player page renders, fully computed server-side (the
// encyclopedia and WN8/WNX expected-value tables never leave the server).
// camelCase + `z.coerce.date()` for the same reasons as the clan detail. The
// payload is metric-agnostic (liftDrag + ratingHistory carry all three
// metrics), so it takes no query params and the page is cacheable.

const playerStats = z
  .object({
    battles: z.number(),
    wins: z.number(),
    losses: z.number(),
    draws: z.number(),
    survivedBattles: z.number(),
    frags: z.number(),
    damageDealt: z.number(),
    xp: z.number(),
    spotted: z.number(),
    capturePoints: z.number(),
    droppedCapturePoints: z.number(),
    hits: z.number(),
    shots: z.number(),
    globalRating: z.number(),
    wtr: z.number().nullable(),
  })
  .loose()
  .meta({
    id: "PlayerStats",
    description:
      "Random-battles totals from the account's latest snapshot.",
  });

export const playerPeriodStats = z
  .object({
    battles: z.number(),
    wins: z.number(),
    losses: z.number().nullable(),
    draws: z.number().nullable(),
    survivedBattles: z.number().nullable(),
    frags: z.number(),
    damageDealt: z.number(),
    xp: z.number(),
    spotted: z.number(),
    capturePoints: z.number().nullable(),
    droppedCapturePoints: z.number(),
    hits: z.number().nullable(),
    shots: z.number().nullable(),
    globalRating: z.number().nullable(),
    wtr: z.number().nullable(),
  })
  .loose()
  .meta({
    id: "PlayerPeriodStats",
    description:
      "Random-battles counters over a window, summed from the per-vehicle diffs, which Wargaming updates after every battle while the account totals wait for the player to log out. A counter is null when a vehicle played in the window has no stored value for it at the window's start. globalRating and wtr are the change in the account's own figures, null when no account snapshot is that old.",
  });

const periodValues = z
  .object({
    total: z.number().nullable(),
    h24: z.number().nullable(),
    d7: z.number().nullable(),
    d30: z.number().nullable(),
  })
  .meta({
    id: "PeriodValues",
    description: "One derived value per column: lifetime, 24h, 7d, 30d.",
  });

const playerDerivedStats = z
  .object({
    tier: periodValues,
    trackDamage: periodValues,
    spottingDamage: periodValues,
    assistingDamage: periodValues,
    combinedDamage: periodValues,
    wn7: periodValues,
    wn8: periodValues,
    wnx: periodValues,
    vehicles: periodValues.optional(),
  })
  .loose()
  .meta({
    id: "PlayerDerivedStats",
    description:
      "Per-tank-breakdown derivations: average tier, assistance damages, WN7/WN8/WNX and the vehicles played per column.",
  });

const liftDragRow = z
  .object({
    tankId: z.number(),
    slug: z.string().nullable(),
    name: z.string(),
    tag: z.string(),
    type: z.string(),
    tier: z.number(),
    isPremium: z.boolean(),
    battles: z.number(),
    rating: z.number(),
    removalDelta: z.number(),
  })
  .loose()
  .meta({
    id: "LiftDragRow",
    description:
      "A tank whose removal would move the overall rating by removalDelta (negative = it lifts the rating, positive = it drags it).",
  });

// Lift/drag for one metric (null when the player has too few rated tanks).
const liftDragByMetricEntry = z
  .object({ lift: z.array(liftDragRow), drag: z.array(liftDragRow) })
  .nullable();

// Marks of Excellence / Mark of Mastery breakdown across the garage, plus the
// vehicles the player's current form puts within reach of the next mark.
const marksTierRow = z
  .object({
    tier: z.number(),
    none: z.number(),
    mark1: z.number(),
    mark2: z.number(),
    mark3: z.number(),
    total: z.number(),
  })
  .meta({
    id: "MarksTierRow",
    description:
      "How many of the player's vehicles of one tier carry no mark, one, two or three Marks of Excellence.",
  });

const masteryTierRow = z
  .object({
    tier: z.number(),
    none: z.number(),
    class3: z.number(),
    class2: z.number(),
    class1: z.number(),
    ace: z.number(),
    total: z.number(),
  })
  .meta({
    id: "MasteryTierRow",
    description:
      "How many of the player's vehicles of one tier carry no Mark of Mastery, 3rd, 2nd, 1st class or Ace Tanker.",
  });

const markReachEntry = z
  .object({
    tankId: z.number(),
    slug: z.string().nullable(),
    name: z.string(),
    tier: z.number(),
    tag: z.string(),
    type: z.string(),
    isPremium: z.boolean(),
    marks: z.number(),
    playingAt: z.number(),
    threshold: z.number(),
    combined: z.number(),
    ratio: z.number(),
    battles: z.number(),
    window: z.enum(MarkWindow).meta({
      description:
        "Which average the ratio was computed over: the last 30 days when the vehicle saw enough battles, its lifetime otherwise.",
      "x-enum-source": "MARK_WINDOW",
    } as EnumMeta),
  })
  .meta({
    id: "MarkReachEntry",
    description:
      "A vehicle measured against the mark it has not earned yet: the region's combined-damage bar for that mark, the player's own combined damage over the window, and their ratio. Above 1 means the average already clears the bar.",
  });

const markProgress = z
  .object({
    garage: z.number(),
    marks: z.object({
      total: z.object({
        mark1: z.number(),
        mark2: z.number(),
        mark3: z.number(),
      }),
      byTier: z.array(marksTierRow),
      known: z.number(),
    }),
    mastery: z.object({
      total: z.object({
        class3: z.number(),
        class2: z.number(),
        class1: z.number(),
        ace: z.number(),
      }),
      byTier: z.array(masteryTierRow),
    }),
    reach: z.array(markReachEntry),
  })
  .meta({
    id: "PlayerMarkProgress",
    description:
      "Marks of Excellence and Marks of Mastery across the garage, by tier, plus the vehicles closest to their next mark.",
  });

const ratingMetricValues = z.object({
  wn7: z.number().nullable(),
  wn8: z.number().nullable(),
  wnx: z.number().nullable(),
  pr: z.number().nullable().optional(),
  wtr: z.number().nullable().optional(),
});

const ratingHistoryPoint = z
  .object({
    day: z.string(),
    lifetime: ratingMetricValues,
    session: ratingMetricValues,
  })
  .meta({
    id: "RatingHistoryPoint",
    description:
      "Daily rating sample: lifetime and per-session values, each carrying every metric so the client can switch metric without a refetch. `pr` and `wtr` are Wargaming's account figures as they stood at the end of the day, so they are null on `session`.",
  });

const clanStint = z
  .object({
    clan: z
      .object({
        id: z.number(),
        tag: z.string(),
        name: z.string(),
        color: z.string(),
        emblem: z.string(),
        languages: z.array(z.string()),
        // Whether the clan has since been disbanded, resolved per request
        // rather than stored on the stint. Documented rather than left to
        // `.loose()`: the front draws the stint struck through from it and
        // links it by `TAG-<id>` instead of the bare tag, so an undocumented
        // field would be missing from the generated SDK types and one
        // tightening away from silently turning every archive link back into a
        // tag that now belongs to someone else.
        isDisbanded: z.boolean().optional(),
      })
      .loose(),
    joinedAt: z.coerce.date(),
    leftAt: z.coerce.date().nullable(),
    role: z.string(),
    roleLocalized: z.string(),
  })
  .loose()
  .meta({
    id: "ClanStint",
    description: "A period of membership in one clan.",
  });

const playerClanHistory = z
  .object({
    currentStint: clanStint.nullable(),
    pastStints: z.array(clanStint),
    totalClans: z.number(),
    timeInClansSeconds: z.number(),
  })
  .loose()
  .meta({
    id: "PlayerClanHistory",
    description: "Current and past clan memberships.",
  });

export const strongholdStats = z
  .object({
    battles: z.number(),
    wins: z.number(),
    losses: z.number(),
    draws: z.number(),
    survivedBattles: z.number(),
    frags: z.number(),
    damageDealt: z.number(),
    spotted: z.number(),
    capturePoints: z.number(),
    droppedCapturePoints: z.number(),
    battleAvgXp: z.number(),
  })
  .loose()
  .meta({
    id: "StrongholdStats",
    description: "Totals for one non-random game mode.",
  });

const strongholdMode = z
  .object({
    current: strongholdStats.nullable(),
    periods: z.object({
      h24: strongholdStats.nullable(),
      d7: strongholdStats.nullable(),
      d30: strongholdStats.nullable(),
    }),
  })
  .meta({
    id: "StrongholdMode",
    description: "One game mode's totals plus 24h/7d/30d period diffs.",
  });

// One line of the rebuild cost: the vehicles it pays for, the amount in the game
// currency it is paid in, that amount in gold, and the store price of that gold.
const rebuildLine = z.object({
  count: z.number(),
  units: z.number(),
  gold: z.number(),
  amount: z.number(),
});

export const PlayerDetailResponse = z.object({
  player: z
    .object({
      accountId: z.number(),
      nickname: z.string(),
      createdAt: z.coerce.date(),
      lastBattleAt: z.coerce.date().nullable(),
      logoutAt: z.coerce.date().nullable().optional().meta({
        description:
          "When the player last left the game, as Wargaming reports it (logout_at), as of our last read of the account. Null until a read has recorded it.",
      }),
      updatedAt: z.coerce.date(),
    })
    .loose(),
  nameHistory: z
    .array(
      z.object({
        nickname: z.string(),
        recordedAt: z.coerce.date(),
      }),
    )
    .meta({
      description:
        "Previous nicknames of this account, newest first. Empty until a rename is observed (WG exposes no historical names).",
    }),
  isSupporter: z.boolean(),
  isBooster: z.boolean().optional().meta({
    description: "Whether the account's owner boosts the unicum.gg Discord server, with their Discord account linked on the site.",
  }),
  spokenLanguages: z.array(z.string()).optional().meta({
    description:
      "Languages the player chose to add in their settings, beside the ones inferred from their clan history.",
  }),
  isVerified: z.boolean(),
  twitchLogin: z.string().nullable(),
  tournamentWins: z.number().meta({
    description:
      "How many Wargaming tournaments this account was on the winning roster of. Counts only tournaments that decided an overall winner: a draw played as parallel groups crowns a winner per group and none overall.",
  }),
  tournamentFeaturedWins: z.number().meta({
    description:
      "How many of those wins came at an event Wargaming flags as featured, which is what separates a branded championship from a nightly gold ladder.",
  }),
  tournamentBestTitle: z.string().nullable().meta({
    description:
      "The win worth naming: a featured event when there is one, else the most recent. Null when the account has never won.",
  }),
  onslaughtBestTier: z.string().nullable().meta({
    description:
      "The best Onslaught rank this account has ever held: legend, champion, or null for an account that has never been on the ranked board. A record rather than a current standing: a rating falling back under the entry bar takes the place, not the fact that it was held.",
  }),
  onslaughtBestRank: z.number().nullable().meta({
    description:
      "The best leaderboard position held, across every season captured. Null when the account has never been ranked.",
  }),
  onslaughtSeasons: z.number().meta({
    description:
      "How many distinct Onslaught seasons this account was ranked in. Zero for an account that never was.",
  }),
  current: playerStats,
  periods: z.object({
    h24: playerPeriodStats.nullable(),
    d7: playerPeriodStats.nullable(),
    d30: playerPeriodStats.nullable(),
  }),
  derived: playerDerivedStats,
  tankCount: z.number(),
  achievementCount: z.number(),
  tournamentCount: z.number(),
  maneuversEditions: z.number().optional().meta({
    description:
      "Maneuvers editions this account held a place on. Absent from a payload cached before the field existed.",
  }),
  battleCount: z.number().optional().meta({
    description:
      "Battles shared through the unicum.gg mod that this account fought. Absent from a payload cached before the field existed, and when the player keeps their battles private.",
  }),
  battlesHidden: z.boolean().optional().meta({
    description:
      "The player keeps their battle list to themselves: the battles endpoint answers them alone, and `battleCount` is withheld.",
  }),
  valuation: z
    .object({
      account: z
        .object({
          amount: z.number(),
          currency: z.string(),
          verifiedAt: z.string().nullable().optional(),
          breakdown: z
            .object({
              gold: z.number(),
              research: rebuildLine,
              credits: rebuildLine,
              premiums: rebuildLine,
            })
            .optional(),
        })
        .nullable(),
    })
    .meta({
      description:
        "What this garage would cost to rebuild at the official store, in the region's store currency: every non-reward tank's gold price, or its research XP and credit price converted through gold. Reward tanks are excluded: the shop never prices them, since they are issued through Wargaming's own events (auctions and paid Battle Pass tiers among others) at whatever it asks each time rather than at a published price. Null for a region with no store pricing table. `breakdown` is how that total is reached, in three lines that sum to it exactly, each carrying the raw game currency behind it. `verifiedAt` is when the account's own owner last confirmed their garage by signing in with Wargaming.net ID, and it is what separates a figure from an estimate: null means this prices every vehicle the account has ever DRIVEN, because `in_garage` is null for any caller but the account itself, so vehicles sold years ago are still counted and vehicles bought and never driven are missing entirely.",
    }),
  liftDrag: z.object({
    wn7: liftDragByMetricEntry,
    wn8: liftDragByMetricEntry,
    wnx: liftDragByMetricEntry,
  }),
  // Optional: a payload cached under the previous shape (60s TTL at most) has
  // no such field, and the panel reads its absence as "not computed yet".
  markProgress: markProgress.optional(),
  ratingHistory: z.array(ratingHistoryPoint),
  clanHistory: playerClanHistory,
  strongholds: z
    .object({
      skirmish: strongholdMode,
      fortified: strongholdMode,
      epic: strongholdMode,
      ranked: strongholdMode,
      fallout: strongholdMode,
      cwAbsolute: strongholdMode,
      cwChampion: strongholdMode,
      cwMiddle: strongholdMode,
      clan: strongholdMode.nullable(),
      company: strongholdMode.nullable(),
      team: strongholdMode.nullable(),
      regularTeam: strongholdMode.nullable(),
      historical: strongholdMode.nullable(),
    })
    .meta({
      description:
        "Per-mode records. The first eight are live modes read from the snapshot series, so they carry 24h/7d/30d periods. The last five are modes nobody can play any more (Clan Battles, Tank Company, Team Battles, Permanent Teams and Historical Battles): their totals are finished, so their periods are always null, and the whole entry is null for an account that never played the mode.",
    }),
});
