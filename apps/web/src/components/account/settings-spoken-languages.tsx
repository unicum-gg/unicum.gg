"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { useLocale } from "@onruntime/translations/react";
import {
  SPOKEN_LANGUAGE_CODES,
  languageToCountryCode,
} from "@unicum.gg/shared";
import Link from "@/components/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ROUTES from "@/constants/routes";
import { useAccount, type AccountState } from "@/hooks/use-account";
import { useTranslation } from "@/hooks/use-translation";
import { languageDisplayName } from "@/lib/language-name";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { useSession } from "@/lib/auth-client";
import { SettingsRow } from "./settings-row";

const NONE = "none";

/**
 * The language a supporter says they speak, added to the ones we infer from
 * their clan history: on their profile (told apart on hover), on the language
 * boards and on the recruitment pages. One for now; the API takes a list.
 *
 * Shown to everybody so the option is seen, usable by supporters only, the
 * way the loadout switch is: what it changes is which boards a player is on,
 * so it is not offered to try before paying the way a nickname colour is.
 */
export function SettingsSpokenLanguages() {
  const { t } = useTranslation("components/account/settings");
  const { locale } = useLocale();
  const { data: state, mutate } = useAccount();
  const { data: session } = useSession();
  const region = wgIdentityFromEmail(session?.user?.email)?.region;
  const [saving, setSaving] = useState(false);

  const options = useMemo(
    () =>
      [...SPOKEN_LANGUAGE_CODES]
        .map((code) => ({
          code,
          name: languageDisplayName(code, locale, { standalone: true }),
        }))
        .sort((a, b) => a.name.localeCompare(b.name, locale)),
    [locale],
  );

  if (!state) return null;
  const current = state.spokenLanguages?.[0] ?? NONE;

  const save = (value: string) => {
    const languages = value === NONE ? [] : [value];
    const previous = state.spokenLanguages ?? [];
    const apply = (next: string[]) =>
      void mutate(
        (prev: AccountState | undefined) =>
          prev ? { ...prev, spokenLanguages: next } : prev,
        { revalidate: false },
      );
    apply(languages);
    setSaving(true);
    fetch("/api/support/spoken-languages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ languages }),
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        toast.success(t("spoken-language-saved"));
      })
      .catch(() => {
        apply(previous);
        toast.error(t("could-not-save"));
      })
      .finally(() => setSaving(false));
  };

  return (
    <SettingsRow
      label={t("spoken-language")}
      description={
        state.supporter ? (
          t("spoken-language-description")
        ) : (
          <>
            {t("spoken-language-description")}{" "}
            <Link
              href={ROUTES.SUPPORT}
              className="text-fd-foreground underline underline-offset-2"
            >
              {t("supporters-only")}
            </Link>
          </>
        )
      }
    >
      <Select
        value={current}
        onValueChange={save}
        disabled={!state.supporter || saving}
      >
        <SelectTrigger
          size="sm"
          className="w-52"
          aria-label={t("spoken-language")}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{t("spoken-language-none")}</SelectItem>
          {options.map(({ code, name }) => {
            const flag = languageToCountryCode(code, region);
            return (
              <SelectItem key={code} value={code}>
                <span className="flex items-center gap-2">
                  {flag && (
                    <Image
                      src={`/flags/s/${flag}.svg`}
                      alt=""
                      width={16}
                      height={12}
                      className="h-3 w-auto"
                    />
                  )}
                  {name}
                </span>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </SettingsRow>
  );
}
