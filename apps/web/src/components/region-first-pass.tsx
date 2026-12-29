import { Info } from "lucide-react";
import type { Region } from "@unicum.gg/wargaming";
import { regionIsOnFirstPass } from "@unicum.gg/shared";
import Link from "@/components/link";
import { Interpolate } from "@/components/interpolate";
import ROUTES from "@/constants/routes";
import { numberFormat } from "@/lib/format";
import { getTranslation } from "@/lib/translations.server";
import { unicum } from "@/services/sdk";

/**
 * The strip a realm wears while its player base is still on its first pass.
 *
 * It exists because a page that resolves says nothing about how much is behind
 * it, and China is where that stopped being a detail: every section answers,
 * every board renders, and 4% of the accounts hold a career record against 96%
 * on Europe. A reader has no way to tell that from a quiet evening, so the
 * columns read as zeroes rather than as absences, which is the one thing this
 * project does not do anywhere else (`recentColumn` withholds a 30-day figure
 * past 30 days idle, the activity panel publishes `observed` beside its rate,
 * the marks board publishes `measured` against `tracked`). Saying it on the
 * page is the same rule, one level up: the realm itself is the measurement
 * that is incomplete.
 *
 * **Rendered from the realm's layout, so no section can be forgotten.** It is
 * the thing a notice scoped page by page always loses: a section added next
 * month inherits it instead of needing to remember it. Which also means it
 * shows on `/cn/tanks`, and that is correct rather than tolerated: a vehicle's
 * win rate and player count on a realm are read from that realm's own
 * snapshots, so a thin player base is exactly what a reader of that page needs
 * told. What it must NOT claim is that the realm is thin generally, since its
 * catalogue and its maps are the same game's and complete, so the copy is
 * about the player figures and never about the site.
 *
 * Renders nothing on a realm that is not on a first pass, and makes no call
 * there either, which is what keeps it off the three busy realms entirely.
 */
export async function RegionFirstPassNotice({
  region,
  locale,
}: {
  region: Region;
  locale: string;
}) {
  if (!regionIsOnFirstPass(region)) return null;

  const { t } = await getTranslation("components/region-first-pass", locale);

  // Read through the API like the rest of the front, and tolerantly: the
  // endpoint never recomputes and answers null until the materialized row
  // carries the figure, and a failure here must cost the number rather than
  // every page of the realm. The sentence stands without it.
  const coverage = await unicum
    .region(region)
    .players.coverage()
    .catch((error: unknown) => {
      // Said out loud rather than swallowed, which `SiteChrome` learned the
      // same way about the glossary. A silent catch here is indistinguishable
      // from a realm that has simply not been measured yet, and the two want
      // opposite responses: one is the designed state, the other is a broken
      // base URL. It cost an hour of reading an empty notice as correct
      // because `UNICUM_API_URL` was unset locally and the call was leaving
      // for another port entirely.
      console.warn(`[region-first-pass] ${region} coverage unavailable:`, error);
      return null;
    });

  const share =
    coverage?.held && coverage.withCareer !== null
      ? coverage.withCareer / coverage.held
      : null;

  // `pt-4` rather than a symmetric `py`, and it is the seasonal garland that
  // decides it: `SiteHeader` hangs one from its bottom border at
  // `bottom: -14px` over a 13px height, so it occupies the first 14 pixels of
  // whatever follows the header. Every other page clears it on the margin of
  // its own heading; this strip is flush against the header by construction,
  // so without the padding the bulbs cross the first line of text, which was
  // unreadable. Four pixels of asymmetry nobody can see, against a notice
  // nobody can read.
  return (
    <div className="border-b border-fd-border bg-brand/[0.07] text-foreground">
      <div className="mx-auto w-full max-w-7xl">
        <div className="flex items-start gap-2.5 px-4 pt-4 pb-2.5 text-xs">
          <Info
            aria-hidden
            className="mt-px size-3.5 shrink-0 text-brand-strong"
          />
          <p className="min-w-0 text-muted-foreground">
            <span className="font-medium text-foreground">
              {share === null
                ? t("headline-unmeasured")
                : t("headline", {
                    share: numberFormat(locale, {
                      style: "percent",
                      maximumFractionDigits: 1,
                    }).format(share),
                  })}
            </span>{" "}
            <Interpolate
              template={t("body")}
              values={{
                coverage: (
                  <Link
                    href={ROUTES.COVERAGE(region)}
                    prefetch="intent"
                    className="font-medium text-brand-strong underline-offset-2 hover:underline"
                  >
                    {t("coverage-link")}
                  </Link>
                ),
              }}
            />
          </p>
        </div>
      </div>
    </div>
  );
}
