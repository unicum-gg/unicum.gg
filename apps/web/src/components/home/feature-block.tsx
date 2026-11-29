import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One entry of the home page's "What you'll find here": a part of the site and
 * what it holds. The icon is the one the sidebar gives the same section.
 */
export function FeatureBlock({
  icon,
  title,
  description,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        // Each cell rules its own right and bottom edges; the grid clips the
        // ones that would land on the panel's border.
        "flex gap-3 border-r border-b border-fd-border p-4",
        className,
      )}
    >
      <span className="mt-0.5 flex shrink-0 text-brand [&_svg]:size-5">
        {icon}
      </span>
      <div className="min-w-0 space-y-1">
        <h3 className="font-medium">{title}</h3>
        <p className="text-sm text-fd-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
