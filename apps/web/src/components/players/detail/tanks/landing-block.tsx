"use client";

import { styles } from "@/lib/styles";

export type LandingRow = {
  label: string;
  value: React.ReactNode;
  /** Said on hover, since the value alone hides that it is a bound. */
  tip?: string;
};

/**
 * When something on a vehicle entered our data, for the record panel: a
 * heading with the badge itself, label and value on dotted leaders, and a note
 * saying what kind of bound the figures are.
 *
 * The markup is the record blocks' own, drawn here rather than through them
 * because those rows are labelled from the stat catalogue and these are not
 * stats. Shared by the marks and the mastery badge, which are dated the same
 * way and must read the same way.
 */
export function LandingBlock({
  title,
  badge,
  rows,
  note,
}: {
  title: string;
  badge: React.ReactNode;
  rows: LandingRow[];
  note: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex min-h-8 items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">{title}</h4>
        {badge}
      </div>
      <dl className="flex flex-col gap-0.5">
        {rows.map((r) => (
          <div
            key={r.label}
            title={r.tip}
            className="flex items-baseline gap-2 text-sm"
          >
            <dt className={styles.mutedText}>{r.label}</dt>
            <span
              aria-hidden
              className="mb-1 flex-1 self-end border-b border-dotted border-fd-border"
            />
            <dd className="font-medium whitespace-nowrap tabular-nums">
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className={`mt-1.5 text-xs ${styles.mutedText}`}>{note}</p>
    </div>
  );
}
