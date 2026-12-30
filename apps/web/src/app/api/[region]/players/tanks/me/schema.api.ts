// Co-located response schema (`.api.ts` so next-openapi-gen scans it).
import { ownPosition } from "@/services/openapi/schemas";
import { tanksBoardSummary } from "@/app/api/[region]/players/tanks/schema.api";

/** Response of `GET /{region}/players/tanks/me`. */
export const TanksBoardMeResponse = ownPosition.extend({
  player: tanksBoardSummary.nullable().meta({
    description:
      "The signed-in player as a board row, null when signed out, on another server, or not on this board.",
  }),
});
