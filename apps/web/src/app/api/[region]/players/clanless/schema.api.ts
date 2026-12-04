// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { recruitmentFit } from "@/services/openapi/schemas";

const n = () => z.number().nullable();

export const clanlessRow = z.object({
  account_id: z.number(),
  nickname: z.string(),
  battles: z.number(),
  battles_30d: z.number().nullable(),
  winrate: n(),
  wn7: n(),
  wn8: n(),
  wnx: n(),
  pr: n(),
  wtr: n(),
  wn7_30d: n().meta({
    description: "The player's WN7 over the last 30 days, null when their last battle is older than that.",
  }),
  wn8_30d: n().meta({
    description: "The player's WN8 over the last 30 days, null when their last battle is older than that.",
  }),
  wnx_30d: n().meta({
    description: "The player's WNX over the last 30 days, null when their last battle is older than that.",
  }),
  last_battle_at: z.string().nullable(),
  languages: z.array(z.string()).meta({
    description:
      "Languages inferred from the clans the player was in before; empty for a player never in one.",
  }),
  last_clan_tag: z.string().nullable(),
  last_clan_color: z.string().nullable(),
  last_clan_left_at: z.string().nullable().meta({
    description:
      "When the player left their last clan, so how long they have been without one. Null for a player never in a clan.",
  }),
  skirmish_battles: z.number().meta({
    description: "Career Skirmish (Stronghold) battles.",
  }),
  advances_battles: z.number().meta({
    description: "Career Advances battles.",
  }),
  clan_wars_battles: z.number().meta({
    description:
      "Career Clan Wars (Global Map) battles, every tier. Career rather than recent: a player with no clan cannot play any clan mode.",
  }),
  fit: recruitmentFit.nullable(),
})
  // The badges and crests the shared name components draw ride along.
  .loose();

export const clanlessClan = z.object({
  clan_id: z.number(),
  tag: z.string(),
  name: z.string(),
  color: z.string(),
  emblem: z.string().nullable(),
  languages: z.array(z.string()),
  members_count: z.number(),
  active_members: z.number(),
  wn7: n(),
  wn8: n(),
  wnx: n(),
  pr: n(),
  wtr: n(),
  wn7_30d: n(),
  wn8_30d: n(),
  wnx_30d: n(),
  winrate: n(),
  battles_30d: n(),
  stronghold_battles_30d: z.number(),
});

const clanlessLanguage = z.object({
  code: z.string(),
  total: z.number(),
});

/** Response of `GET /{region}/players/clanless`. */
export const ClanlessResponse = z.object({
  results: z.array(clanlessRow),
  languages: z.array(clanlessLanguage),
  total: z.number().meta({
    description: "Rows matching the filters before `limit` was applied.",
  }),
  computed_at: z.string().nullable(),
});
