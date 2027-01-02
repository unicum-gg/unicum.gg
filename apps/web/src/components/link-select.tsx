"use client";

import type { ReactNode } from "react";
import Link from "@/components/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter } from "@/hooks/use-router";

export type LinkSelectOption = {
  value: string;
  /** The page this choice is, unprefixed like every `ROUTES.*` path. */
  href: string;
  label: ReactNode;
  /** Listed but not offered: drawn greyed out, and never as a link. */
  disabled?: boolean;
};

/**
 * The site's select, for a choice that is a page: it IS the shadcn select,
 * behaviour and all, and every choice is also a real `<a href>` in the
 * server's HTML.
 *
 * **The links are the whole reason it exists.** A Radix select mounts its
 * options in a portal when it opens and not before, so a select that navigates
 * publishes nothing a crawler can follow: measured on 2027-01-02 against
 * production with Googlebot's user agent, the boards carrying the language
 * picker linked to none of their `/lang/<code>` views, and neither `/players`
 * nor the home page linked to a single `/na`, `/asia` or `/cn` page. Those
 * pages were in the sitemap and nowhere in the site's own links, which is what
 * an orphan is.
 *
 * So the control is left exactly as it was and the links sit beside it under
 * `hidden`, the way a collapsed navigation menu keeps its entries: out of sight
 * and out of the accessibility tree, present in the markup. A first version
 * drew the open menu as a popover of links instead, and it did not behave like
 * the select beside it (no highlight following the pointer, no typeahead, not
 * opened over the trigger), which every reader noticed and no crawler needed.
 *
 * Picking a choice navigates to its href, unless `onSelect` is given, for a
 * choice that has to do more than that (write a cookie, carry the query string
 * the server could not see). With `onSelect`, re-picking the current choice
 * calls it too: Radix only reports a change, and the region selector needs the
 * re-pick on a region-less path, where the value shown comes from a cookie the
 * URL does not name.
 */
export function LinkSelect({
  value,
  options,
  display,
  onSelect,
  ariaLabel,
  className,
  contentClassName,
}: {
  value: string | null;
  options: readonly LinkSelectOption[];
  /** What the trigger shows. Defaults to the current option's label. */
  display?: ReactNode;
  onSelect?: (value: string) => void;
  ariaLabel?: string;
  className?: string;
  contentClassName?: string;
}) {
  const router = useRouter();

  function select(next: string) {
    if (onSelect) {
      onSelect(next);
      return;
    }
    const option = options.find((o) => o.value === next);
    if (option) router.push(option.href);
  }

  return (
    <>
      <Select value={value ?? undefined} onValueChange={select}>
        <SelectTrigger size="sm" aria-label={ariaLabel} className={className}>
          {display === undefined ? <SelectValue /> : <SelectValue>{display}</SelectValue>}
        </SelectTrigger>
        <SelectContent className={contentClassName}>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              onClick={
                onSelect && option.value === value
                  ? () => onSelect(option.value)
                  : undefined
              }
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div hidden>
        {options.map((option) =>
          option.disabled ? null : (
            // `prefetch={false}`: nothing a reader can see or reach, so there
            // is nothing to prefetch for.
            <Link key={option.value} href={option.href} prefetch={false} tabIndex={-1}>
              {option.label}
            </Link>
          ),
        )}
      </div>
    </>
  );
}
