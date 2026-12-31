import { numberFormat } from "@/lib/format";
import { Interpolate } from "@/components/interpolate";
import { LocalDate } from "@/components/local-date";
import { DateShape } from "@/lib/date-shapes";
import {
  StreamersBoard,
  type StreamersRow,
} from "@/components/players/list/streamers/board";
import {
  Panel,
  PanelContent,
  PanelHeader,
  PanelSeparator,
  PanelTitle,
} from "@/components/panel";
import { buildSafe, unicum } from "@/services/sdk";
import { getTranslation } from "@/lib/translations.server";
import { Region, REGION_EMOJI, REGION_LABEL } from "@unicum.gg/wargaming";

/**
 * Shared body for the streamers board: `/players/streamers` (the EU shortcut)
 * and `/{region}/players/streamers`. ISR-cached; who is live is drawn by the
 * player name's own LIVE badge, which follows the live channel on the client.
 */
export async function StreamersLandingView({
  region,
  locale,
}: {
  region: Region;
  locale: string;
}) {
  const { t } = await getTranslation("components/players/list/streamers/view", locale);
  const {
    results,
    stats_days: days,
    viewers_since: since,
    viewers_window_full: windowFull,
  } = await buildSafe(() => unicum.region(region).players.streamers(), {
    results: [],
    stats_days: 7,
    viewers_since: null as Date | null,
    viewers_window_full: false,
  });
  const rows = results as unknown as StreamersRow[];
  const num = numberFormat(locale);
  const verified = rows.filter((r) => r.twitch_verified).length;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <Panel>
        <PanelContent className="relative px-4 py-12 text-center">
          <div className="mb-2 text-sm uppercase tracking-wide text-fd-muted-foreground">
            {REGION_EMOJI[region]} {REGION_LABEL[region]}
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-5xl">
            <Interpolate
              template={t("heading")}
              wrap={{ accent: (text) => <span className="text-brand">{text}</span> }}
            />
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-fd-muted-foreground">
            {t("intro", { region: REGION_LABEL[region] })}
          </p>
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>{t("board", { count: num.format(rows.length) })}</PanelTitle>
        </PanelHeader>
        <PanelContent className="p-0">
          <StreamersBoard region={region} rows={rows} />
        </PanelContent>
      </Panel>

      <PanelSeparator />

      <Panel>
        <PanelHeader>
          <PanelTitle>{t("coverage.title")}</PanelTitle>
        </PanelHeader>
        <PanelContent className="space-y-3 text-sm text-fd-muted-foreground">
          <p>
            {t("coverage.body", {
              count: num.format(rows.length),
              verified: num.format(verified),
            })}
          </p>
          <p>{t("coverage.followers")}</p>
          <p>
            {windowFull ? (
              t("coverage.viewers-steady", { days: num.format(days) })
            ) : since ? (
              <Interpolate
                template={t("coverage.viewers", { days: num.format(days) })}
                values={{ since: <LocalDate date={since} shape={DateShape.Day} /> }}
              />
            ) : (
              t("coverage.viewers-none", { days: num.format(days) })
            )}
          </p>
        </PanelContent>
      </Panel>
    </div>
  );
}
