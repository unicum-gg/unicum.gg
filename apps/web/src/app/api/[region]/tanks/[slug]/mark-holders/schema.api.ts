// Response schema for the mark-holders endpoint. `.api.ts` so next-openapi-gen
// scans it; server-free (zod only) so the page can parse the response with it.
import { z } from "zod";

// Named after the endpoint, never `row`: the generator resolves local consts by
// name across files, so a shared name would point this endpoint at another's.
export const tankMarkHolder = z.object({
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
  marked_by: z.number().meta({
    description:
      "Battles on this vehicle at the first snapshot already carrying this many marks: an upper bound on the battles the mark took. Marks are read from Wargaming's portal now and then, so it can have landed at any point since the read before.",
  }),
  mark_observed: z.boolean().meta({
    description:
      "Whether an earlier snapshot showed fewer marks. False means the mark was already there the first time the vehicle was seen, so marked_by is when tracking began rather than when the mark was earned.",
  }),
  marked_at: z.coerce.date().nullable().meta({
    description:
      "When the mark was in our data at the latest: the snapshot marked_by was read from, or the moment we recorded the mark if that is earlier. An upper bound on when it was earned, since Wargaming dates a mark nowhere and we learn of one when we read the portal; with mark_observed false it is when we first saw the mark, which may be long after it was earned. Null when nothing dates it.",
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

const tankMarkHolderCounts = z
  .object({
    mark1: z.number().int(),
    mark2: z.number().int(),
    mark3: z.number().int(),
  })
  .meta({
    description:
      "How many players we know to hold at least one, two and three marks on the vehicle, listed or not, whatever their number of battles.",
  });

export const TankMarkHolders = z.object({
  holders: z.array(tankMarkHolder).meta({
    description:
      "Up to 500 holders, with no minimum number of battles: first the three-mark holders running the unicum.gg mod, by mark_percent descending (every one of them, even past the 500), then the three-mark holders who took the fewest battles to earn it (marked_by, ascending, ties broken on combined damage per battle), then the two-mark and one-mark holders the same way where there are not enough three-mark ones to fill the list.",
  }),
  counts: tankMarkHolderCounts,
});

export type TankMarkHolder = z.infer<typeof TankMarkHolders>["holders"][number];
export type TankMarkHolderCounts = z.infer<typeof TankMarkHolders>["counts"];
