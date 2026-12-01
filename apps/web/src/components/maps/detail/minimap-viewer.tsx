"use client";


import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  BASE_CAPTURE_RADIUS_M,
  type MapDetail,
} from "@unicum.gg/shared";
import { MapCommonTestBadge } from "@/components/maps/common-test-badge";
import {
  ClockCounterClockwiseIcon,
  GridFourIcon,
  LightningIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Group, Mark } from "@/components/tanks/detail/viewer/control-group";
import { SegmentedControl } from "@/components/segmented-control";
import { GlossaryLabel } from "@/components/glossary/label";
import { MinimapImage } from "@/components/maps/minimap-image";
import { MinimapLayers } from "@/components/maps/detail/minimap-layers";
import { axisCells, MinimapGrid } from "@/components/maps/detail/minimap-grid";
import {
  BASE,
  CONTROL_POINT,
  Overlay,
  poiKindOf,
  poiUrl,
  spawnUrl,
} from "@/components/maps/detail/minimap-overlay";
import {
  GuideLegend,
  GuideOverlay,
  GuideToggle,
  type GuideState,
  type GuideView,
} from "@/components/maps/detail/minimap-guide";
import { buildViews, teamSide } from "@/components/maps/detail/views";
import { useTranslation } from "@/hooks/use-translation";

