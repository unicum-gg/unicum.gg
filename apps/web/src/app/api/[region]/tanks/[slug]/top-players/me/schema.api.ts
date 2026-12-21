// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";

// Named after the endpoint, never `row`: the generator resolves local consts by
// name across files.
const tankTopPlayersMeRecord = z.object({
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
  marks: z.number().nullable().meta({
    description: "Marks of Excellence on the gun, as last read.",
  }),
  is_verified: z.boolean().optional(),
  is_supporter: z.boolean().optional(),
  twitch_login: z.string().nullable().optional(),
  tournament_wins: z.number().optional(),
  tournament_featured_wins: z.number().optional(),
  tournament_best_title: z.string().nullable().optional(),
});

const tankTopPlayersMeRanks = z.object({
  wn7: z.number().int().nullable(),
  wn8: z.number().int().nullable(),
  wnx: z.number().int().nullable(),
});

/** Response of `GET /{region}/tanks/{slug}/top-players/me`. */
export const TankTopPlayersMeResponse = z.object({
  signed_in: z.boolean(),
  account_region: z.string().nullable().meta({
    description:
      "The server the signed-in account lives on. A position exists only when it is the region in the path.",
  }),
  player: tankTopPlayersMeRecord.nullable().meta({
    description:
      "The signed-in player's career on this vehicle, read from their newest snapshot of it, rated with the site's formulas. Null when signed out, on another server, or not tracked.",
  }),
  ranks: tankTopPlayersMeRanks.meta({
    description:
      "Their place on the vehicle's top players board under each rating, null where they are not in its top board_size. The board is recomputed nightly.",
  }),
  ranked: z.number().int().meta({
    description: "Players ranked on the vehicle, every one of them over min_battles.",
  }),
  min_battles: z.number().int().meta({
    description: "Battles on the vehicle a player needs to be ranked on it.",
  }),
  board_size: z.number().int().meta({
    description: "Places the board keeps per rating.",
  }),
});
