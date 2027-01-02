"use client";

import { ArrowSquareOutIcon, ShoppingCartIcon } from "@phosphor-icons/react";
import { useFormat } from "@/hooks/use-format";

import type { TankSpec } from "@unicum.gg/shared";
import { REGION_LABEL, type Region } from "@unicum.gg/wargaming";
import { CurrencyIcon, type Currency } from "@/components/tanks/currency-icon";
import {
  FreeXpTierSelect,
  XpRateInput,
} from "@/components/tanks/free-xp-controls";
import { useFreeXpSettings } from "@/hooks/use-free-xp";
import { useTranslation } from "@/hooks/use-translation";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  CREDITS_PER_GOLD,
  freeXpFromTier,
  goldToMoney,
  intlTag,
  moneyFmt,
} from "@unicum.gg/shared";

const INT_FORMAT = { maximumFractionDigits: 0 } as const;

/** The shop's page, tagged so Wargaming can see the visit came from us. */
function shopLink(url: string): string {
  const link = new URL(url);
  link.searchParams.set("utm_source", "unicum.gg");
  link.searchParams.set("utm_medium", "referral");
  return link.toString();
}

type CostRow = {
  label: string;
  unit: "XP" | "credits" | "gold";
  value: number;
  gold: number;
  money: number | null;
  icon: Currency;
  rate?: string;
};

