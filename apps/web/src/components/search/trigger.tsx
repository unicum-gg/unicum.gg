"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

/**
 * The bar that opens the search dialog, saying what the dialog finds.
 *
 * fumadocs' own `FullSearchTrigger` prints one word, "Search", which told a
 * reader nothing about a dialog that finds players, clans, vehicles, maps and
 * glossary terms alike. So this one prints the dialog's own placeholder, the
 * sentence listing them, and truncates it rather than wrapping when the bar is
 * narrow: the start of the list is what carries the meaning. The shortcut is
 * dropped on a touch screen, where there is no keyboard to press it on.
 */
export function SearchBarTrigger({ className }: { className?: string }) {
  const { enabled, hotKey, setOpenSearch } = useSearchContext();
  const { t } = useTranslation("components/search");
  if (!enabled) return null;
  return (
    <button
      type="button"
      data-search-full=""
      onClick={() => setOpenSearch(true)}
      className={cn(
        "inline-flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border bg-fd-secondary/50 p-1.5 ps-2 text-sm text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground",
        className,
      )}
    >
      <MagnifyingGlassIcon className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{t("placeholder")}</span>
      <span className="ms-auto inline-flex shrink-0 gap-0.5 pointer-coarse:hidden">
        {hotKey.map((k, i) => (
          <kbd key={i} className="rounded-md border bg-fd-background px-1.5">
            {k.display}
          </kbd>
        ))}
      </span>
    </button>
  );
}
