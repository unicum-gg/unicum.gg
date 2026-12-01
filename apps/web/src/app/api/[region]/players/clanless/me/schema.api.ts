// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { clanlessRow, clanlessClan } from "@/app/api/[region]/players/clanless/schema.api";

/** Response of `GET /{region}/players/clanless/me`. */
export const ClanlessMeResponse = z.object({
  signed_in: z.boolean(),
  account_region: z.string().nullable().meta({
    description:
      "The server the signed-in account lives on. A ranking exists only when it is the region in the path.",
  }),
  clan: clanlessClan.nullable().meta({
    description: "The signed-in player's own clan the players are ranked for, null when signed out, clanless, or on another server.",
  }),
  results: z.array(clanlessRow),
  total: z.number(),
});
