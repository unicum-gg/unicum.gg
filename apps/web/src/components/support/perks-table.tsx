import { CheckIcon, MinusIcon } from "@phosphor-icons/react/dist/ssr";
import {
  CHAT_FREE_DAILY_TOKENS,
  CHAT_FREE_MONTHLY_TOKENS,
  CHAT_MODEL_NAMES,
  CHAT_PACK_SHARE,
  CHAT_SUPPORT_SHARE,
  ChatModelChoice,
  SUPPORT_MIN_CENTS,
  chatTokensAtLeast,
} from "@unicum.gg/shared";
import type { ReactNode } from "react";
import { ChatPackTrigger } from "@/components/chat/pack-trigger";
import { Crest, CrestKind } from "@/components/entity/badges/crest";
import ROUTES from "@/constants/routes";
import { getTranslation } from "@/lib/translations.server";
import { cn } from "@/lib/utils";

/** The badge at each of its stages. Spelled out rather than read from
 * `SUPPORTER_TIER_CREST`, whose module also holds hooks and so cannot be
 * imported by this server component. */
const SUPPORTER_CRESTS = [
  CrestKind.Supporter,
  CrestKind.SupporterBronze,
  CrestKind.SupporterSilver,
  CrestKind.SupporterGold,
] as const;

/** What a column gives on a row: yes, no, or a few words saying how much. */
type Cell = boolean | string;

type Row = {
  label: string;
  hint?: string;
  icon?: ReactNode;
  /** Something to do about the row right there, under its hint. */
  action?: ReactNode;
  free: Cell;
  /** Boosts our Discord server: a free reader plus what the boost gives. */
  booster: Cell;
  once: Cell;
  monthly: Cell;
};

function Value({ cell, label }: { cell: Cell; label: { yes: string; no: string } }) {
  if (cell === true) {
    return <CheckIcon weight="bold" aria-label={label.yes} className="mx-auto size-4 text-brand" />;
  }
  if (cell === false) {
    return <MinusIcon aria-label={label.no} className="mx-auto size-4 text-fd-muted-foreground/50" />;
  }
  return <span className="text-[11px] leading-tight sm:text-xs">{cell}</span>;
}

/**
 * Everything each way of taking part gets, side by side: free, boosting our
 * Discord (two boosts come with Nitro, so it is free for whoever has it, and
 * the boost pays Discord rather than the site), a one-off gift, a monthly
 * pledge. The site's perks had grown to a dozen, spread over the
 * settings, the assistant and the mod, and this page named three of them.
 *
 * Read off the same constants the features enforce (the assistant's shares and
 * allowance, the minimum amount), so the table cannot promise what the code
 * does not give. A new supporter perk belongs here as a row.
 */
