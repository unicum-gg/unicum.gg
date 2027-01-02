"use client";

import { numberFormat } from "@/lib/format";

import { useLocale } from "@onruntime/translations/react";
import { languageDisplayName } from "@/lib/language-name";
import { LanguageOptionLabel } from "@/components/language-option-label";
import { LinkSelect } from "@/components/link-select";
import {
  boardHref,
  boardLanguageHref,
  type FilterableBoard,
} from "@/components/players/list/boards";
import type { Region } from "@unicum.gg/wargaming";
import { useTranslation } from "@/hooks/use-translation";

export type PlayerLanguageOption = {
  code: string;
  playersCount: number;
};

const ALL = "all";

/**
 * Compact language picker for a player board: a single select whose choices are
 * the language leaderboards (and the all-languages landing), as real links, so
 * the language views are reachable by a crawler too. See `LinkSelect`.
 * Replaces the wide chip panel. The `strict` suffix is preserved across
 * switches.
 *
 * `board` is which section's addresses to navigate to, since two boards now
 * carry this picker and a reader filtering the marks board must not land on the
 * rating one. It is a value rather than a pair of route builders because this
 * runs in the browser and a server component cannot pass it a function.
 */
export function PlayerLanguageSelect({
  available,
  active,
  region,
  board,
  strict = false,
}: {
  available: PlayerLanguageOption[];
  active: string | null;
  region: Region;
  board: FilterableBoard;
  strict?: boolean;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/players/list/view");
  return (
    <LinkSelect
      value={active ?? ALL}
      className="w-48 rounded-md bg-transparent py-0 text-xs data-[size=sm]:h-7 dark:bg-transparent"
      options={[
        { value: ALL, href: boardHref(board, region), label: t("all-languages") },
        ...available.map((lang) => ({
          value: lang.code,
          href: boardLanguageHref(board, region, lang.code, strict),
          label: (
            <LanguageOptionLabel
              code={lang.code}
              region={region}
              count={numberFormat(locale).format(lang.playersCount)}
              name={languageDisplayName(lang.code, locale, { standalone: true })}
            />
          ),
        })),
      ]}
    />
  );
}
