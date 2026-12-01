// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { z } from "zod";
import { clanFinderRow, clanFinderPlayer } from "@/app/api/[region]/clans/finder/schema.api";

/** Response of `GET /{region}/clans/finder/me`. */
export const ClanFinderMeResponse = z.object({
  signed_in: z.boolean(),
  account_region: z.string().nullable().meta({
    description:
      "The server the signed-in account lives on. A ranking exists only when it is the region in the path.",
  }),
  player: clanFinderPlayer.nullable().meta({
    description: "The signed-in player the clans are ranked for, null when signed out or when the account is on another server.",
  }),
  results: z.array(clanFinderRow),
  total: z.number(),
});
