"use client";

import {
  LoadoutShellBox,
  LoadoutSlotBox,
  LoadoutTooltips,
  type LoadoutSlotView,
} from "@/components/players/detail/tanks/loadout-boxes";
import { cn } from "@/lib/utils";

/** One box of the preview, in pixels. */
const SLOT = 22;
/** The space between two boxes of a group (`gap-1`). */
const GAP = 4;

/**
 * How wide a group of `slots` boxes is. Every column is given the width of the
 * most a vehicle usually carries there rather than the width of what this one
 * carries, which is what makes the columns of one battle sit under the columns
 * of the battle above it: three devices, three rounds, three consumables, one
 * directive, five field modification pairs. A rarer vehicle with more grows its
 * own column (`minmax`), and only that row goes out of line.
 */
const column = (slots: number) => `minmax(${slots * SLOT + (slots - 1) * GAP}px, auto)`;

/**
 * The grid, as CSS variables so one element can carry both arrangements.
 *
 * One row of five columns wherever the line is wide enough, which is the point:
 * a column per kind of item, read down the list. On a phone the five do not fit
 * in a line, so they fold onto two rows, the field modifications under the rest.
 */
const GRID = {
  "--loadout-cols-wide": [3, 3, 3, 1, 5].map(column).join(" "),
  "--loadout-areas-wide": '"devices shells consumables boosters mods"',
  "--loadout-cols-narrow": [3, 3, 3, 1].map(column).join(" "),
  "--loadout-areas-narrow": '"devices shells consumables boosters" "mods mods mods mods"',
} as React.CSSProperties;

export type BattleRowLoadoutShell = {
  name: string;
  image: string | null;
  count: number;
  premium: boolean;
};

/** A setup group's layouts in the client's order, and which one was played. */
export type RowSetups<T> = { active: number; layouts: T[] };

/**
 * What a battle was fought with, as a row of the battle list draws it: a column
 * per kind of item (devices, rounds, consumables, directives, field
 * modifications), each at the same place and width on every row, so a reader
 * compares the devices of ten battles by reading down one column.
 *
 * A player who unlocked a second setup gets both in each column, one under the
 * other in the client's order, the one the battle was played with at full
 * strength and the other faded: the setup they did NOT pick says as much about
 * the build as the one they did. The game pairs devices with directives and
 * rounds with consumables and switches each pair on its own, so those columns
 * share their active line.
 *
 * A column with nothing in it keeps its place, drawn with a dash, so "took
 * nothing" reads as such and the rows stay aligned. One the recording said
 * nothing about stays blank instead: see `known`.
 *
 * Not `BattleLoadout`, which is the battle page's full panel (every life, the
 * crew) for one participant.
 */
