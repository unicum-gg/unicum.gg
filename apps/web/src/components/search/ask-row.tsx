"use client";

import { SparkleIcon } from "@phosphor-icons/react";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

/**
 * Whether what was typed reads as a question rather than a name. A Wargaming
 * nickname holds no space and a clan tag none either, so a space (or a
 * question mark) is a sentence, which the assistant answers and no search row
 * can.
 */
export function looksLikeQuestion(query: string): boolean {
  return /\s/.test(query.trim()) || query.includes("?");
}

/** "Ask the assistant: <query>", under the search input. A plain button,
 * outside the result list and its arrow keys: Enter reaches it when what was
 * typed is a question that matched nothing. */
export function SearchAskRow({
  query,
  onAsk,
  lead,
}: {
  query: string;
  onAsk: () => void;
  /** Above the results, for a query that reads as a question. */
  lead: boolean;
}) {
  const { t } = useTranslation("components/search");
  return (
    <button
      type="button"
      onClick={onAsk}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2 border-fd-border px-3 py-2 text-left text-sm transition-colors hover:bg-fd-accent",
        lead ? "border-t bg-fd-primary/5" : "border-t",
      )}
    >
      <SparkleIcon className="size-4 shrink-0 text-fd-primary" weight="fill" />
      <span className="shrink-0 font-medium text-fd-primary">{t("ask-assistant")}</span>
      <span className="min-w-0 truncate text-fd-muted-foreground">{query}</span>
    </button>
  );
}
