// Co-located response schema for this route. The `.api.ts` suffix is required:
// next-openapi-gen only scans `route.ts` plus `.ts` files whose name contains
// "api", so a plain `schema.ts` would be found by name but built empty. Client
// components import it too.
import { z } from "zod";
import { regionPath } from "@/services/openapi/schemas";

export const PlayerCoverageResponse = z
  .object({
    region: regionPath,
    // Both counters rather than the ratio, so a caller can re-derive the share
    // instead of being handed an average it cannot check: the same rule the
    // activity panel follows in publishing `observed` beside its rate.
    held: z.number().nullable().meta({
      description:
        "Accounts we hold on this realm. Null while nothing has been measured yet.",
    }),
    withCareer: z.number().nullable().meta({
      description:
        "Of those, how many hold a career record (a battle count). Null while nothing has been measured yet, never zero: nothing measured is not a measurement of none.",
    }),
    firstPass: z.boolean().meta({
      description:
        "Whether this realm's player base is still on its first pass. Declared rather than inferred from the figures, since a realm reads at its own cadence and a thin share only means something beside that declaration.",
    }),
  })
  .meta({
    description:
      "How much of a realm's player base has actually been read. Taken off the materialized coverage row and never recomputed, so it is cheap enough to sit in the chrome of every page.",
  });
