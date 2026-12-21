"use client";

import type React from "react";
import { useLayoutEffect, useState } from "react";
import Link from "@/components/link";
import { ArrowUp } from "lucide-react";
import { LoginButton } from "@/components/login-button";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { useTranslation } from "@/hooks/use-translation";
import { numberFormat } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isRegion, REGION_LABEL, type Region } from "@unicum.gg/wargaming";

/**
 * Who is reading, as every `/me` endpoint behind a floating row answers it:
 * whether they are signed in, and the server their account lives on.
 */
export type OwnAccount = { signedIn: boolean; accountRegion: string | null };

/**
 * The reader's own row floating at the foot of a leaderboard: sticky to the
 * bottom of the viewport while the board scrolls past, resting under its last
 * row once it has. Each board hands over its own row (so the row reads as one
 * more line of that board), its table class and its column widths; this is
 * everything around it.
 *
 * A second table rather than a row of the board's, because boards sit in a
 * horizontally scrolling box and a sticky element sticks to its nearest
 * scrolling ancestor: inside, it would stick to a box that never scrolls
 * vertically, which is to say not at all. The same table class and a
 * `colgroup` repeating the header's widths keep its columns under the board's.
 *
 * Before the board's own row there are three states every board shares, and
 * they are answered here so they read the same everywhere: signed out (the
 * login, which is what the row is for), signed in on another server (a link to
 * that server's board), and whatever the board says otherwise (`notice`).
 */
