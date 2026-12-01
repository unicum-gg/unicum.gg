// Response schema for the mark-holders endpoint. `.api.ts` so next-openapi-gen
// scans it; server-free (zod only) so the page can parse the response with it.
import { z } from "zod";

// Named after the endpoint, never `row`: the generator resolves local consts by
// name across files, so a shared name would point this endpoint at another's.
const tankMarkHolder = z.object({
  rank: z.number().meta({
    description: "Place in the vehicle's ranking, from 1, across the levels: every listed three-mark holder ranks above every two-mark one, and the ones running the unicum.gg mod lead them.",
  }),
  marks: z.number().meta({
    description: "Marks of Excellence on the gun: 1, 2 or 3.",
  }),
  account_id: z.number(),
  nickname: z.string(),
  clan_tag: z.string().nullable(),
  clan_color: z.string().nullable(),
  battles: z.number().meta({ description: "Battles on this vehicle." }),
  avg_damage: z.number().meta({ description: "Damage dealt per battle." }),
  avg_assist: z.number().meta({
    description: "Spotting and tracking assistance per battle.",
  }),
  winrate: z.number().meta({ description: "Win rate on this vehicle, 0-100." }),
  wn7: z.number().nullable(),
  wn8: z.number().nullable(),
  wnx: z.number().nullable(),
  wn7_30d: z.number().nullable().meta({
    description:
      "The account's WN7 over its last 30 days, every vehicle together. Null past 30 days without a battle.",
  }),
  wn8_30d: z.number().nullable().meta({
    description:
      "The account's WN8 over its last 30 days, every vehicle together. Null past 30 days without a battle.",
  }),
  wnx_30d: z.number().nullable().meta({
    description:
      "The account's WNX over its last 30 days, every vehicle together. Null past 30 days without a battle.",
  }),
  marked_by: z.number().meta({
    description:
      "Battles on this vehicle at the first snapshot already carrying this many marks: an upper bound on the battles the mark took. Marks are read from Wargaming's portal now and then, so it can have landed at any point since the read before.",
  }),
  mark_observed: z.boolean().meta({
    description:
      "Whether an earlier snapshot showed fewer marks. False means the mark was already there the first time the vehicle was seen, so marked_by is when tracking began rather than when the mark was earned.",
  }),
  mark_percent: z.number().nullable().meta({
    description:
      "The mark percentage, 0-100, as the player's own garage last reported it through the unicum.gg mod: the standing of the third mark for a three-mark holder, the way to the next mark below that. Null for players not running it.",
  }),
  is_verified: z.boolean(),
  is_supporter: z.boolean(),
  twitch_login: z.string().nullable(),
  tournament_wins: z.number(),
  tournament_featured_wins: z.number(),
  tournament_best_title: z.string().nullable(),
});

export const TankMarkHolders = z.object({
  holders: z.array(tankMarkHolder).meta({
    description:
      "Up to 500 holders: first the three-mark holders running the unicum.gg mod, by mark_percent descending (every one of them, even past the 500 or under the 100-battle floor; their ratings are null), then the three-mark holders who took the fewest battles to earn it (marked_by, ascending, ties broken on combined damage per battle), then the two-mark and one-mark holders the same way where there are not enough three-mark ones to fill the list.",
  }),
  computedAt: z.coerce.date().nullable().meta({
    description: "When the nightly pass last ranked them. Null before it has.",
  }),
});

export type TankMarkHolder = z.infer<typeof TankMarkHolders>["holders"][number];
