import type { SlashCommandStringOption } from "discord.js";
import { Region, REGION_LABEL, REGIONS } from "@unicum.gg/wargaming";
import { en, localized } from "./localizations.js";

/**
 * The `region` option every lookup command carries, EU by default. One builder
 * for all four, so its wording and its translations cannot drift apart.
 */
export function regionOption(o: SlashCommandStringOption) {
  return o
    .setName("region")
    .setDescription(en("region.description"))
    .setDescriptionLocalizations(localized("region.description"))
    .addChoices(
      ...REGIONS.map((r) =>
        r === Region.EU
          ? {
              name: en("region.default", { region: REGION_LABEL[r] }),
              name_localizations: localized("region.default", {
                region: REGION_LABEL[r],
              }),
              value: r,
            }
          : { name: REGION_LABEL[r], value: r },
      ),
    );
}