export function OwnRow({
  region,
  account,
  columns,
  colgroup,
  head,
  alignTo,
  tableClassName,
  boardHref,
  notice,
  onJump,
  signedOut,
  children,
}: {
  region: Region;
  account: OwnAccount;
  /** Columns the board has, for the message rows to span. */
  columns: number;
  /**
   * `<col>` elements repeating the board header's widths. Enough for a board
   * whose columns are fixed; one that hides columns by breakpoint or by the
   * reader's metric passes `head` instead.
   */
  colgroup?: React.ReactNode;
  /**
   * The board's own `<thead>`, rendered with `OWN_ROW_GHOST_HEAD` so it is
   * invisible, has no height and is out of the accessibility tree, while laying
   * the columns out exactly as the board's header does, hidden columns
   * included. A `colgroup` cannot follow a column CSS removes by metric, since a
   * `<col>` does not hide reliably.
   */
  head?: React.ReactNode;
  /**
   * The board's own table, for a board laid out automatically (its column
   * widths follow its content, which neither a `colgroup` nor a ghost header
   * can reproduce). Its header cells are measured and their widths copied
   * onto this row, kept in step as the board resizes.
   */
  alignTo?: React.RefObject<HTMLTableElement | null>;
  tableClassName?: string;
  /** The same board on another server, for a reader whose account lives there. */
  boardHref: (region: Region) => string;
  /** A message in place of the row, when the board has nothing to rank. */
  notice?: React.ReactNode;
  /**
   * Bring the reader to their row on the board, when the board holds it (see
   * `jumpToOwnRow`). The row is then clickable, its links excepted: the name
   * still leads to the profile.
   */
  onJump?: () => void;
  /** What the row invites a signed-out reader to see, when it is not their own
   * row (a clan board shows their clan's). */
  signedOut?: React.ReactNode;
  /** The reader's row, drawn as the board draws its own. */
  children?: React.ReactNode;
}) {
  const { t } = useTranslation("components/own-row");

  let row: React.ReactNode;
  if (!account.signedIn) {
    row = (
      <OwnRowNotice columns={columns}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="text-fd-foreground">{signedOut ?? t("signed-out")}</span>
          <LoginButton callbackURL={boardHref(region)}>
            <Button size="sm">{t("sign-in")}</Button>
          </LoginButton>
        </div>
      </OwnRowNotice>
    );
  } else if (account.accountRegion && account.accountRegion !== region) {
    const home = isRegion(account.accountRegion) ? account.accountRegion : null;
    row = (
      <OwnRowNotice columns={columns}>
        {t("other-region", {
          region: home ? REGION_LABEL[home] : account.accountRegion.toUpperCase(),
        })}{" "}
        {home && (
          <Link
            href={boardHref(home)}
            className="font-medium text-fd-foreground underline underline-offset-2"
          >
            {t("see-there")}
          </Link>
        )}
      </OwnRowNotice>
    );
  } else if (notice) {
    row = <OwnRowNotice columns={columns}>{notice}</OwnRowNotice>;
  } else {
    row = children;
  }
  const jumpable = Boolean(onJump) && row === children;
  const widths = useMeasuredColumns(alignTo);

  return (
    <div
      data-own-floating
      className={cn(
        // Opaque first, then the brand tint over it: the board scrolls under
        // this row, and a translucent tint alone would let it show through.
        "sticky bottom-0 z-10 -mt-px border-t border-brand/35 bg-fd-background",
        // A shade under the row so the board reads as passing beneath it.
        "shadow-[0_-8px_16px_-8px_rgb(0_0_0/0.45)]",
      )}
    >
      <div className="bg-brand/12">
        <Table
          // No top margin whatever the board's class gives its own table: here
          // it would be a band of tint between the shadow and the row.
          className={cn(tableClassName, "mt-0!", widths && "table-fixed")}
          style={widths ? { width: widths.total } : undefined}
        >
          {widths ? (
            <colgroup>
              {widths.columns.map((width, i) => (
                <col key={i} style={{ width }} />
              ))}
            </colgroup>
          ) : (
            colgroup && <colgroup>{colgroup}</colgroup>
          )}
          {head}
          <TableBody
            {...(jumpable
              ? {
                  role: "button",
                  tabIndex: 0,
                  title: t("jump"),
                  className: "cursor-pointer [&_tr]:hover:bg-brand/18",
                  onClick: (event: React.MouseEvent) => {
                    // The name and the crests are links of their own.
                    if ((event.target as HTMLElement).closest("a, button")) return;
                    onJump?.();
                  },
                  onKeyDown: (event: React.KeyboardEvent) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    onJump?.();
                  },
                }
              : {})}
          >
            {row}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

/** A message spanning the floating row, in place of the reader's figures. */
export function OwnRowNotice({
  columns,
  children,
}: {
  columns: number;
  children: React.ReactNode;
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={columns} className="py-2.5! pl-4! text-sm text-muted-foreground">
        {children}
      </TableCell>
    </TableRow>
  );
}

/** Past this a place no longer fits a rank column sized for the board's own. */
const FULL_RANK_MAX = 999;
/** Past this it is printed compactly, the exact figure sitting beside the name. */
const FULL_RANK_MAX_EXACT = 9999;

/**
 * The rank cell's content for a place deeper than the board prints. A rank
 * column is sized for three digits, which is all a board ever shows: a deeper
 * place is allowed into the cell's left padding rather than over the name, and
 * past four digits it is printed compactly (the exact one is in `OwnRankSummary`).
 * Undefined when the board's own rendering fits.
 */
export function ownRankLabel(rank: number | null, locale: string) {
  if (rank == null || rank <= FULL_RANK_MAX) return undefined;
  const format = numberFormat(locale);
  return (
    <span title={format.format(rank)} className="-ml-3 block whitespace-nowrap text-xs">
      {rank > FULL_RANK_MAX_EXACT
        ? numberFormat(locale, { notation: "compact", maximumFractionDigits: 0 }).format(rank)
        : format.format(rank)}
    </span>
  );
}

/**
 * "1,500 of 47,598 · top 3.2%", in the brand colour beside the reader's name.
 * `children` replaces it when the board has something else to say (not ranked
 * yet, and why).
 */
export function OwnRankSummary({
  rank,
  ranked,
  locale,
  jumpable = false,
  children,
}: {
  rank: number | null;
  ranked: number;
  locale: string;
  /** Whether clicking the row brings the reader to it, which an arrow says. */
  jumpable?: boolean;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation("components/own-row");
  const format = numberFormat(locale);
  const share = rank != null && ranked > 0 ? rank / ranked : null;
  return (
    <span className="ml-auto hidden shrink-0 items-center gap-1 truncate text-xs font-medium text-brand-strong md:inline-flex">
      {jumpable && <ArrowUp className="size-3" aria-hidden />}
      {children ??
        (rank != null &&
          t("ranked", {
            rank: format.format(rank),
            ranked: format.format(ranked),
            share: numberFormat(locale, {
              style: "percent",
              maximumFractionDigits: share != null && share < 0.01 ? 2 : 1,
              // Never "top 0%": a place inside the best hundredth of a
              // percent reads as that, the smallest share the format prints.
            }).format(Math.max(share ?? 0, 0.0001)),
          }))}
    </span>
  );
}

/**
 * The widths of a table's displayed header cells, re-read whenever the table
 * resizes. Only the cells the board shows count: a column hidden at this
 * breakpoint is `display: none` on the floating row too, and so has no column
 * there either.
 */
function useMeasuredColumns(table?: React.RefObject<HTMLTableElement | null>) {
  const [widths, setWidths] = useState<{ columns: number[]; total: number } | null>(null);
  useLayoutEffect(() => {
    const el = table?.current;
    if (!el) return;
    const measure = () => {
      const cells = [...el.querySelectorAll<HTMLElement>("thead tr:first-child > *")].filter(
        (cell) => cell.offsetWidth > 0,
      );
      const columns = cells.map((cell) => cell.getBoundingClientRect().width);
      const total = el.getBoundingClientRect().width;
      setWidths((prev) =>
        prev &&
        prev.total === total &&
        prev.columns.length === columns.length &&
        prev.columns.every((w, i) => w === columns[i])
          ? prev
          : { columns, total },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [table]);
  return table ? widths : null;
}