export function MinimapViewer({
  detail,
  guideState,
  guide,
  guideAvailable,
  onActiveViewChange,
}: {
  detail: MapDetail;
  /** The positioning guide, held by the page so its ranking can sit beside the map. */
  guideState: GuideState;
  guide: GuideView;
  /** Whether the selected view's mode holds recorded battles on this map. */
  guideAvailable: boolean;
  /** Reports the selected view's key (mode or "onslaught") so the page can sync
   * its stats sidebar to the active battle context. */
  onActiveViewChange?: (key: string) => void;
}) {
  const { t: tCopy } = useTranslation("components/maps/detail/minimap-viewer");
  const { t } = useTranslation("components/maps/detail/minimap-viewer");
  const { t: tGame } = useTranslation("game/vocabulary");
  const views = buildViews(detail, tGame);
  const [viewIndex, setViewIndex] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  // Random events are not a mode: they may fire during a random battle,
  // whichever one is being played, so they overlay the selected view rather than
  // replacing it. `showAfter` picks which half to draw, the danger area the game
  // marks beforehand or the ground it leaves behind.
  const [showEvents, setShowEvents] = useState(false);
  const [showAfter, setShowAfter] = useState(false);
  // A handful of maps draw only the aftermath, with no danger area marked, so
  // there is no before to switch back to: the layer opens on the aftermath and
  // the toggle stays hidden.
  const hasZones = detail.randomEvents.some((e) => e.zoneUrls.length > 0);
  const afterOnly = showAfter || !hasZones;
  const view = views[viewIndex];

  // The selected view lives in the URL (?view=onslaught) so a view is
  // shareable/bookmarkable and a link from the Onslaught gallery tab lands
  // straight on it. The first view (index 0) is the default and stays out of the
  // URL. Read via window.location to keep the page statically prerenderable.
  /* eslint-disable react-hooks/set-state-in-effect -- one-shot hydration from the URL on mount */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const key = params.get("view");
    if (key) {
      const idx = views.findIndex((v) => v.key === key);
      if (idx > 0) setViewIndex(idx);
    }
    // `?events=zones` / `?events=after` so a map can be linked with the layer
    // already on, which is the state worth sharing ("look at it after").
    const events = params.get("events");
    if (events === "zones" || events === "after") {
      setShowEvents(true);
      setShowAfter(events === "after");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount only
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const skipViewWriteback = useRef(true);
  useEffect(() => {
    if (skipViewWriteback.current) {
      skipViewWriteback.current = false;
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const key = views[viewIndex]?.key;
    if (key && viewIndex > 0) params.set("view", key);
    else params.delete("view");
    // Only when the layer is actually drawn, and naming the half actually drawn:
    // the URL describes what is on screen. A map with no events, or the
    // Onslaught view, draws none, and a map with no zone art opens on the
    // aftermath whatever `showAfter` says.
    const drawn =
      showEvents &&
      !views[viewIndex]?.onslaught &&
      detail.randomEvents.length > 0;
    if (drawn) params.set("events", showAfter || !hasZones ? "after" : "zones");
    else params.delete("events");
    const qs = params.toString();
    window.history.replaceState(
      null,
      "",
      // The hash is kept, as the shared param store keeps it: it can be
      // carrying something else entirely, such as `#settings/billing`.
      `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- views is stable per map
  }, [viewIndex, showEvents, showAfter]);

  const activeKey = view?.key;
  useEffect(() => {
    if (activeKey) onActiveViewChange?.(activeKey);
  }, [activeKey, onActiveViewChange]);
  const width = view?.widthMeters ?? detail.widthMeters;
  const height = view?.heightMeters ?? detail.heightMeters;
  // The 100 m capture circle as a percentage of the play area's own metres, so
  // it scales 1:1 with the minimap on every view (Onslaught's is reduced).
  const diameter = 2 * BASE_CAPTURE_RADIUS_M;
  const capX = (diameter / width) * 100;
  const capY = (diameter / height) * 100;
  const maxDim = Math.max(width, height);
  const gridCols = axisCells(width, maxDim);
  const gridRows = axisCells(height, maxDim);
  // Event/arcade maps have no arena_def dimensions, so a metric grid can't be
  // drawn (the cell counts would be NaN); hide the toggle entirely for them.
  const hasGrid = width > 0 && height > 0;
  const hasBases =
    (view?.bases.team1.length ?? 0) + (view?.bases.team2.length ?? 0) > 0;
  // One legend entry per kind of point the view places, read through the same
  // fallback the overlay draws with, so the legend never names a kind the map
  // does not show, nor leaves a drawn marker unnamed.
  const poiKinds = [...new Set((view?.pois ?? []).map((p) => poiKindOf(p.type)))];
  // A team is named only where the view places something of its own, a base or
  // a spawn: an event arena whose client definition declares neither (Black
  // Signal's, where the server places everything at battle time) would otherwise
  // show two teams that mark nothing.
  const spawnTeams = ([1, 2] as const).filter(
    (n) =>
      (view?.spawns[`team${n}`].length ?? 0) +
        (view?.bases[`team${n}`].length ?? 0) >
      0,
  );
  // Onslaught is played on its own reduced area and runs no events, so the
  // toggle only exists on the random-battle views.
  const canShowEvents = detail.randomEvents.length > 0 && !view?.onslaught;
  const eventsOn = canShowEvents && showEvents;
  // Only the events that actually draw something in the half on screen, so the
  // legend below names what is drawn rather than every event on the map.
  const drawnEvents = eventsOn
    ? detail.randomEvents.filter(
        (e) => (afterOnly ? e.afterUrls : e.zoneUrls).length > 0,
      )
    : [];
  const eventLayers = drawnEvents.flatMap((e) =>
    afterOnly ? e.afterUrls : e.zoneUrls,
  );
  return (
    <div className="flex flex-col">
      {/* The vehicle viewer's band, reused: the views in one box, the layers
          in another, so a reader sees which buttons change the picture and
          which draw over it. */}
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4 pb-3">
        {views.length > 1 && (
          <SegmentedControl
            active={view?.key ?? ""}
            onSelect={(key) => setViewIndex(views.findIndex((v) => v.key === key))}
            segments={views.map((v) => ({
              id: v.key,
              label: v.label,
              icon: v.variant && v.commonTest ? <MapCommonTestBadge /> : undefined,
            }))}
          />
        )}
        <Group>
          <GuideToggle state={guideState} available={guideAvailable} />
          {guideAvailable && <GuideLegend state={guideState} guide={guide} />}
          {canShowEvents && (
            <Mark
              on={eventsOn}
              onClick={() => setShowEvents((s) => !s)}
              says={t("random-events")}
            >
              <LightningIcon className="size-4" weight={eventsOn ? "fill" : "regular"} />
            </Mark>
          )}
          {eventsOn && hasZones && (
            <Mark
              on={showAfter}
              onClick={() => setShowAfter((s) => !s)}
              says={t("after-the-event")}
            >
              <ClockCounterClockwiseIcon className="size-4" />
            </Mark>
          )}
          {hasGrid && (
            <Mark
              on={showGrid}
              onClick={() => setShowGrid((s) => !s)}
              says={t("grid")}
            >
              <GridFourIcon className="size-4" />
            </Mark>
          )}
        </Group>
      </div>

      {/* The minimap is square and its column now runs the width the sidebar
          leaves, so at full width it stood taller than the window and the
          bottom of the map was always off screen. It is capped so the toolbar
          and the whole map fit under the sticky header, and the band either
          side takes the page's hatching, the way the site fills any space a
          cell does not use. The square itself never changes shape: every
          marker over it is placed in percentages of it. */}
      <div className="diagonal-pattern border-y border-fd-border">
        <div className="relative mx-auto aspect-square w-full max-w-[min(calc(100dvh_-_12rem),44rem)] overflow-hidden bg-fd-muted">
          <MinimapImage
            key={view?.minimapUrl ?? detail.minimapUrl}
            src={view?.minimapUrl ?? detail.minimapUrl}
            arenaId={view?.arenaId ?? detail.arenaId}
            commonTest={view?.commonTest ?? detail.commonTest}
            alt={`${detail.name} minimap`}
            sizes="(max-width: 1024px) 100vw, 640px"
            priority
            emptyLabel={detail.retired ? t("no-minimap") : undefined}
          >
            {eventLayers.length > 0 && (
              <MinimapLayers urls={eventLayers} />
            )}
            {showGrid && hasGrid && <MinimapGrid cols={gridCols} rows={gridRows} />}
            {view && (
              <Overlay
                geometry={view}
                capX={capX}
                capY={capY}
                mapWidth={width}
                mapHeight={height}
              />
            )}
          </MinimapImage>
          <GuideOverlay state={guideState} guide={guide} />
        </div>
      </div>

      {view &&
        (hasBases ||
          spawnTeams.length > 0 ||
          view.controlPoint ||
          poiKinds.length > 0 ||
          eventsOn) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4 text-sm text-fd-muted-foreground">
          {hasBases && (
            <span className="flex items-center gap-2">
              <Image src={BASE.team1} alt="" width={28} height={28} />
              <Image src={BASE.team2} alt="" width={28} height={28} />
              {tCopy("base")}</span>
          )}
          {/* Named per team, with the side each starts from. "Team 1" is the
              game's own numbering and means nothing on its own: a player knows
              they spawned at the bottom of the minimap, not that they were
              team 1. The side is read off the geometry already drawn above, so
              the legend cannot disagree with the markers. */}
          {spawnTeams.map((n) => (
            <span key={n} className="flex items-center gap-2">
              <Image src={spawnUrl(`team${n}`, 0)} alt="" width={26} height={26} />
              {tCopy("team", { n })}
              {teamSide(view, n, tGame) ? ` · ${teamSide(view, n, tGame)}` : ""}
            </span>
          ))}
          {view.controlPoint && (
            <span className="flex items-center gap-2">
              <Image src={CONTROL_POINT} alt="" width={28} height={28} />
              {tCopy("control-point")}</span>
          )}
          {poiKinds.map((kind) => (
            <span key={kind} className="flex items-center gap-2">
              <Image src={poiUrl(kind)} alt="" width={28} height={28} />
              <GlossaryLabel>{tGame(`map-poi.${kind}`)}</GlossaryLabel>
            </span>
          ))}
          {eventsOn && (
            <span className="flex items-center gap-2">
              {!afterOnly && (
                <span
                  aria-hidden
                  className="size-3.5 rounded-xs bg-[#e8955a]"
                />
              )}
              {afterOnly ? t("after") : t("danger-zone")}{" "}
              {drawnEvents.map((e) => e.name).join(", ")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