export async function SupportPerksTable({ locale }: { locale: string }) {
  const { t } = await getTranslation("components/support/perks-table", locale);
  const millions = (tokens: number) => `${tokens / 1_000_000}M`;
  // Floors, at the conservative rate, like every promise of usage on the site.
  const tokensFor = (cents: number) =>
    `${(chatTokensAtLeast(cents, CHAT_SUPPORT_SHARE) / 1_000_000).toFixed(1)}M`;
  const paid = `${CHAT_MODEL_NAMES[ChatModelChoice.Standard]}, ${CHAT_MODEL_NAMES[ChatModelChoice.Deep]}`;
  const groups: { title: string; rows: Row[] }[] = [
    {
      title: t("group-site"),
      rows: [
        { label: t("row-stats"), free: true, booster: true, once: true, monthly: true },
        { label: t("row-tools"), free: true, booster: true, once: true, monthly: true },
        { label: t("row-no-ads"), free: true, booster: true, once: true, monthly: true },
        { label: t("row-hide-battles"), free: true, booster: true, once: true, monthly: true },
      ],
    },
    {
      title: t("group-assistant"),
      rows: [
        {
          label: t("row-scout", { model: CHAT_MODEL_NAMES.free }),
          // The free allowance is everybody's and does not grow with support:
          // what support adds is the separate one on the row below.
          hint: t("row-scout-hint", {
            tokens: millions(CHAT_FREE_MONTHLY_TOKENS),
            daily: `${CHAT_FREE_DAILY_TOKENS / 1_000}k`,
          }),
          free: true,
          booster: true,
          once: true,
          monthly: true,
        },
        {
          label: t("row-paid-models", { models: paid }),
          hint: t("row-paid-models-hint", {
            share: CHAT_SUPPORT_SHARE * 100,
            small: tokensFor(SUPPORT_MIN_CENTS),
            large: tokensFor(1_000),
          }),
          free: false,
          booster: false,
          once: t("for-a-month"),
          monthly: t("renewed-monthly"),
        },
        { label: t("row-web"), free: false, booster: false, once: t("for-a-month"), monthly: true },
        {
          label: t("row-packs"),
          hint: t("row-packs-hint", { share: CHAT_PACK_SHARE * 100 }),
          action: (
            <ChatPackTrigger callbackURL={ROUTES.SUPPORT}>
              <button type="button" className="mt-1 text-xs font-medium text-brand hover:underline">
                {t("row-packs-buy")}
              </button>
            </ChatPackTrigger>
          ),
          free: true,
          booster: true,
          once: true,
          monthly: true,
        },
      ],
    },
    {
      title: t("group-you"),
      rows: [
        { label: t("row-board"), free: false, booster: false, once: true, monthly: true },
        { label: t("row-clan"), free: false, booster: false, once: true, monthly: true },
        {
          label: t("row-crest"),
          hint: t("row-crest-hint"),
          // The badge itself, at each of its stages, rather than a word for it.
          icon: (
            <span className="inline-flex items-center gap-1">
              {SUPPORTER_CRESTS.map((kind) => (
                <Crest key={kind} kind={kind} size={16} />
              ))}
            </span>
          ),
          free: false,
          booster: false,
          once: false,
          monthly: true,
        },
        {
          // The one thing a boost gives on the site, and the only row where the
          // booster column holds what the paid ones do not.
          label: t("row-booster-crest"),
          hint: t("row-booster-crest-hint"),
          icon: <Crest kind={CrestKind.Booster} size={16} />,
          free: false,
          booster: true,
          once: false,
          monthly: false,
        },
        { label: t("row-name-style"), free: false, booster: false, once: false, monthly: true },
        { label: t("row-language"), free: false, booster: false, once: false, monthly: true },
        { label: t("row-hide-loadouts"), free: false, booster: false, once: false, monthly: true },
        { label: t("row-discord"), free: false, booster: false, once: false, monthly: true },
      ],
    },
  ];
  const mark = { yes: t("included"), no: t("not-included") };
  const min = SUPPORT_MIN_CENTS / 100;
  const columns = [
    { key: "free", title: t("col-free"), sub: t("col-free-sub") },
    { key: "booster", title: t("col-booster"), sub: t("col-booster-sub"), crest: CrestKind.Booster },
    { key: "once", title: t("col-once"), sub: t("col-once-sub", { min }) },
    { key: "monthly", title: t("col-monthly"), sub: t("col-monthly-sub", { min }), featured: true },
  ] as const;

  return (
    // Fixed columns, so the four always fit side by side, a phone
    // included: the monthly one is the column the table exists to show.
    <table className="w-full table-fixed border-collapse text-sm">
        <thead>
          <tr className="border-b border-fd-border">
            <th className="w-[32%] py-3 pl-4 pr-2 text-left align-bottom font-normal text-fd-muted-foreground sm:w-[40%]">
              <span className="sr-only">{t("col-perk")}</span>
            </th>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn("px-1 py-3 text-center align-bottom sm:px-3", "featured" in c && "bg-brand/5")}
              >
                <span className="flex flex-col items-center gap-1">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-semibold sm:text-sm",
                      "featured" in c && "text-brand",
                    )}
                  >
                    {c.title}
                    {"featured" in c && <Crest kind={CrestKind.Supporter} size={16} />}
                    {"crest" in c && <Crest kind={c.crest} size={16} />}
                  </span>
                  <span className="text-[11px] font-normal leading-tight text-fd-muted-foreground sm:text-xs">
                    {c.sub}
                  </span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.title}>
            <tr>
              <th
                colSpan={columns.length + 1}
                scope="colgroup"
                className="border-b border-fd-border px-4 pb-2 pt-5 text-left text-xs font-semibold text-fd-muted-foreground"
              >
                {group.title}
              </th>
            </tr>
            {group.rows.map((row) => (
              <tr key={row.label} className="border-b border-fd-border/60 last:border-b-0">
                <th scope="row" className="py-3 pl-4 pr-2 text-left text-[13px] font-normal sm:text-sm">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {row.label}
                    {row.icon}
                  </span>
                  {row.hint && <span className="block text-xs text-fd-muted-foreground">{row.hint}</span>}
                  {row.action}
                </th>
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-1 py-3 text-center sm:px-3", "featured" in c && "bg-brand/5")}>
                    <Value cell={row[c.key]} label={mark} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
    </table>
  );
}
