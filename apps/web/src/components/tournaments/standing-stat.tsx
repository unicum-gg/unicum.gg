import type { ReactNode } from "react";

/**
 * One figure of a rating standing, in the summary strip the profile tabs use:
 * a small caps label over the number, with room beside it for a marker such as
 * the reliability cells.
 */
export function StandingStat({
  label,
  value,
  children,
}: {
  label: string;
  value: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-fd-muted-foreground uppercase">{label}</span>
      <span className="flex items-center gap-2 text-lg font-semibold tabular-nums">
        {value}
        {children}
      </span>
    </div>
  );
}
