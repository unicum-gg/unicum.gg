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
import { REGION_LABEL, type Region } from "@unicum.gg/wargaming";
import Link from "@/components/link";
import { mapName } from "@/components/game-name";
import type { LoadoutSlotView } from "@/components/players/detail/tanks/loadout-boxes";
import {
  BattleRowLoadout,
  type BattleRowLoadoutShell,
  type RowSetups,
} from "@/components/players/detail/overview/battle-row-loadout";
import { BattleThumbnail } from "@/components/players/detail/overview/battle-thumbnail";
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
  /**
   * Which server the battle was fought on, when the list holds more than one.
   *
   * The replay catalogue is read across every realm at once, so a row has to
   * carry its own: the battle's page, its vehicle, its map and its player all
   * live under that realm, and a link built from the list's region would send
   * a reader to a Chinese battle's id on the European server. Absent on every
   * list that is already one realm's, where the prop stands.
   */
  region?: Region;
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
  /** Both equipment setups and which was played, when there were two. */
  deviceSetups?: RowSetups<{ devices: LoadoutSlotView[]; boosters: LoadoutSlotView[] }>;
  /** Both ammunition setups and which was played, when there were two. */
  ammoSetups?: RowSetups<{ consumables: LoadoutSlotView[]; shells: BattleRowLoadoutShell[] }>;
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
    <ul className="divide-border divide-y">
      {battles.map((battle) => {
        // The row's own realm where it names one, the list's otherwise: a
        // pooled catalogue mixes four, a player's own list is one.
        const rowRegion = battle.region ?? region;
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

            {/* Everything but the rail, which has to run the row's full height
                whether the row sits on one line or two. Below `md` the figures
                wrap onto a line of their own under the map and the name: on a
                phone, one line asked the name to fit between a 112px map and
                some 250px of figures, and it got nothing. */}
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
            {/* The map as the ground and the vehicle on it. */}
            <BattleThumbnail
              region={rowRegion}
              mapImage={battle.mapImage ?? minimapUrl(battle.map)}
              arenaId={battle.map}
              title={title}
              length={length ?? null}
              tank={battle.tank}
            />

            <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-2">
              <span
                className={cn(
                  "flex min-w-0 items-center gap-1.5",
                  // A player and their vehicle are two things, so on a narrow
                  // row the vehicle goes under the name rather than both being
                  // cut to their first letter. A vehicle alone is one thing in
                  // five pieces, which must not break apart.
                  battle.player && "flex-wrap gap-y-0.5 md:flex-nowrap",
                )}
              >
                {battle.player ? (
                  <>
                    <PlayerName
                      region={rowRegion}
                      player={battle.player.identity}
                      href={battle.player.href}
                    />
                    {withVehicle && battle.tank ? (
                      <span className="text-fd-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
                        <span className="shrink-0">{toRoman(battle.tank.tier)}</span>
                        <TankIcon
                          region={rowRegion}
                          tag={battle.tank.tag}
                          type={battle.tank.type}
                          nation={battle.tank.nation}
                          className="h-3 w-auto shrink-0 object-contain"
                        />
                        {battle.tank.slug ? (
                          <Link
                            href={
                              battle.tank.isEvent
                                ? ROUTES.TANK(rowRegion, battle.tank.slug)
                                : ROUTES.PLAYER_TANK(
                                    rowRegion,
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
                          region={rowRegion}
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
                      region={rowRegion}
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
                            ? ROUTES.TANK(rowRegion, battle.tank.slug)
                            : ROUTES.PLAYER_TANK(rowRegion, nickname, battle.tank.slug)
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
                      region={rowRegion}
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
                {/* Which server it was played on, where the list holds more
                    than one. A reader browsing the pooled replay catalogue had
                    to open a battle to find out, and the realm decides who the
                    player is and which catalogue the tank comes from, so it is
                    a fact about the row rather than a decoration. Absent on a
                    list that is already one server's, where it would be the
                    same word on every line. */}
                {battle.region ? (
                  <span className="border-border rounded-xs border px-1 py-px text-[10px] font-medium tracking-wide uppercase">
                    {REGION_LABEL[battle.region]}
                  </span>
                ) : null}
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
              A line of its own at the bottom of the row, after the figures
              (one step past their `order-last`): a column per kind of item,
              read down the list, which is five columns and about 430 pixels
              that would leave the name little beside them. Only from `xl`
              does the row have room to carry it beside the name, between the
              text and the figures.

              It sat on the first line for a while, which crowded the tank's
              name with boxes that say nothing about which tank it is, and then
              among the dates, which buried it. It is a third thing about the
              battle, and a place of its own is what lets it be read without
              competing with either.
            */}
            {battle.devices?.length ||
            battle.consumables?.length ||
            battle.shells?.length ||
            battle.fieldMods?.length ? (
              <BattleRowLoadout
                devices={battle.devices}
                boosters={battle.boosters}
                fieldMods={battle.fieldMods}
                consumables={battle.consumables}
                shells={battle.shells}
                deviceSetups={battle.deviceSetups}
                ammoSetups={battle.ammoSetups}
                className="order-[10000] shrink-0 basis-full pb-2.5 xl:order-none xl:basis-auto xl:self-center xl:pb-0"
              />
            ) : null}

            {/* The figures, and a replay's audience beside them. Last and full
                width below `md`, a strip of their own under the header, spread
                evenly so they read as one row of four rather than a cluster on
                the left; in place from `md` up, where the row has room for them
                beside the name. `order-last` rather than a second copy in the
                markup, and the rating follows them to close the strip, which
                leaves the header's whole width to the name and the vehicle. */}
            <span className="order-last flex min-w-0 grow basis-[calc(100%-4.75rem)] items-center gap-x-3 pb-2 md:order-none md:grow-0 md:basis-auto md:pb-0">
            {/* Two rows of two from `md` up rather than one row of four: it
                halves the width the figures need, which is what makes room for
                the map. Below it they have the whole line, so one row. */}
            <span className="grid flex-1 grid-cols-4 items-center gap-x-3 gap-y-0.5 md:flex-none md:grid-cols-2 md:gap-x-5">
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
                downloaded, which the catalogue can also be ranked by. Not on a
                phone, where it is the two figures the line has no room for and
                the battle's own four come first. */}
            {battle.replayStats ? (
              <span className="hidden shrink-0 items-center gap-x-3 sm:flex md:w-14 md:flex-col md:items-end md:gap-y-0.5">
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
            </span>

            {/* The one number that says whether the battle was any good, in the
                bands the site uses everywhere else. A dash rather than a zero
                for a vehicle the expected values do not carry. */}
            <span className="order-last flex w-16 shrink-0 items-center justify-end self-center pb-2 md:order-none md:pb-0">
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
                className="text-muted-foreground hidden size-4 shrink-0 self-center md:block"
              />
            ) : (
              <CaretDownIcon
                aria-hidden
                className={cn(
                  // Not on a phone, where the whole row is the target and the
                  // width is the header's: the name needs it more.
                  "text-muted-foreground hidden size-4 shrink-0 self-center transition-transform md:block",
                  expanded && "rotate-180",
                )}
              />
            )}
            </span>
          </RowShell>

          {/* Fetched only once opened: a roster is thirty rows and most cards
              are never opened. */}
          {expanded ? (
            <BattleDetail
              region={rowRegion}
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
            "inline-flex items-center justify-start gap-1 text-sm tabular-nums md:justify-end",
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
