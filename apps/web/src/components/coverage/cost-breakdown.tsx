"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import { statLabel } from "@/components/stat-label";

import { useTranslation } from "@/hooks/use-translation";
import { useStatLabels } from "@/hooks/use-stat-labels";
import { useFormat } from "@/hooks/use-format";
import type { ExpenseLedger } from "@unicum.gg/shared";
import { useMoney } from "@/hooks/use-money";

const MONTH_PATTERN = "MMMM yyyy" /* UTC */;
const RANGE_PATTERN = "d MMM yyyy" /* UTC */;

export type InfraCosts = ExpenseLedger;

/**
 * The cost story: the annual total of what is billed today, its monthly run
 * rate, the per-line breakdown, then what used to be billed and what was paid
 * once. Shared by the coverage page (full transparency) and the support page
 * (the reason we ask for help).
 *
 * The closed lines are worth showing rather than dropping: they are why the
 * "spent since launch" figure is not simply today's rate times the days it has
 * run — the site started on a much smaller machine.
 *
 * Every amount arrives in euros (what the host and the rest actually invoice)
 * and is converted here, at the live rate, into the visitor's regional
 * currency.
 * That is a client concern: these pages are prerendered, so the region (and
 * therefore the currency) is only known in the browser.
 */
export function CostBreakdown({
  costs,
  collapsed = false,
}: {
  costs: InfraCosts;
  /**
   * Folds what is no longer billed monthly (closed lines, one-off spend) under
   * a native disclosure, leaving the total and what it is made of today. The
   * support page asks for help and only needs the present bill; the coverage
   * page is the full ledger and keeps everything open. A native
   * `<details>` keeps the lines in the HTML, so nothing is hidden from a
   * crawler or a reader without JavaScript.
   */
  collapsed?: boolean;
}) {
  const { t: tStats } = useStatLabels();
  const { date } = useFormat();
  const { t } = useTranslation("components/coverage/cost-breakdown");
  const money = useMoney();
  const current = (
    <>
      <div className="space-y-1.5">
        <div className="text-xs uppercase tracking-wide text-fd-muted-foreground">
          {t("cost-breakdown")}</div>
        <ul className="divide-y divide-fd-border text-sm">
          {costs.recurring.map((line) => (
            <li
              key={line.label}
              className="flex items-start justify-between gap-4 py-2"
            >
              <span>
                <span className="text-fd-foreground">{statLabel(line.label, tStats)}</span>
                {line.note && (
                  <span className="block text-xs text-fd-muted-foreground">
                    {line.note}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap text-right tabular-nums">
                {line.eurAnnual > 0 ? (
                  <>
                    {t("amount-per-year", { amount: money.format(line.eurAnnual, 2) })}
                    {/* What the invoice actually says, when that is not the
                        figure above. The annual column has to sum to the
                        headline, so a line billed monthly shows both rather
                        than leaving the reader to divide by twelve. */}
                    {line.chargesPerYear === 12 && (
                      <span className="block text-xs font-normal text-fd-muted-foreground">
                        {t("amount-per-month", {
                          amount: money.format(line.eurPerCharge, 2),
                        })}
                      </span>
                    )}
                  </>
                ) : (
                  t("free")
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
  const history = (
    <>
      {costs.past.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs uppercase tracking-wide text-fd-muted-foreground">
            {t("previously")}</div>
          <ul className="divide-y divide-fd-border text-sm">
            {costs.past.map((line) => (
              <li
                key={`${line.label}-${line.from}`}
                className="flex items-start justify-between gap-4 py-2"
              >
                <span>
                  <span className="text-fd-foreground">{statLabel(line.label, tStats)}</span>
                  <span className="block text-xs text-fd-muted-foreground">
                    {date(RANGE_PATTERN).formatRange(
                      new Date(line.from),
                      new Date(line.to ?? line.from),
                    )}
                    {line.note ? ` · ${line.note}` : ""}
                  </span>
                </span>
                <span className="whitespace-nowrap tabular-nums">
                  {t(
                    line.chargesPerYear === 12
                      ? "amount-per-month"
                      : "amount-per-year",
                    { amount: money.format(line.eurPerCharge, 2) },
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {costs.oneOff.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs uppercase tracking-wide text-fd-muted-foreground">
            {t("one-off-spend")}</div>
          <ul className="divide-y divide-fd-border text-sm">
            {costs.oneOff.map((line) => (
              <li
                key={`${line.label}-${line.incurredAt}`}
                className="flex items-start justify-between gap-4 py-2"
              >
                <span>
                  <span className="text-fd-foreground">{statLabel(line.label, tStats)}</span>
                  <span className="block text-xs text-fd-muted-foreground">
                    {date(MONTH_PATTERN).format(new Date(line.incurredAt))}
                    {line.note ? ` · ${line.note}` : ""}
                  </span>
                </span>
                <span className="tabular-nums">{money.format(line.eur, 2)}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-fd-muted-foreground">
            {t("paid-once-so-it-is")}</p>
        </div>
      )}
    </>
  );
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="text-xs uppercase tracking-wide text-fd-muted-foreground">
          {t("estimated-annual-cost")}</div>
        <div className="font-heading text-4xl font-bold tabular-nums text-brand">
          {money.format(costs.totalAnnualEur, 2)}
        </div>
        <div className="text-sm text-fd-muted-foreground">
          {t("fixed-month-bill-no-surprises", { totalAnnualEur: money.format(costs.totalAnnualEur / 12, 2) })}</div>
      </div>
      {current}
      {collapsed ? (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-brand hover:underline [&::-webkit-details-marker]:hidden">
            <CaretRightIcon className="size-3.5 transition-transform group-open:rotate-90" />
            {t("see-past-and-one-off-costs")}
          </summary>
          <div className="mt-4 space-y-6">{history}</div>
        </details>
      ) : (
        history
      )}
      {money.converted && (
        <p className="text-xs text-fd-muted-foreground">
          {t("billed-in-euros", { currency: money.currency })}
        </p>
      )}
    </div>
  );
}
