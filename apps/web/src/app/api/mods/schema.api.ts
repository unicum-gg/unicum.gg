// Co-located response schema (`.api.ts` suffix is load-bearing for the generator).
import { z } from "zod";
import { answerLanguageField } from "@/services/openapi/locale";

export const modsQuery = z.object({
  language: answerLanguageField.optional(),
});

const modsHubPage = z.object({
  id: z.number().meta({ description: "The page's id on wgmods.net." }),
  url: z.string().meta({ description: "The page on wgmods.net." }),
  version: z.string().nullable().meta({
    description:
      "The newest version Wargaming has approved there, or null while none is (or the hub could not be read). Usually behind `latest`: a release reaches the hub only once it has been reviewed.",
  }),
});

const modsScreenshot = z.object({
  url: z.string().meta({ description: "Absolute address of the picture." }),
  caption: z.string(),
  width: z.number(),
  height: z.number(),
});

const modsEntry = z.object({
  key: z.string().meta({
    description: "The mod's key, the one its archive and its page are named after (`statistics`, `twitch`...).",
  }),
  title: z.string().meta({ description: "The mod's name as the hub lists it, after \"unicum.gg\"." }),
  url: z.string().meta({ description: "Its page on unicum.gg." }),
  tagline: z.string().meta({ description: "One sentence saying what it does." }),
  features: z.array(z.string()).meta({ description: "What it does, one line per feature." }),
  cover: z.string().nullable().meta({
    description: "Absolute address of its 16:9 cover, or null for a mod that has none.",
  }),
  screenshots: z.array(modsScreenshot),
  archive: z.string().nullable().meta({
    description: "Its own archive in the newest release, or null when that release carries none.",
  }),
  hub: modsHubPage,
});

/** Response of `GET /mods`. */
export const ModsResponse = z.object({
  latest: z.string().nullable().meta({
    description: "The newest release, e.g. `0.16.1`, or null when GitHub could not be read.",
  }),
  url: z.string().meta({ description: "The catalogue on unicum.gg, where the pack is offered first." }),
  source: z.string().meta({ description: "The mods' source code." }),
  pack: z.object({
    intro: z.string().meta({ description: "What the pack is, in one sentence." }),
    archive: z.string().nullable().meta({
      description: "The pack, every mod in one install, in the newest release.",
    }),
    hub: modsHubPage,
  }),
  mods: z.array(modsEntry).meta({
    description:
      "Every mod offered today, in the order the mod repository ships them. A mod appears once Wargaming has approved its hub page, or shortly before when its archive is already out.",
  }),
});
