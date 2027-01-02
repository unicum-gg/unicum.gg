"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useRef,
  useState,
} from "react";
import Link from "@/components/link";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SELECT_ITEM_CLASS, SELECT_TRIGGER_CLASS } from "@/components/ui/select";
import { isPlainClick, nextMenuIndex } from "@/lib/link-menu";
import { cn } from "@/lib/utils";

export type LinkSelectOption = {
  value: string;
  /** The page this choice is, unprefixed like every `ROUTES.*` path. */
  href: string;
  label: ReactNode;
  /** Another language's copy of the page, passed through to `Link`. */
  locale?: string;
  /** Listed but not offered: drawn greyed out, and never as a link. */
  disabled?: boolean;
};

/** Marks the menu's items, so the keyboard handler can find them. */
const ITEM_ATTRIBUTE = "data-link-select-item";

/**
 * A select whose choices are pages: it looks and reads like the site's other
 * selects, and every choice is a real `<a href>` in the server's HTML.
 *
 * **That is the whole reason it exists.** A Radix select mounts its options in
 * a portal when it opens and not before, so a select that navigates publishes
 * nothing a crawler can follow: measured on 2027-01-02 against production with
 * Googlebot's user agent, the six boards carrying the language picker linked
 * to none of their `/lang/<code>` views, and neither `/players` nor the home
 * page linked to a single `/na`, `/asia` or `/cn` page. Those pages were in
 * the sitemap and nowhere in the site's own links, which is what an orphan is.
 *
 * So the open menu is a popover of links, and while it is closed the same links
 * sit in the page under `hidden`, the way a collapsed navigation menu keeps its
 * entries: out of sight and out of the accessibility tree, present in the
 * markup. The copy is dropped while the menu is open, so a reader never meets
 * two of each.
 *
 * `onSelect` is for a choice that has to do more than follow its link (write a
 * cookie, carry the query string the server could not see). It replaces the
 * navigation on a plain click only: a middle click or a modifier still opens
 * the href in a new tab, as a link should.
 */
export function LinkSelect({
  value,
  options,
  display,
  onSelect,
  ariaLabel,
  className,
  contentClassName,
  scroll,
}: {
  value: string | null;
  options: readonly LinkSelectOption[];
  /** What the trigger shows. Defaults to the current option's label. */
  display?: ReactNode;
  onSelect?: (value: string) => void;
  ariaLabel?: string;
  className?: string;
  contentClassName?: string;
  /** Passed through to every link, for a choice that is the same page. */
  scroll?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const current = options.find((option) => option.value === value);

  function choose(event: MouseEvent<HTMLAnchorElement>, option: LinkSelectOption) {
    if (!isPlainClick(event)) return;
    setOpen(false);
    if (!onSelect) return;
    event.preventDefault();
    onSelect(option.value);
  }

  function items(interactive: boolean) {
    return options.map((option) => {
      const selected = option.value === value;
      const body = (
        <>
          <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
            {selected ? <CheckIcon className="pointer-events-none" /> : null}
          </span>
          <span>{option.label}</span>
        </>
      );
      if (option.disabled) {
        return (
          <span
            key={option.value}
            aria-disabled
            data-disabled=""
            className={SELECT_ITEM_CLASS}
          >
            {body}
          </span>
        );
      }
      return (
        <Link
          key={option.value}
          href={option.href}
          locale={option.locale}
          scroll={scroll}
          // A menu of thirty-odd pages nobody is about to open all of: fetch
          // the one a reader reaches for. See `prefetch` in `@/components/link`.
          prefetch="intent"
          aria-current={selected ? "page" : undefined}
          tabIndex={interactive ? undefined : -1}
          {...(interactive ? { [ITEM_ATTRIBUTE]: "" } : {})}
          onClick={(event) => choose(event, option)}
          className={SELECT_ITEM_CLASS}
        >
          {body}
        </Link>
      );
    });
  }

  function focusable(): HTMLElement[] {
    return Array.from(
      listRef.current?.querySelectorAll<HTMLElement>(`[${ITEM_ATTRIBUTE}]`) ?? [],
    );
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Disabled items are spans without the attribute, so every item found here
    // is enabled and the flags are all true.
    const links = focusable();
    const at = links.indexOf(document.activeElement as HTMLElement);
    const next = nextMenuIndex(
      links.map(() => true),
      at,
      event.key,
    );
    if (next < 0) return;
    event.preventDefault();
    links[next]?.focus();
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-size="sm"
            aria-label={ariaLabel}
            className={cn(SELECT_TRIGGER_CLASS, className)}
          >
            <span data-slot="select-value">{display ?? current?.label}</span>
            <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          onOpenAutoFocus={(event) => {
            // Onto the current choice, as a native select opens on it, rather
            // than onto the popover's own frame.
            event.preventDefault();
            const links = focusable();
            (links.find((link) => link.getAttribute("aria-current")) ?? links[0])?.focus();
          }}
          className={cn(
            "max-h-(--radix-popover-content-available-height) w-auto min-w-(--radix-popover-trigger-width) overflow-y-auto rounded-lg border-0 bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 dark:ring-foreground/20",
            contentClassName,
          )}
        >
          <div ref={listRef} onKeyDown={onKeyDown} className="flex flex-col">
            {items(true)}
          </div>
        </PopoverContent>
      </Popover>
      {open ? null : <div hidden>{items(false)}</div>}
    </>
  );
}
