"use client";

import { SnowflakeIcon } from "@phosphor-icons/react/dist/ssr";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { useSeason } from "./use-season";

/**
 * Turns the seasonal decorations (snow, garland, the logo's snow cap) off and
 * back on. Hidden by CSS outside a season, so it takes its place in the header
 * on the first frame instead of popping in once React has read the date.
 */
export function SeasonToggle({ className }: { className?: string }) {
  const { t } = useTranslation("components/season");
  const { enabled, setEnabled } = useSeason();
  const label = enabled ? t("turn-off") : t("turn-on");

  return (
    <button
      type="button"
      onClick={() => setEnabled(!enabled)}
      aria-pressed={enabled}
      aria-label={label}
      title={label}
      className={cn(
        "hidden size-9 place-items-center text-fd-muted-foreground transition-colors hover:text-fd-foreground in-data-[season]:grid",
        className,
      )}
    >
      <SnowflakeIcon
        weight={enabled ? "bold" : "regular"}
        className={cn("size-5", enabled && "text-sky-500 dark:text-sky-300")}
      />
    </button>
  );
}
