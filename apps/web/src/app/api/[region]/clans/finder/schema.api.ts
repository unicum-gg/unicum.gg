// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { ClanRecruitingPolicy } from "@unicum.gg/shared";
import { recruitmentFit } from "@/services/openapi/schemas";

const n = () => z.number().nullable();

export const clanFinderRow = z.object({
  clan_id: z.number(),
  tag: z.string(),
  name: z.string(),
  color: z.string(),
  emblem: z.string().nullable(),
  languages: z.array(z.string()),
  members_count: z.number(),
  active_members: z.number().meta({
    description: "Members with at least 20 battles in the last 30 days.",
  }),
  wn7: n(),
  wn8: n(),
  wnx: n(),
  pr: n(),
  wtr: n(),
  wn7_30d: n().meta({
    description: "Median 30-day WN7 of the active members, counting only those whose last battle is inside the window.",
  }),
  wn8_30d: n().meta({
    description: "Median 30-day WN8 of the active members, counting only those whose last battle is inside the window.",
  }),
  wnx_30d: n().meta({
    description: "Median 30-day WNX of the active members, counting only those whose last battle is inside the window.",
  }),
  winrate: n().meta({
    description: "Median lifetime win rate (0..1) of the active members.",
  }),
  battles_30d: n().meta({
    description: "Median 30-day battle count of the active members.",
  }),
  stronghold_battles_30d: z.number(),
  recruiting_policy: z.enum(ClanRecruitingPolicy).nullable().meta({
    description:
      "How the clan takes members, as its portal page says: open (an application meeting the minimums gets in), restricted (officers decide) or closed (invitation only). Null until the clan is next refreshed.",
  }),
  recruiting_min_winrate: n().meta({
    description: "The clan's minimum win rate (0..1), null when it sets none.",
  }),
  recruiting_min_battles: n().meta({
    description: "The clan's minimum battle count, null when it sets none.",
  }),
  fit: recruitmentFit.nullable(),
})
  // The badges and crests the shared name components draw ride along.
  .loose();

export const clanFinderPlayer = z.object({
  account_id: z.number(),
  nickname: z.string(),
  clan_id: z.number().nullable(),
  battles: n(),
  battles_30d: n(),
  winrate: n(),
  wn7: n(),
  wn8: n(),
  wnx: n(),
  pr: n(),
  wtr: n(),
  languages: z.array(z.string()),
});

const clanFinderLanguage = z.object({
  code: z.string(),
  total: z.number(),
});

/** Response of `GET /{region}/clans/finder`. */
export const ClanFinderResponse = z.object({
  results: z.array(clanFinderRow),
  languages: z.array(clanFinderLanguage),
  total: z.number().meta({
    description: "Rows matching the filters before `limit` was applied.",
  }),
  computed_at: z.string().nullable(),
});
