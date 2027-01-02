"use client";


import { StarIcon, XIcon } from "@phosphor-icons/react";
import { useTranslation } from "@/hooks/use-translation";
import { useEffect, useRef } from "react";
import Link from "@/components/link";
import { isPlainClick } from "@/lib/plain-click";
import {
  ClanRow,
  GlossaryRow,
  MapRow,
  PlayerRow,
  TankRow,
} from "@/components/search/rows";
import {
  hrefForRow,
  type HistoryRow,
  type ResultsStatus,
  type Row,
  type SelectableRow,
} from "@/components/search/row-model";
import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";

export function ResultsArea({
  status,
  rows,
  activeIndex,
  onPick,
  onOpenElsewhere,
  onHover,
  isFavorite,
  onToggleFavorite,
  onRemoveRecent,
}: {
  status: ResultsStatus;
  rows: Row[];
  activeIndex: number;
  onPick: (row: SelectableRow) => void;
  /** The reader opened the row in another tab or window: the dialog stays, the
   * entry still counts as visited. */
  onOpenElsewhere: (row: SelectableRow) => void;
  onHover: (index: number) => void;
  isFavorite: (row: HistoryRow) => boolean;
  onToggleFavorite: (row: HistoryRow) => void;
  onRemoveRecent: (row: HistoryRow) => void;
}) {
  const { t } = useTranslation("components/search");
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = listRef.current?.querySelector(
      `[data-row-index="${activeIndex}"]`,
    ) as HTMLElement | null;
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (rows.length > 0) {
    // Numbered up front rather than counted inside the map: the headers are
    // rows too but cannot be selected, so the keyboard index only advances on
    // the ones that can, and a counter mutated from inside a render callback is
    // a closure the compiler has to assume runs later.
    const selectable = new Map<string, number>();
    for (const row of rows) {
      if (row.type !== "header") selectable.set(row.key, selectable.size);
    }
    return (
      <ul
        role="listbox"
        ref={listRef}
        className="max-h-96 overflow-y-auto border-t border-fd-border py-1"
      >
        {rows.map((row) => {
          if (row.type === "header") {
            return (
              <li key={row.key}>
                <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-fd-muted-foreground">
                  {row.label}
                </div>
              </li>
            );
          }
          const idx = selectable.get(row.key) ?? -1;
          const isActive = idx === activeIndex;
          // Every result row can be favorited / kept in recent.
          const historyRow: HistoryRow = row;
          const fav = isFavorite(historyRow);
          return (
            <li
              key={row.key}
              className={cn(
                "group flex items-center rounded transition-colors",
                isActive
                  ? "bg-fd-accent text-fd-accent-foreground"
                  : "text-fd-foreground/90",
              )}
              onMouseEnter={() => onHover(idx)}
            >
              {/* An option, not a button. A row names a player or a clan, and
                  those carry crests that are themselves links to a profile, a
                  Twitch channel or a board: an anchor inside a button is
                  invalid HTML, and clicking one navigated while the button's
                  own handler never fired, leaving the dialog open over the page
                  it had just opened. `role="option"` is what this row was
                  semantically all along, and it holds interactive content. */}
              <div
                role="option"
                aria-selected={isActive}
                data-row-index={idx}
                onClick={() => onPick(row)}
                // `min-w-0` so a long row (a term and its definition) shrinks
                // instead of pushing its own meta column and star out of the
                // dialog: a flex item's floor is its content width otherwise.
                className="relative flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-sm"
              >
                {/* The row's real link, stretched under its content, so a
                    middle click, Ctrl or Cmd click and the context menu open
                    the page in another tab like anywhere else on the site. It
                    cannot WRAP the content: a player's crests are links of
                    their own and an anchor inside an anchor is invalid HTML.
                    So it lies underneath, the content lets the pointer through
                    to it, and only the crests and hints take it back. Out of
                    the tab order: the keyboard stays in the input, where the
                    arrows and Enter already pick a row. */}
                <Link
                  href={hrefForRow(row)}
                  prefetch={false}
                  tabIndex={-1}
                  aria-hidden
                  className="absolute inset-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isPlainClick(e)) {
                      e.preventDefault();
                      onPick(row);
                    } else onOpenElsewhere(row);
                  }}
                  onAuxClick={(e) => {
                    if (e.button === 1) onOpenElsewhere(row);
                  }}
                />
                <div className="pointer-events-none relative flex min-w-0 flex-1 items-center justify-between gap-3 [&_a]:pointer-events-auto [&_button]:pointer-events-auto [&_[data-slot=tooltip-trigger]]:pointer-events-auto">
                  <RowContent row={row} />
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1 pr-2">
                {historyRow.isRecent ? (
                  <RowActionButton
                    onClick={() => onRemoveRecent(historyRow)}
                    label={t("remove-recent")}
                  >
                    <XIcon className="size-3.5" weight="bold" />
                  </RowActionButton>
                ) : null}
                <RowActionButton
                  onClick={() => onToggleFavorite(historyRow)}
                  label={fav ? t("remove-favorite") : t("add-favorite")}
                >
                  <StarIcon
                    className={cn("size-3.5", fav ? "text-fd-primary" : "")}
                    weight={fav ? "fill" : "regular"}
                  />
                </RowActionButton>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  if (status.anyLoading) return <Status>{t("searching")}</Status>;
  if (status.allErrored) return <Status>{t("errored")}</Status>;
  if (status.allEmpty) return <Status>{t("empty")}</Status>;
  return null;
}

function RowContent({ row }: { row: SelectableRow }) {
  switch (row.type) {
    case "player":
      return <PlayerRow player={row.player} region={row.region} />;
    case "clan":
      return <ClanRow clan={row.clan} region={row.region} />;
    case "tank":
      return <TankRow tank={row.tank} region={row.region} />;
    case "map":
      return <MapRow map={row.map} />;
    case "glossary":
      return <GlossaryRow term={row.term} />;
  }
}

function RowActionButton({
  onClick,
  label,
  children,
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Hint content={label}>
      <button
        type="button"
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        className="inline-flex size-6 cursor-pointer items-center justify-center rounded text-fd-muted-foreground hover:bg-fd-border/50 hover:text-fd-foreground"
      >
        {children}
      </button>
    </Hint>
  );
}

function Status({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-t border-fd-border px-4 py-6 text-center text-sm text-fd-muted-foreground">
      {children}
    </div>
  );
}
