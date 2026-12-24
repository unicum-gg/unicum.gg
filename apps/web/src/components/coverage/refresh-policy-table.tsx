import { numberFormat } from "@/lib/format";
import { formatCadence } from "@unicum.gg/shared";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;
const PCT_FORMAT = {
  style: "percent",
  maximumFractionDigits: 0,
} as const;

/**
 * One line of a refresh policy: how many subjects sit in a bucket, how often
 * that bucket is meant to be re-read, and how many of them are not past their
 * own due date.
 *
 * Deliberately NOT keyed on either bucket enum. The player breakdown is keyed
 * on last-battle recency and the clan one on roster size, they share no value,
 * and a union of the two would make this table know about both policies to
 * render neither differently.
 */
export type RefreshPolicyRow = {
  bucket: string;
  cadenceMs: number;
  total: number;
  onTime: number;
};

/**
 * The breakdown table the player and the clan refresh policies both render.
 *
 * It is one component rather than two because the two panels sit one above the
 * other and a reader compares them down the page: written twice they were two
 * `table-layout: auto` tables, each sizing its columns on its own content, so
 * "Target cadence" landed at a different x in each and the pair read as a
 * mistake. `table-fixed` with the widths declared here is what makes the
 * columns line up, and sharing the component is what stops them drifting apart
 * again the next time one of them gains a column.
 *
 * The widths are percentages so the four columns hold their proportions at any
 * panel width, with the bucket column taking what the three figures leave: it
 * carries the longest text by far and it is the one that must not wrap, in any
 * of the thirty-six languages.
 */
export function RefreshPolicyTable({
  rows,
  locale,
  bucketLabel,
  headers,
}: {
  rows: readonly RefreshPolicyRow[];
  locale: string;
  bucketLabel: (bucket: string) => string;
  headers: {
    bucket: string;
    count: string;
    cadence: string;
    onTime: string;
  };
}) {
  const int = numberFormat(locale, INT_FORMAT);
  return (
    <table className="w-full table-fixed text-sm">
      <colgroup>
        <col className="w-[43%]" />
        <col className="w-[19%]" />
        <col className="w-[19%]" />
        <col className="w-[19%]" />
      </colgroup>
      <thead>
        <tr className="border-b border-fd-border text-xs uppercase tracking-wide text-fd-muted-foreground">
          <th className="px-4 py-2 text-left font-medium">{headers.bucket}</th>
          <th className="px-4 py-2 text-right font-medium">{headers.count}</th>
          <th className="px-4 py-2 text-right font-medium">
            {headers.cadence}
          </th>
          <th className="px-4 py-2 text-right font-medium">{headers.onTime}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.bucket}
            className="border-b border-fd-border last:border-b-0"
          >
            <td className="px-4 py-2">{bucketLabel(row.bucket)}</td>
            <td className="px-4 py-2 text-right tabular-nums">
              {int.format(row.total)}
            </td>
            <td className="px-4 py-2 text-right tabular-nums text-fd-muted-foreground">
              {formatCadence(row.cadenceMs)}
            </td>
            <td className="px-4 py-2 text-right tabular-nums">
              {row.total === 0
                ? "n/a"
                : numberFormat(locale, PCT_FORMAT).format(
                    row.onTime / row.total,
                  )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
