"use client";

import type { MouseEvent } from "react";
import Link from "@/components/link";
import { cn } from "@/lib/utils";
import type { SidebarLink } from "./groups";

/**
 * One sidebar link, as a plain row or, for the featured entries, as a taller
 * one: the icon in the brand colour and a line saying what is behind it.
 *
 * Both sit over the sliding pill (`useActiveIndicator`), which finds the lit
 * one by `data-lit`; `aria-current` stays on the page the reader is actually on.
 */
export function SidebarLinkItem({
  link,
  lit,
  current,
  pillReady,
  featured = false,
  fresh = false,
  freshLabel,
  onNavigate,
}: {
  link: SidebarLink;
  lit: boolean;
  current: boolean;
  /** Until the pill is measured, the lit link paints its own background, as
   * the server rendered it. */
  pillReady: boolean;
  featured?: boolean;
  /** Recently updated: the link wears a "New" badge (`updates.ts`). */
  fresh?: boolean;
  freshLabel?: string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <Link
      href={link.href}
      prefetch="intent"
      onClick={onNavigate}
      aria-current={current ? "page" : undefined}
      {...(link.external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      data-lit={lit || undefined}
      className={cn(
        // `relative` so the label paints over the sliding pill.
        "group/link relative flex items-center gap-3 px-4 text-sm font-medium transition-colors duration-200",
        featured ? "py-2.5" : "h-9",
        lit
          ? cn("text-fd-foreground", !pillReady && "bg-fd-secondary/40")
          : "text-fd-muted-foreground hover:bg-fd-secondary/20 hover:text-fd-foreground",
      )}
    >
      {featured ? (
        <span className="flex shrink-0 text-brand transition-[translate] duration-200 [&_svg]:size-5 motion-safe:group-hover/link:translate-x-0.5">
          {link.icon}
        </span>
      ) : link.icon ? (
        <span
          className={cn(
            "flex shrink-0 transition-[color,translate] duration-200 [&_svg]:size-[18px] motion-safe:group-hover/link:translate-x-0.5",
            lit && "text-brand",
          )}
        >
          {link.icon}
        </span>
      ) : null}
      {/* `data-nav-label` marks the label alone, without the description or
          the "New" badge, for the Markdown twin's navigation (`api/md`). */}
      {featured ? (
        <span className="min-w-0">
          <span
            data-nav-label
            className="block truncate font-semibold text-fd-foreground"
          >
            {link.label}
          </span>
          <span className="block truncate text-xs font-normal text-fd-muted-foreground">
            {link.description}
          </span>
        </span>
      ) : (
        // Growing, so a label that brings a trailing part of its own (the API
        // reference's method) can push it to the end of the row.
        <span data-nav-label className="min-w-0 flex-1 truncate">
          {link.label}
        </span>
      )}
      {fresh && (
        <span className="ml-auto shrink-0 rounded-sm bg-brand/15 px-1.5 py-0.5 text-[10px] leading-none font-semibold tracking-wide text-brand uppercase">
          {freshLabel}
        </span>
      )}
    </Link>
  );
}