export function BattleRowLoadout({
  devices,
  boosters,
  fieldMods,
  consumables,
  shells,
  deviceSetups,
  ammoSetups,
  className,
}: {
  devices?: LoadoutSlotView[];
  boosters?: LoadoutSlotView[];
  fieldMods?: LoadoutSlotView[];
  consumables?: LoadoutSlotView[];
  shells?: BattleRowLoadoutShell[];
  deviceSetups?: RowSetups<{ devices: LoadoutSlotView[]; boosters: LoadoutSlotView[] }>;
  ammoSetups?: RowSetups<{ consumables: LoadoutSlotView[]; shells: BattleRowLoadoutShell[] }>;
  className?: string;
}) {
  // Each group as its layouts: both when there were two, else the one played.
  const deviceLayouts = deviceSetups?.layouts ?? [
    { devices: devices ?? [], boosters: boosters ?? [] },
  ];
  const deviceActive = deviceSetups?.active ?? 0;
  const ammoLayouts = ammoSetups?.layouts ?? [
    { consumables: consumables ?? [], shells: shells ?? [] },
  ];
  const ammoActive = ammoSetups?.active ?? 0;
  // A recording carries everyone's field modifications and only one or two
  // players' fitted loadout, so a row can know the tree and nothing else.
  // Unknown is not "took nothing": those columns keep their place, blank,
  // rather than wearing the dash that says a group was left empty.
  const known = Boolean(
    devices?.length || consumables?.length || shells?.length || deviceSetups || ammoSetups,
  );
  const EMPTY: LoadoutSlotView = { filled: false, name: null, image: null };
  const slots = (items: LoadoutSlotView[]) =>
    items.map((slot, at) => <LoadoutSlotBox key={at} slot={slot} size={SLOT} />);
  // Every line of a column as long as its longest: a second setup recorded
  // with an empty list is free slots, and draws as free slots rather than a
  // dash beside a full line.
  const even = (lines: LoadoutSlotView[][]) => {
    const width = Math.max(...lines.map((line) => line.length));
    return lines.map((line) => [
      ...line,
      ...Array.from({ length: width - line.length }, (): LoadoutSlotView => EMPTY),
    ]);
  };
  // A group with one setup still draws the second, as free boxes: the game
  // always offers two lines, and a line of empty slots says "no second setup"
  // where a missing one says nothing. As many boxes as the setup played, so
  // the two lines are the same shape.
  const second = <T,>(layouts: T[], blank: (first: T) => T): T[] =>
    known && layouts.length === 1 ? [layouts[0], blank(layouts[0])] : layouts;
  const devicesPadded = known && deviceLayouts.length === 1;
  const ammoPadded = known && ammoLayouts.length === 1;
  const devicesShown = second(deviceLayouts, (first) => ({
    devices: first.devices.map(() => EMPTY),
    boosters: first.boosters.map(() => EMPTY),
  }));
  type AmmoLine = {
    consumables: LoadoutSlotView[];
    shells: BattleRowLoadoutShell[];
    /** A blank second line: how many free round boxes to draw. */
    emptyShells?: number;
  };
  const ammoShown = second<AmmoLine>(ammoLayouts, (first) => ({
    consumables: first.consumables.map(() => EMPTY),
    shells: [],
    emptyShells: first.shells.length,
  }));

  return (
    <LoadoutTooltips>
      <span
        className={cn(
          "grid items-start gap-x-4 gap-y-1.5",
          "[grid-template-areas:var(--loadout-areas-narrow)] [grid-template-columns:var(--loadout-cols-narrow)]",
          "sm:[grid-template-areas:var(--loadout-areas-wide)] sm:[grid-template-columns:var(--loadout-cols-wide)]",
          className,
        )}
        style={GRID}
      >
        <Column
          area="devices"
          known={known}
          blankSecond={devicesPadded}
          active={deviceActive}
          layouts={even(devicesShown.map((layout) => layout.devices)).map(slots)}
        />
        <Column
          area="shells"
          known={known}
          blankSecond={ammoPadded}
          active={ammoActive}
          layouts={ammoShown.map((layout) =>
            layout.emptyShells !== undefined
              ? slots(Array.from({ length: layout.emptyShells }, () => EMPTY))
              : layout.shells.map((shell, at) => (
                  <LoadoutShellBox key={at} shell={{ ...shell, kind: shell.name }} size={SLOT} />
                )),
          )}
        />
        <Column
          area="consumables"
          known={known}
          blankSecond={ammoPadded}
          active={ammoActive}
          layouts={even(ammoShown.map((layout) => layout.consumables)).map(slots)}
        />
        <Column
          area="boosters"
          known={known}
          blankSecond={devicesPadded}
          active={deviceActive}
          layouts={even(devicesShown.map((layout) => layout.boosters)).map(slots)}
        />
        {/* No dash here: a vehicle with no field modification tree (tier XI,
            which has a skill tree instead) has nothing that could go in this
            column, and a dash read as something missing. */}
        <Column area="mods" known={false} active={0} layouts={[slots(fieldMods ?? [])]} />
      </span>
    </LoadoutTooltips>
  );
}

/**
 * One column of the grid, unframed: the grid is what lines the columns up, and
 * a frame around each only added noise. Its layouts one under the other, the
 * one played at full strength. The bottom padding leaves room for a round's
 * count, which hangs below its box.
 */
function Column({
  area,
  layouts,
  active,
  known,
  blankSecond = false,
}: {
  area: string;
  layouts: React.ReactNode[][];
  /**
   * The second line is free boxes standing for a setup the player does not
   * have, not a setup they had and did not play: drawn at full strength, or
   * the dashed boxes vanish into the row.
   */
  blankSecond?: boolean;
  active: number;
  /** Whether the recording said anything about this group at all. */
  known: boolean;
}) {
  if (layouts.every((layout) => layout.length === 0)) {
    return (
      <span
        className="text-muted-foreground flex items-center pb-1.5 text-xs"
        style={{ gridArea: area, minHeight: SLOT + 6 }}
      >
        {known ? "–" : null}
      </span>
    );
  }
  return (
    <span className="flex flex-col gap-0.5" style={{ gridArea: area }}>
      {layouts.map((layout, at) => (
        <span
          key={at}
          className={cn(
            "flex items-center gap-1 pb-1.5",
            layouts.length > 1 && at !== active && !blankSecond && "opacity-35",
          )}
          style={{ minHeight: SLOT + 6 }}
        >
          {layout.length ? layout : <span className="text-muted-foreground text-xs">–</span>}
        </span>
      ))}
    </span>
  );
}