// Estimated real-money cost of unlocking + buying a tank, à la gunmarks: each
// WoT value is priced by converting it to gold (XP or 400 credits per gold) and
// running that through the region's store-bundle estimate. The XP-to-gold rate
// and the free-XP starting tier are user-set (shared with the economics table);
// premium tanks are priced in gold directly. The money estimate only shows for
// regions we have a bundle table for (EU today). Renders nothing when we have no
// economics for the tank.
export function TankCost({
  specs,
  region,
  isReward,
  shopUrl,
  shopPrice,
}: {
  specs: TankSpec;
  region: Region;
  isReward: boolean;
  /** The vehicle's page in the region's Premium Shop, when it is on sale. */
  shopUrl: string | null;
  /** The price that shop publishes, where it publishes one (China). */
  shopPrice: { amount: number; currency: string } | null;
}) {
  const { num, locale } = useFormat();
  const { t } = useTranslation("components/tanks/detail/cost");
  const { tier, setTier, rate, rateInput, setRate } = useFreeXpSettings();
  const fmt = moneyFmt(region, locale);
  const price = (gold: number) => goldToMoney(region, gold)?.amount ?? null;
  const money = (n: number | null) =>
    n != null && fmt ? `~${fmt.format(n)}` : "";
  // The shop's own price, where it publishes one (China, whose realm has no
  // estimate), shown where the estimate would be but without its tilde.
  const shopMoney = shopPrice
    ? new Intl.NumberFormat(intlTag(locale), {
        style: "currency",
        currency: shopPrice.currency,
      }).format(shopPrice.amount)
    : "";
  const shown = (r: CostRow) =>
    money(r.money) || (r.unit === "gold" ? shopMoney : "");
  const rows: CostRow[] = [];

  if (specs.researchXp && specs.researchXp > 0) {
    const gold = specs.researchXp / rate;
    rows.push({
      label: t("xp-cost"),
      unit: "XP",
      value: specs.researchXp,
      gold,
      money: price(gold),
      icon: "xp",
      rate: t("xp-per-gold", { xp: num(INT_FORMAT).format(rate), gold: t("gold") }),
    });
  }
  if (specs.buyCredits && specs.buyCredits > 0) {
    const gold = specs.buyCredits / CREDITS_PER_GOLD;
    rows.push({
      label: t("credits-cost"),
      unit: "credits",
      value: specs.buyCredits,
      gold,
      money: price(gold),
      icon: "credits",
      rate: t("credits-per-gold", {
        amount: CREDITS_PER_GOLD,
        credits: t("credits"),
        gold: t("gold"),
      }),
    });
  }
  // Reward tanks aren't store-purchasable; their `buyGold` is a restore-price
  // placeholder, so showing it as a cost would mislead (see the economics table).
  if (!isReward && specs.buyGold && specs.buyGold > 0) {
    rows.push({
      label: t("gold-cost"),
      unit: "gold",
      value: specs.buyGold,
      gold: specs.buyGold,
      money: price(specs.buyGold),
      icon: "gold",
    });
  }

  if (rows.length === 0 && !shopUrl) return null;

  const totalMoney =
    fmt && rows.every((r) => r.money != null)
      ? rows.reduce((sum, r) => sum + (r.money ?? 0), 0)
      : null;

  // Free XP priced from the chosen tier: `totalFreeXp` is the from-tier-1
  // cumulative; the tank's own tier is one above its highest ancestor, so the
  // picker is capped there and the global tier clamps to this tank's range.
  const byTier = specs.freeXpByTier as Record<string, number> | null;
  const maxTier = byTier
    ? Math.max(...Object.keys(byTier).map(Number))
    : 1;
  const effectiveTier = Math.min(tier, maxTier);
  const freeXp = freeXpFromTier(specs.totalFreeXp, byTier, effectiveTier);
  const freeXpGold = freeXp != null && freeXp > 0 ? freeXp / rate : freeXp;
  const freeXpMoney =
    freeXpGold != null && freeXpGold > 0 ? price(freeXpGold) : null;

  return (
    <TooltipProvider delayDuration={100}>
      <div className="w-max min-w-[min(18rem,100%)] max-w-full space-y-1 text-white">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex items-end justify-between gap-1 whitespace-nowrap"
          >
            <span className="text-sm opacity-80">{r.label}</span>
            <span className="mx-2 mb-1 flex-1 border-b border-dotted border-white/40" />
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex cursor-help items-center gap-1.5 text-sm font-bold tabular-nums">
                  {num(INT_FORMAT).format(r.value)}
                  {shown(r) && (
                    <span className="text-white/60">({shown(r)})</span>
                  )}
                  <CurrencyIcon type={r.icon} />
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-center">
                  <p>
                    {r.unit === "gold"
                      ? t(shown(r) ? "gold-line-money" : "gold-line", {
                          value: num(INT_FORMAT).format(r.value),
                          money: shown(r),
                        })
                      : t(money(r.money) ? "unit-line-money" : "unit-line", {
                          value: num(INT_FORMAT).format(r.value),
                          unit: r.unit,
                          gold: num(INT_FORMAT).format(r.gold),
                          money: money(r.money),
                        })}
                  </p>
                  {r.rate && (
                    <p className="mt-1 text-xs opacity-70">{r.rate}</p>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
        ))}
        {rows.length > 1 && totalMoney != null && (
          <div className="flex items-end justify-between gap-1 whitespace-nowrap pt-0.5">
            <span className="text-sm font-semibold text-emerald-400">
              {t("total-cost")}
            </span>
            <span className="mx-2 mb-1 flex-1 border-b border-dotted border-white/40" />
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="cursor-help text-sm font-bold tabular-nums text-emerald-400">
                  {money(totalMoney)}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-center">
                  <p>
                    {rows.map((r) => money(r.money)).join(" + ")} ={" "}
                    {money(totalMoney)}
                  </p>
                  <p className="mt-1 text-xs opacity-70">
                    {t("priced-from-the-wot-gold")}</p>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
        {freeXp != null && (
          <div className="flex items-center justify-between gap-1 whitespace-nowrap">
            <span className="flex items-center gap-1 text-sm opacity-80">
              {t("free-xp")}
              <FreeXpTierSelect
                value={effectiveTier}
                onChange={setTier}
                maxTier={maxTier}
                triggerClassName="h-5! gap-0.5 px-1! border-white/25 bg-transparent text-white hover:bg-white/10 dark:bg-transparent dark:hover:bg-white/10"
              />
            </span>
            <span className="mx-1 mb-1 flex-1 self-end border-b border-dotted border-white/40" />
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex cursor-help items-center gap-1.5 text-sm font-bold tabular-nums">
                  {num(INT_FORMAT).format(freeXp)}
                  {money(freeXpMoney) && (
                    <span className="text-white/60">({money(freeXpMoney)})</span>
                  )}
                  <CurrencyIcon type="xp" />
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-center">
                  <p>
                    {t(
                      money(freeXpMoney) ? "free-xp-line-money" : "free-xp-line",
                      {
                        xp: num(INT_FORMAT).format(freeXp),
                        gold: num(INT_FORMAT).format(
                          Math.round(freeXpGold ?? 0),
                        ),
                        money: money(freeXpMoney),
                      },
                    )}
                  </p>
                  <p className="mt-1 text-xs opacity-70">
                    {t("cumulative-xp-to-research-from", { effectiveTier, rate: num(INT_FORMAT).format(rate) })}</p>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
        {rows.some((r) => r.unit === "XP") || freeXp != null ? (
          <div className="mt-1 flex items-center gap-1 border-t border-white/10 pt-1.5 text-xs text-white/50">
            <span>{t("rate")}</span>
            <span className="mx-1 mb-1 flex-1 self-end border-b border-dotted border-white/25" />
            <span className="flex items-center gap-1.5 whitespace-nowrap text-white/70">
              <XpRateInput
                value={rateInput}
                onChange={setRate}
                className="h-5! border-white/25 text-white hover:border-white/40"
              />
              {t("xp-equals-gold", { gold: t("gold") })}
            </span>
          </div>
        ) : null}
        {shopUrl && (
          <a
            href={shopLink(shopUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-fd-primary/40 bg-fd-primary/10 px-3 py-2 text-sm font-medium text-fd-primary transition-colors hover:bg-fd-primary/20 focus-visible:outline-none"
          >
            <ShoppingCartIcon className="size-4 shrink-0" weight="fill" aria-hidden />
            <span className="truncate">{t("buy-in-premium-shop")}</span>
            <ArrowSquareOutIcon className="size-3.5 shrink-0 opacity-70" aria-hidden />
          </a>
        )}
        {shopUrl && (
          // The shop answers by the visitor's country, or by the account they
          // are logged in with, so a reader browsing another realm's pages is
          // told the item is unavailable where they live.
          <p className="text-center text-xs text-white/50">
            {t("shop-account-hint", { region: REGION_LABEL[region] })}
          </p>
        )}
      </div>
    </TooltipProvider>
  );
}
