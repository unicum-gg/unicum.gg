// Co-located response schema (`.api.ts` so next-openapi-gen scans it). Client-
// safe (only zod): the clan page parses the response with it to revive Dates.
import { z } from "zod";
import { clanRankBadge } from "@/services/openapi/schemas";

// --- Clan detail (GET /api/{region}/clans/{tag}) ---
//
// Field names are camelCase to match the domain types this payload is built
// from (avoiding a fragile snake_case mapping layer over a large, nested
// shape). `z.coerce.date()` on the date fields does double duty: it documents
// them as date-time and the client reuses this schema to parse the response,
// reviving ISO strings back into `Date`s with no hand-written revival list.
// Objects are `.loose()` so additional fields can be added without breaking
// the parse.

const clanMemberPeriodStats = z
  .object({
    battles: z.number(),
    winsPercentage: z.number(),
    damagePerBattle: z.number(),
    expPerBattle: z.number(),
    fragsPerBattle: z.number(),
    battlesPerDay: z.number(),
  })
  .meta({
    id: "ClanMemberPeriodStats",
    description: "A member's aggregate stats over a period.",
  });

export const clanMember = z
  .object({
    accountId: z.number(),
    name: z.string(),
    role: z.string(),
    roleLocalized: z.string(),
    roleRank: z.number(),
    daysInClan: z.number(),
    lastBattleTime: z.coerce.date().nullable(),
    personalRating: z.number().nullable(),
    overall: clanMemberPeriodStats.nullable(),
    d28: clanMemberPeriodStats.nullable(),
    wn7: z.number().nullable(),
    wn8: z.number().nullable(),
    wnx: z.number().nullable(),
    pr: z.number().nullable().optional(),
    wtr: z.number().nullable().optional(),
    wn730d: z.number().nullable(),
    wn830d: z.number().nullable(),
    wnx30d: z.number().nullable(),
    battles30d: z.number().nullable(),
    isVerified: z.boolean().optional(),
    isSupporter: z.boolean().optional(),
    twitchLogin: z.string().nullable().optional(),
    tournamentWins: z.number().optional(),
    tournamentFeaturedWins: z.number().optional(),
    tournamentBestTitle: z.string().nullable().optional(),
  })
  .loose()
  .meta({
    id: "ClanMember",
    description:
      "A clan member with cached WN7/WN8/WNX ratings and Wargaming's Personal Rating (`pr`) and WTR.",
  });

export const previousClan = z
  .object({
    clanId: z.number(),
    tag: z.string(),
    name: z.string(),
    color: z.string(),
    emblem: z.string().nullable(),
    languages: z.array(z.string()),
    totalCount: z.number(),
    cameFromCount: z.number(),
  })
  .loose()
  .meta({
    id: "PreviousClan",
    description: "A clan that current members previously belonged to.",
  });

export const clanEvent = z
  .object({
    type: z.string(),
    createdAt: z.coerce.date(),
    accountId: z.number(),
    accountName: z.string(),
    oldRole: z.string().nullable(),
    newRole: z.string().nullable(),
    oldRank: z.number().nullable(),
    newRank: z.number().nullable(),
  })
  .loose()
  .meta({
    id: "ClanEvent",
    description: "A recent join, leave or role-change event.",
  });

const clanInfo = z
  .object({
    id: z.number(),
    tag: z.string(),
    name: z.string(),
    color: z.string(),
    emblem: z.string(),
    motto: z.string(),
    descriptionHtml: z.string(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date().nullable(),
    membersCount: z.number(),
    leaderId: z.number(),
    leaderName: z.string(),
    creatorId: z.number(),
    creatorName: z.string(),
    isDisbanded: z.boolean(),
    languages: z.array(z.string()),
  })
  .loose()
  .meta({ id: "ClanInfo", description: "Core clan profile." });

const ratingTriplet = z.object({
  wn7: z.number().nullable(),
  wn8: z.number().nullable(),
  wnx: z.number().nullable(),
});

const lifetimeRatings = ratingTriplet.extend({
  pr: z.number().nullable(),
  wtr: z.number().nullable(),
});

const clanRatings = z
  .object({
    lifetime: lifetimeRatings,
    recent: ratingTriplet,
    avgWinrate: z.number().nullable(),
  })
  .meta({
    id: "ClanRatings",
    description:
      "The clan's battle-weighted aggregate ratings: lifetime WN7/WN8/WNX/PR/WTR weighted by lifetime battles, the 30-day WN7/WN8/WNX weighted by recent battles (PR and WTR have no window), plus the lifetime average win rate.",
  });

/**
 * Response of `GET /{region}/clans/{tag}`: the clan overview (profile + aggregate
 * ratings). The heavy per-category data (members, previous clans, activity,
 * stronghold, clan wars, vehicles) lives on the dedicated sub-endpoints.
 */
// `clanRankBadge` is the shared one from `services/openapi/schemas`: it rides
// along with a clan wherever one is returned, and it carries the enum marker, so
// the board list lives in `ClanBoard` alone. This file had its own copy of the
// literals, which is the drift the marker exists to prevent.

export const ClanOverviewResponse = z.object({
  clan: clanInfo,
  ratings: clanRatings,
  nameHistory: z
    .array(
      z.object({
        tag: z.string(),
        name: z.string(),
        recordedAt: z.coerce.date(),
      }),
    )
    .meta({
      description:
        "Previous tags + names of this clan, newest first. Empty until a rename is observed.",
    }),
  vehiclesCount: z
    .number()
    .nullable()
    .meta({
      description:
        "Distinct battle-having vehicle count for the clan, materialized from the last /vehicles load. Null until the vehicles tab has been opened at least once.",
    }),
  badges: z.array(clanRankBadge).meta({
    description:
      "Podium positions the clan currently holds, best rank first. Only the top three of each leaderboard qualify, so this is empty for almost every clan.",
  }),
  tournamentWins: z.number().meta({
    description:
      "Tournaments won by a team attributed to this clan. The attribution is resolved from each roster as of the day it played, so an old title stays with the clan that actually fielded it.",
  }),
  tournamentFeaturedWins: z.number().meta({
    description:
      "How many of those wins came at an event Wargaming flags as featured.",
  }),
  tournamentBestTitle: z.string().nullable().meta({
    description:
      "The win worth naming: a featured event when there is one, else the most recent. Null when the clan has never won.",
  }),
  tournamentCount: z.number().meta({
    description:
      "Tournaments the clan has fielded a team in, on the same attribution as the wins above. Counted here so a caller knows how much the /tournaments endpoint holds without reading it.",
  }),
  maneuversEditions: z.number().nullable().meta({
    description:
      "Maneuvers editions the clan held a place on, as the /maneuvers endpoint records them. Null when it could not be counted.",
  }),
  onslaughtSeasons: z.number().nullable().meta({
    description:
      "Onslaught seasons on which at least one player wearing the clan's tag reached the board, as the /onslaught endpoint folds them. Null when it could not be counted.",
  }),
});
