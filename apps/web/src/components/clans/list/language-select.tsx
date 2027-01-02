"use client";

import { numberFormat } from "@/lib/format";

import { useLocale } from "@onruntime/translations/react";
import { languageDisplayName } from "@/lib/language-name";
import { LanguageOptionLabel } from "@/components/language-option-label";
import { LinkSelect } from "@/components/link-select";
import ROUTES from "@/constants/routes";
import type { Region } from "@unicum.gg/wargaming";
import { useTranslation } from "@/hooks/use-translation";

export type ClanLanguageOption = {
  code: string;
  clansCount: number;
};

const ALL = "all";

/**
 * Compact language picker for the top-clans board: a single select whose
 * choices are the language leaderboards (and the all-languages landing), as
 * real links, so the language views are reachable by a crawler too. See
 * `LinkSelect`. Mirror of the players board's language select; the `strict` suffix
 * is preserved across switches.
 */
export function ClanLanguageSelect({
  available,
  active,
  region,
  strict = false,
  finder = false,
}: {
  available: ClanLanguageOption[];
  active: string | null;
  region: Region;
  strict?: boolean;
  /** Navigate the clan finder's language views rather than the leaderboard's.
   * The finder has no strict view, so `strict` is ignored there. */
  finder?: boolean;
}) {
  const { locale } = useLocale();
  const { t } = useTranslation("components/clans/list/view");
  const hrefFor = (code: string | null): string => {
    if (finder) {
      return code === null
        ? ROUTES.CLANS_FINDER(region)
        : ROUTES.CLANS_FINDER_BY_LANGUAGE(region, code);
    }
    return code === null
      ? ROUTES.CLANS(region)
      : ROUTES.CLANS_BY_LANGUAGE(region, code, strict);
  };
  return (
    <LinkSelect
      value={active ?? ALL}
      className="w-48 rounded-md bg-transparent py-0 text-xs data-[size=sm]:h-7 dark:bg-transparent"
      options={[
        { value: ALL, href: hrefFor(null), label: t("all-languages") },
        ...available.map((lang) => ({
          value: lang.code,
          href: hrefFor(lang.code),
          label: (
            <LanguageOptionLabel
              code={lang.code}
              region={region}
              count={numberFormat(locale).format(lang.clansCount)}
              name={languageDisplayName(lang.code, locale, { standalone: true })}
            />
          ),
        })),
      ]}
    />
  );
}
