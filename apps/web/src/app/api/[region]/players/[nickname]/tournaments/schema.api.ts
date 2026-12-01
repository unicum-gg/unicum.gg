// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import {
  tournamentGameModeField,
  tournamentStatusField,
  tournamentTeamStatusField,
} from "@/services/openapi/schemas";

export const playerTournamentEntry = z
  .object({
    tournamentId: z.number(),
    title: z.string(),
    status: tournamentStatusField,
    gameModes: z.array(tournamentGameModeField),
    tierFrom: z.number().nullable(),
    tierTo: z.number().nullable(),
    minPlayersInTeam: z.number().meta({
      description: "Roster bounds, which is how the format reads (7v7, 1v1).",
    }),
    maxPlayersInTeam: z.number(),
    startAt: z.date(),
    prize: z.string().nullable(),
    logoUrl: z.string().nullable().meta({
      description:
        "The organiser's logo. Not always a URL: some regions store a bare filename or a placeholder, so a caller should check the scheme before rendering it.",
    }),
    isFeatured: z.boolean().meta({
      description:
        "Wargaming's own editorial flag, which separates the branded championships from the automated dailies.",
    }),
    teamId: z.number(),
    teamTitle: z.string().meta({
      description: "The team this player entered under, as named for that tournament.",
    }),
    teamStatus: tournamentTeamStatusField,
    isCaptain: z.boolean().meta({
      description: "Whether this player registered the team.",
    }),
    finalPlace: z.number().nullable().meta({
      description:
        "Where the team finished in the tournament, by the same rule its bracket page draws, written as a ranking is written so a tie takes its best place. Null when the tournament placed nothing on it: a team knocked out before the deciding stage, a team that never got past registration, and every team in a double-elimination bracket, which records no placement at all.",
    }),
    groupPlace: z.number().nullable().meta({
      description:
        "The best place the team reached in any ONE group, for a team the tournament placed nowhere: a pool won, a qualifier topped. It is not a tournament result and must not be read as one. Null whenever finalPlace is set, and null for a settled tournament whose brackets have not been read yet.",
    }),
  })
  .meta({
    id: "PlayerTournamentEntry",
    description: "One tournament a player entered, and how their team finished.",
  });

export const playerTournamentTeammate = z
  .object({
    accountId: z.number(),
    nickname: z.string().meta({
      description:
        "The teammate's name as it stands now, falling back to the name they last carried on a shared roster for an account we do not track.",
    }),
    clanTag: z.string().nullable(),
    clanColor: z.string().nullable(),
    tournamentWins: z.number(),
    tournamentFeaturedWins: z.number(),
    tournamentBestTitle: z.string().nullable(),
    isVerified: z.boolean().optional(),
    isSupporter: z.boolean().optional(),
    twitchLogin: z.string().nullable().optional(),
    together: z.number().meta({
      description: "Tournaments the two entered on the same team.",
    }),
    lastAt: z.date().meta({
      description: "The most recent tournament they played together.",
    }),
  })
  .meta({
    id: "PlayerTournamentTeammate",
    description: "Someone this player has shared a tournament roster with.",
  });

export const playerTournamentRating = z
  .object({
    board: z
      .object({
        rating: z.number(),
        rank: z.number(),
        of: z.number().meta({ description: "Players on the board." }),
        peak: z.number().meta({
          description: "The best rating the player has held since they were first ranked.",
        }),
        matches: z.number(),
        wins: z.number(),
        computedAt: z.date().meta({ description: "When the board was last rebuilt (nightly)." }),
      })
      .nullable()
      .meta({ description: "The player's row on the 7v7 Onslaught rating board, null while unranked." }),
    matches: z.number().meta({
      description:
        "Decided 7v7 Onslaught matches the player was on a roster for. A player is ranked from 10, the last inside 180 days.",
    }),
    lastMatchAt: z.date().nullable(),
  })
  .meta({
    id: "PlayerTournamentRating",
    description:
      "Where the player stands on the tournament rating (7v7 Onslaught). Published for EU and NA only.",
  });

/** Response of `GET /{region}/players/{nickname}/tournaments`. */
export const PlayerTournamentsResponse = z.object({
  accountId: z.number(),
  nickname: z.string(),
  entries: z.array(playerTournamentEntry),
  wins: z.number().meta({
    description: "Entries whose team finished first in one of the tournament's brackets.",
  }),
  teammates: z.array(playerTournamentTeammate).meta({
    description:
      "Who this player competes with, most-played-with first. Answerable only from the mirrored rosters: Wargaming's tournament system is addressable from the tournament's side alone.",
  }),
  rating: playerTournamentRating.nullable().optional().meta({
    description:
      "The player's tournament rating. Null in a region with no rating and for a player who never played a decided 7v7 Onslaught match.",
  }),
});
