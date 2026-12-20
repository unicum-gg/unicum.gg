// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { ownPosition } from "@/services/openapi/schemas";
import { rampageSummary } from "@/app/api/[region]/players/rampage/schema.api";

/** Response of `GET /{region}/players/rampage/me`. */
export const RampageMeResponse = ownPosition.extend({
  player: rampageSummary.nullable().meta({
    description:
      "The signed-in player as a board row, null when signed out, on another server, or not on this board.",
  }),
});
