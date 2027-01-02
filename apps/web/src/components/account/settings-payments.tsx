"use client";

import { type PaymentRow, PaymentStatus } from "@unicum.gg/shared";
import { TablePager, usePagination } from "@/components/table-pager";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/hooks/use-format";
import { usePaymentHistory } from "@/hooks/use-payment-history";
import { useTranslation } from "@/hooks/use-translation";

/** Rows per page. A pledge is twelve payments a year, so one page is a year. */
const PAGE_SIZE = 12;

/** One array for "nothing yet": `usePagination` reads a new array as a new
 * list and resets during render, so an inline `[]` loops until React gives up. */
const NO_ROWS: PaymentRow[] = [];

const STATUS_KEY: Record<PaymentStatus, string> = {
  [PaymentStatus.Paid]: "payments-status-paid",
  [PaymentStatus.PartiallyRefunded]: "payments-status-partially-refunded",
  [PaymentStatus.Refunded]: "payments-status-refunded",
};

/**
 * Every payment the account made, with its receipt and, where one exists, its
 * invoice PDF, read live from Stripe.
 *
 * Pledge renewals, one-off donations and chat packs alike: somebody who only
 * ever gave once has no pledge to manage and used to have no way back to a
 * receipt. Amounts are printed in the currency actually charged, never
 * converted, since this is a record of what left their account.
 *
 * The page rides in its own `?payments-page=` so paging this table never moves
 * the page the dialog was opened over.
 */
export function SettingsPayments({ enabled }: { enabled: boolean }) {
  const { t } = useTranslation("components/account/settings");
  const { num, date } = useFormat();
  const { data, error, isLoading } = usePaymentHistory(enabled);
  const rows = data?.payments ?? NO_ROWS;
  const { paged, pager } = usePagination(rows, PAGE_SIZE, {
    param: "payments-page",
  });

  if (!enabled) return null;

  return (
    <div className="border-b border-fd-border py-3 last:border-b-0">
      <div className="text-sm font-medium text-fd-foreground">{t("payments-title")}</div>
      <p className="mt-0.5 text-xs text-fd-muted-foreground">{t("payments-description")}</p>
      {isLoading ? (
        <div aria-hidden className="mt-3 space-y-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      ) : error ? (
        <p className="mt-3 text-xs text-fd-muted-foreground">{t("payments-failed")}</p>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-xs text-fd-muted-foreground">{t("payments-empty")}</p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-md border border-fd-border">
          <Table className="my-0! text-sm [&_td]:px-3! [&_td]:py-2! [&_th]:px-3! [&_th]:py-2! [&_th]:whitespace-nowrap">
            <TableHeader>
              <TableRow>
                <TableHead>{t("payments-date")}</TableHead>
                <TableHead className="text-right!">{t("payments-amount")}</TableHead>
                <TableHead>{t("payments-status")}</TableHead>
                <TableHead>{t("payments-documents")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paged.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-nowrap">
                    {date("d MMM yyyy").format(new Date(row.createdAt))}
                  </TableCell>
                  <TableCell className="text-right tabular-nums whitespace-nowrap">
                    {num({ style: "currency", currency: row.currency.toUpperCase() }).format(
                      row.amountCents / 100,
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{t(STATUS_KEY[row.status])}</TableCell>
                  <TableCell>
                    <span className="flex flex-wrap gap-x-3 gap-y-1">
                      {row.invoicePdf ? (
                        <a
                          href={row.invoicePdf}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand hover:underline"
                        >
                          {t("payments-invoice")}
                        </a>
                      ) : null}
                      {row.receiptUrl ? (
                        <a
                          href={row.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand hover:underline"
                        >
                          {t("payments-receipt")}
                        </a>
                      ) : null}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {rows.length > PAGE_SIZE ? <TablePager pager={{ ...pager, sizes: [PAGE_SIZE], allowAll: false }} /> : null}
        </div>
      )}
    </div>
  );
}
