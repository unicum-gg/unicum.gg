"use client";

import { Fragment, useState, type ReactNode } from "react";
import { toRoman } from "roman-numerals";
import {
  CaretDownIcon,
  CaretRightIcon,
  CrosshairSimpleIcon,
  DownloadSimpleIcon,
  EyeIcon,
  HandshakeIcon,
  MonitorPlayIcon,
  ShieldIcon,
  SkullIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import {
  gameplayLabel,
  isEventBattle,
  minimapUrl,
  modeLabel,
  RatingMetric,
  ratingColorClass,
} from "@unicum.gg/shared";
import type { Region } from "@unicum.gg/wargaming";
import Link from "@/components/link";
import { mapName } from "@/components/game-name";
import {
  LoadoutShellBox,
  LoadoutSlotBox,
  LoadoutTooltips,
  type LoadoutSlotView,
} from "@/components/players/detail/tanks/loadout-boxes";
import { MinimapImage } from "@/components/maps/minimap-image";
import { TankIcon } from "@/components/tanks/tank-icon";
import { VehicleTypeIcon } from "@/components/tanks/vehicle-type-icon";
import ROUTES from "@/constants/routes";
import { useFormat } from "@/hooks/use-format";
import { useTranslation } from "@/hooks/use-translation";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { BattleDetail } from "./battle-detail";
import { LineupMore, type LineupTank } from "./battle-lineup";
import { PlayerName } from "@/components/entity/player-name";
import type { PlayerIdentity } from "@/components/entity/player-identity";
import type { BattleEconomy, MapOverlay } from "./battle-types";
import { Hint } from "@/components/hint";

const INT = { maximumFractionDigits: 0 } as const;
// The battle's own start, to the minute: two battles in an evening are told
// apart by the time, not the day.
const DATE_PATTERN = "d MMM, HH:mm";

/** What the endpoint hands over, as these cards read it. */
export type PlayerBattleRow = {
  id: string;
  startedAt: string;
  map: string;
  /** The minimap the arena is played on, resolved server-side. */
  mapImage: string | null;
  /** The arena's extent in metres, which places a replay on that image. */
  mapOverlay: MapOverlay | null;
  mapBounds: {
    bottomLeft: { x: number; z: number };
    upperRight: { x: number; z: number };
  } | null;
  gameplay: string | null;
  battleType: number;
  duration: number | null;
  team: number;
  outcome: "win" | "loss" | "draw" | "unknown";
  tank: {
    id: number;
    name: string;
    shortName: string;
    tier: number;
    type: string;
    nation: string;
    tag: string;
    slug: string | null;
    /** An event mode's vehicle, on which nobody has a published record. */
    isEvent: boolean;
  } | null;
  /**
   * Every tank they fought in, when it was more than one (Frontline). `tank`
   * is then only the first, and `own` and `rating` are the whole battle.
   */
  lineup?: LineupTank[];
  /**
   * The optional devices this account had fitted, by slot, as pictures.
   *
   * Absent for almost every row: a loadout exists only where a recording of
   * the battle carried one. A null entry is a slot left free, while an entry
   * with no picture is a slot that WAS filled with something no catalogue
   * here can draw -- different things, and a preview that showed two boxes
   * where three were fitted would misstate the build at a glance.
   */
  devices?: LoadoutSlotView[];
  /** Directives fitted, by slot. Absent when none were. */
  boosters?: LoadoutSlotView[];
  /** Consumables carried, by slot. */
  consumables?: LoadoutSlotView[];
  /** The rounds loaded, named and pictured, with how many of each. */
  shells?: {
    name: string;
    image: string | null;
    count: number;
    premium: boolean;
  }[];
  /** The field modifications carried, in the tree's own order. */
  fieldMods?: LoadoutSlotView[];
  own: {
    damage: number;
    radio: number;
    track: number;
    stun: number;
    blocked: number;
    spotted: number;
    kills: number;
    xp: number;
    deathReason: number;
  };
  rating: Partial<Record<string, number | null>>;
  players: number;
  reporters: number;
  /**
   * What the battle earned this player, when their own client reported it.
   *
   * Null otherwise, which is what decides whether the detailed report tab is
   * offered at all: the results carry an economy for the reporting client
   * alone.
   */
  personal: BattleEconomy | null;
  /**
   * Who fought it, for a list of battles by different players (a vehicle's
   * best battles). The card then leads with the player instead of the
   * vehicle, which every row of such a list shares, and the roster it opens
   * on highlights them. Absent on a player's own list, where both are theirs.
   */
  player?: {
    identity: PlayerIdentity;
    accountId: number;
    /** Where the name leads, when not the profile: a vehicle's page sends it
     * to the player's own page on that vehicle. */
    href?: string;
  };
  /** For a replay of the catalogue: how often it was opened and downloaded. */
  replayStats?: { views: number; downloads: number };
};

/** What `deathReason` says when nobody killed them. Not 0: 0 is a real reason. */
const SURVIVED = -1;

/** How long the battle lasted, as the game shows it: `5:44`. */
function clock(seconds: number | null): string | null {
  if (seconds === null || seconds <= 0) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * One card a battle, newest first.
 *
 * **A card rather than a table row, and the reason is the outcome.** A list of
 * battles is read for its shape before any single figure in it: a bad evening
 * is six red cards, and that has to arrive before the eye picks a column. A
 * table can only say it in one cell, so the reader parses ten rows to learn
 * something a tint says at a glance. The tint is deliberately strong enough to
 * read on a dark ground from across the page, which a 5% wash is not.
 *
 * The map is its own minimap, filling the card's height, with the name over it.
 * A player recognises the ground instantly and reads the name second, which is
 * the opposite of what a text cell offers, and the images are already on the
 * mirror the map pages use.
 *
 * The figures carry icons instead of a header row, in two rows of two. That is
 * what lets the card reflow on a phone without losing which number is which,
 * and it is why there is no `<table>` here: a six-column table at 400px either
 * scrolls sideways or lies.
 */
/**
 * One battle's row: a button that unfolds the battle in place, or, on a list
 * whose rows lead to the battle's page, the same row over the link that does.
 * In that case the row lets clicks through to the link under it, except on the
 * links and tooltips it holds itself.
 */
function RowShell({
  linked,
  expanded,
  onToggle,
  children,
}: {
  linked: boolean;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const layout = "flex w-full items-stretch gap-3 pe-3 ps-0 text-start transition-colors";
  if (linked) {
    return (
      <div
        className={cn(
          layout,
          "pointer-events-none relative group-hover:bg-foreground/5 [&_a]:pointer-events-auto [&_[data-state]]:pointer-events-auto",
        )}
      >
        {children}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-expanded={expanded}
      onClick={onToggle}
      className={cn(layout, "hover:bg-foreground/5")}
    >
      {children}
    </button>
  );
}

export function PlayerBattlesTable({
  region,
  nickname,
  metric,
  accountId,
  battles,
  withVehicle = false,
  battleHref,
}: {
  region: Region;
  /** Whose list this is. Absent on a list of different players' battles,
   * where each row names its own (`player`). */
  nickname?: string;
  metric: RatingMetric;
  /** Whose page this is, so their own row stands out in the roster. */
  accountId?: number;
  battles: PlayerBattleRow[];
  /** Name the vehicle beside a row's `player`. A vehicle's own list leaves it
   * out, since every row shares it; a map's list shares the map instead, and
   * the vehicle is then the half worth reading. */
  withVehicle?: boolean;
  /**
   * Where a row leads, for a list whose rows open the battle's own page rather
   * than unfolding it in place (the replay catalogue). The whole row is then a
   * link a crawler follows and a middle click opens, and the names inside it
   * stay links of their own.
   */
  battleHref?: (battle: PlayerBattleRow) => string;
}) {
  const { t } = useTranslation(
    "components/players/detail/overview/battles",
  );
  const { t: tMaps } = useTranslation("game/maps");
  const { num, date } = useFormat();
  const count = num(INT);
  const when = date(DATE_PATTERN);
  // One at a time. Two open rosters is sixty rows and no longer a list.
  const [open, setOpen] = useState<string | null>(null);

  return (
    <TooltipProvider delayDuration={150}>
    <ul className="divide-border/40 divide-y">
      {battles.map((battle) => {
        const assisted = battle.own.radio + battle.own.track + battle.own.stun;
        const survived = battle.own.deathReason === SURVIVED;
        const rating = battle.rating[metric];
        const title = mapName(battle.map, battle.map, tMaps);
        const mode = modeLabel(battle.battleType);
        // Not beside Onslaught, where `comp7` is the mode saying itself twice,
        // nor beside an event, whose arena only declares a placeholder.
        const play =
          mode === null ||
          battle.gameplay === "comp7" ||
          isEventBattle(battle.battleType)
            ? null
            : gameplayLabel(battle.gameplay);
        const length = clock(battle.duration);
        // A battle is one row on a player's own list, but a list of several
        // players' battles can hold the same battle twice, once per player.
        const rowKey = battle.player
          ? `${battle.id}-${battle.player.accountId}`
          : battle.id;
        const href = battleHref?.(battle);
        const expanded = !href && open === rowKey;
        return (
          <li
            key={rowKey}
            className={cn(
              battle.outcome === "win" && "bg-emerald-500/10",
              battle.outcome === "loss" && "bg-red-500/10",
              battle.outcome === "draw" && "bg-muted/40",
              href && "group relative",
            )}
          >
          {/* A link under the row rather than around it: the player's name and
              the vehicle inside are links too, and a link cannot hold another. */}
          {href ? (
            <Link href={href} aria-label={title} className="absolute inset-0" />
          ) : null}
          <RowShell
            linked={Boolean(href)}
            expanded={expanded}
            onToggle={() => setOpen(expanded ? null : rowKey)}
          >
            {/* The result as a full-height rail: it reads straight down the
                list, and it costs no column. */}
            <span
              aria-hidden
              className={cn(
                "w-1 shrink-0",
                battle.outcome === "win" && "bg-emerald-500",
                battle.outcome === "loss" && "bg-red-500",
                (battle.outcome === "draw" || battle.outcome === "unknown") &&
                  "bg-muted-foreground/40",
              )}
            />

            {/* The map, with its own name over it. The gradient is what keeps
                the name legible over ground that is pale in one corner and
                dark in the next. */}
            <span className="relative my-2 h-14 w-28 shrink-0 overflow-hidden rounded sm:w-36">
              <MinimapImage
                // The catalogue's answer when it has one: an Onslaught night
                // arena ships a daylight image under its own name, so deriving
                // the url from the id drew the wrong map.
                src={battle.mapImage ?? minimapUrl(battle.map)}
                arenaId={battle.map}
                alt={title}
                sizes="144px"
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <span className="absolute inset-x-1.5 bottom-1 flex items-end justify-between gap-1">
                <span className="truncate text-xs font-medium text-white drop-shadow">
                  {title}
                </span>
                {length ? (
                  <span className="shrink-0 text-[10px] text-white/70 tabular-nums">
                    {length}
                  </span>
                ) : null}
              </span>
            </span>

            <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-2">
              <span className="flex min-w-0 items-center gap-1.5">
                {battle.player ? (
                  <>
                    <PlayerName
                      region={region}
                      player={battle.player.identity}
                      href={battle.player.href}
                    />
                    {withVehicle && battle.tank ? (
                      <span className="text-fd-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
                        <span className="shrink-0">{toRoman(battle.tank.tier)}</span>
                        <TankIcon
                          region={region}
                          tag={battle.tank.tag}
                          type={battle.tank.type}
                          nation={battle.tank.nation}
                          className="h-3 w-auto shrink-0 object-contain"
                        />
                        {battle.tank.slug ? (
                          <Link
                            href={
                              battle.tank.isEvent
                                ? ROUTES.TANK(region, battle.tank.slug)
                                : ROUTES.PLAYER_TANK(
                                    region,
                                    battle.player.identity.nickname,
                                    battle.tank.slug,
                                  )
                            }
                            className="truncate hover:underline"
                          >
                            {battle.tank.shortName || battle.tank.name}
                          </Link>
                        ) : (
                          <span className="truncate">
                            {battle.tank.shortName || battle.tank.name}
                          </span>
                        )}
                        <LineupMore
                          region={region}
                          lineup={battle.lineup}
                          t={t}
                          count={count}
                        />
                      </span>
                    ) : null}
                  </>
                ) : battle.tank ? (
                  <>
                    <VehicleTypeIcon type={battle.tank.type} />
                    <span className="text-fd-muted-foreground text-xs">
                      {toRoman(battle.tank.tier)}
                    </span>
                    <TankIcon
                      region={region}
                      tag={battle.tank.tag}
                      type={battle.tank.type}
                      nation={battle.tank.nation}
                      className="h-3.5 w-auto shrink-0 object-contain"
                    />
                    {battle.tank.slug && nickname ? (
                      <Link
                        // This player on this vehicle, like the profile's other
                        // vehicle lists: the row is one battle of their record.
                        // An event vehicle has no record, so the vehicle itself.
                        href={
                          battle.tank.isEvent
                            ? ROUTES.TANK(region, battle.tank.slug)
                            : ROUTES.PLAYER_TANK(region, nickname, battle.tank.slug)
                        }
                        className="truncate font-medium hover:underline"
                      >
                        {battle.tank.shortName || battle.tank.name}
                      </Link>
                    ) : (
                      <span className="truncate font-medium">
                        {battle.tank.shortName || battle.tank.name}
                      </span>
                    )}
                    <LineupMore
                      region={region}
                      lineup={battle.lineup}
                      t={t}
                      count={count}
                    />
                    {survived ? null : (
                      <SkullIcon
                        className="text-muted-foreground size-3.5 shrink-0"
                        weight="fill"
                        aria-label={t("died")}
                      />
                    )}
                  </>
                ) : (
                  <span className="text-muted-foreground truncate">
                    {t("unknown-vehicle")}
                  </span>
                )}
              </span>
              <span className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
                {/* Which queue it came from, and what the teams were doing in
                    it. Two independent facts: a random battle is Standard,
                    Encounter or Assault depending on the arena, and the card
                    said neither. Unnamed modes show nothing rather than a
                    number, which would be the site showing its plumbing. */}
                {mode ? (
                  <span className="text-foreground font-medium">{mode}</span>
                ) : null}
                {play ? <span>{play}</span> : null}
                <span>{when.format(battle.startedAt)}</span>
                <span className="inline-flex items-center gap-1">
                  <UsersThreeIcon className="size-3" weight="fill" />
                  {battle.players}
                </span>
                {/* Nobody else publishes this, and it is the honest answer to
                    "where did this row come from". Only worth a word when more
                    than one client saw it. */}
                {battle.reporters > 1 ? (
                  <span>{t("seen-by", { count: battle.reporters })}</span>
                ) : null}
              </span>
            </span>

            {/*
              To the RIGHT, on two rows, as its own column between the text and
              the figures.

              It sat on the first line for a while, which crowded the tank's
              name with ten boxes that say nothing about which tank it is, and
              then on the second, which buried it on the left among the dates.
              It belongs to neither: it is a third thing about the battle, and
              a column of its own is what lets it be read without competing
              with either. Two rows because ten boxes in one make a strip
              nearly as wide as the name beside it; split by what they are --
              what was bolted on above, what was carried below -- they stay a
              glance.

              Hidden below `lg`, like the figures beside it would be if they
              could: at that width the row is already choosing between the map,
              the name and the numbers, and a preview is the first thing to go.
            */}
            {battle.devices?.length ||
            battle.consumables?.length ||
            battle.shells?.length ||
            battle.fieldMods?.length ? (
              <LoadoutTooltips>
                <span className="hidden shrink-0 flex-col items-end gap-1 self-center lg:flex">
                  {/* Bolted on the tank: devices, directives and the field
                      modifications, which belong with them rather than with
                      what the tank carries. */}
                  <span className="flex items-center gap-3">
                    <SlotRow slots={battle.devices} />
                    <SlotRow slots={battle.boosters} />
                    <SlotRow slots={battle.fieldMods} />
                  </span>
                  <span className="flex items-center gap-3">
                    <SlotRow slots={battle.consumables} />
                    {battle.shells?.length ? (
                      <span className="flex items-center gap-1">
                        {battle.shells.map((shell, at) => (
                          <LoadoutShellBox
                            key={at}
                            shell={{ ...shell, kind: shell.name }}
                            size={PREVIEW}
                          />
                        ))}
                      </span>
                    ) : null}
                  </span>
                </span>
              </LoadoutTooltips>
            ) : null}

            {/* Two rows of two rather than one row of four: it halves the width
                the figures need, which is what makes room for the map on a
                narrow screen. */}
            <span className="grid shrink-0 grid-cols-2 items-center gap-x-3 gap-y-0.5 self-center sm:gap-x-5">
              <Figure
                icon={<CrosshairSimpleIcon className="size-3.5" weight="bold" />}
                label={t("column.damage")}
                value={count.format(battle.own.damage)}
              />
              <Figure
                icon={<HandshakeIcon className="size-3.5" weight="fill" />}
                label={t("column.assisted")}
                value={count.format(assisted)}
                muted
              />
              <Figure
                icon={<ShieldIcon className="size-3.5" weight="fill" />}
                label={t("column.blocked")}
                value={count.format(battle.own.blocked)}
                muted
              />
              <Figure
                icon={<EyeIcon className="size-3.5" weight="fill" />}
                label={t("column.spotted")}
                value={String(battle.own.spotted)}
                muted
              />
            </span>

            {/* A replay's audience, in a column of its own and of a fixed width
                so it lines up down the whole list: how often it was opened and
                downloaded, which the catalogue can also be ranked by. */}
            {battle.replayStats ? (
              <span className="flex w-14 shrink-0 flex-col items-end gap-y-0.5 self-center">
                <Figure
                  icon={<MonitorPlayIcon className="size-3.5" weight="fill" />}
                  label={t("replay-views", { count: battle.replayStats.views })}
                  value={count.format(battle.replayStats.views)}
                  muted
                />
                <Figure
                  icon={<DownloadSimpleIcon className="size-3.5" weight="bold" />}
                  label={t("replay-downloads", { count: battle.replayStats.downloads })}
                  value={count.format(battle.replayStats.downloads)}
                  muted
                />
              </span>
            ) : null}

            {/* The one number that says whether the battle was any good, in the
                bands the site uses everywhere else. A dash rather than a zero
                for a vehicle the expected values do not carry. */}
            <span className="flex w-16 shrink-0 items-center justify-end self-center">
              {typeof rating === "number" ? (
                <Hint content={t("rating-title", { metric: metric.toUpperCase() })}>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-sm font-semibold tabular-nums",
                      "bg-foreground/5",
                      ratingColorClass(metric, rating),
                    )}
                  >
                    {count.format(rating)}
                  </span>
                </Hint>
              ) : (
                <span className="text-muted-foreground">&mdash;</span>
              )}
            </span>

            {href ? (
              <CaretRightIcon
                aria-hidden
                className="text-muted-foreground size-4 shrink-0 self-center"
              />
            ) : (
              <CaretDownIcon
                aria-hidden
                className={cn(
                  "text-muted-foreground size-4 shrink-0 self-center transition-transform",
                  expanded && "rotate-180",
                )}
              />
            )}
          </RowShell>

          {/* Fetched only once opened: a roster is thirty rows and most cards
              are never opened. */}
          {expanded ? (
            <BattleDetail
              region={region}
              battleId={battle.id}
              startedAt={battle.startedAt}
              duration={battle.duration}
              personal={battle.personal}
              arenaId={battle.map}
              mapImage={battle.mapImage}
              mapBounds={battle.mapBounds}
              mapOverlay={battle.mapOverlay}
              metric={metric}
              highlightAccount={battle.player?.accountId ?? accountId}
            />
          ) : null}
          </li>
        );
      })}
    </ul>
    </TooltipProvider>
  );
}

/**
 * One figure with its icon, which is what replaces a column heading.
 *
 * The icon carries no meaning on its own, so the tooltip is the label rather
 * than a nicety. A `title` attribute was doing this job and doing it badly:
 * a second of hover, the browser's own styling, and nothing at all on a
 * touch screen.
 */
function Figure({
  icon,
  label,
  value,
  muted,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "inline-flex items-center justify-end gap-1 text-sm tabular-nums",
            muted ? "text-muted-foreground" : "font-medium",
          )}
        >
          <span aria-hidden className="opacity-50">
            {icon}
          </span>
          {value}
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** The edge of a preview box, small enough to sit on one line of a row. */
const PREVIEW = 20;

/**
 * One group of slots, or nothing.
 *
 * Through the garage's own box, not a square of this file's own. There was one
 * here for a while and it drifted within the hour: it lost the grade badge
 * that tells a Bounty device from an ordinary one, and the category dots, so
 * the same device looked like two different things on two pages. The reason to
 * share the component is exactly that, and it is why this file now has none.
 */
function SlotRow({ slots }: { slots?: LoadoutSlotView[] }) {
  if (!slots?.length) return null;
  return (
    <span className="flex items-center gap-1">
      {slots.map((slot, at) => (
        <LoadoutSlotBox key={at} slot={slot} size={PREVIEW} />
      ))}
    </span>
  );
}

