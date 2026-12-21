// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { ownPosition } from "@/services/openapi/schemas";
import { tankMarkHolder } from "@/app/api/[region]/tanks/[slug]/mark-holders/schema.api";
import { z } from "zod";

/** Response of `GET /{region}/tanks/{slug}/mark-holders/me`. */
export const TankMarkHoldersMeResponse = ownPosition.extend({
  holder: tankMarkHolder.nullable().meta({
    description:
      "The signed-in player as a row of the holders list, at their place in it however deep. Null when signed out, on another server, or holding no mark we have read on this vehicle.",
  }),
  listed: z.boolean().meta({
    description: "Whether that place is one of the listed holders.",
  }),
  battles: z.number().int().nullable().meta({
    description:
      "Battles on this vehicle when the player holds no mark on it, null otherwise or when they never drove it.",
  }),
});
