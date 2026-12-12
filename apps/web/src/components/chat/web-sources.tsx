"use client";

import { ArrowSquareOutIcon, GlobeIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

/** A web page an answer read or cited. */
export type WebSource = { url: string; host: string; title: string | null };

/** A web address's host, without `www.`. */
export function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** A web source's own icon, or the globe while it loads or when it has none.
 * Served from our own cache route, so the reader's browser tells no third
 * party which sites their answers cited. */
export function SiteIcon({ host, className }: { host: string; className?: string }) {
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading");
  return (
    <>
      {state !== "ok" && <GlobeIcon className={cn("size-3", className)} />}
      {state !== "missing" && (
        // A 16px icon from our own route: nothing for next/image to do.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/chat/favicon?domain=${encodeURIComponent(host)}`}
          alt=""
          className={cn("size-3 rounded-[2px]", className, state === "loading" && "hidden")}
          onLoad={() => setState("ok")}
          onError={() => setState("missing")}
        />
      )}
    </>
  );
}

/** How many site icons the chip stacks. */
const STACK = 3;

/**
 * The pages an answer took from the web, as one chip rather than one per page:
 * the first sites' icons stacked, the first site named, how many more.
 * Opening it lists every page, each leading to it.
 */
export function WebSourcesChip({ sources }: { sources: WebSource[] }) {
  const { t } = useTranslation("components/chat/sources");
  const [open, setOpen] = useState(false);
  const hosts = [...new Set(sources.map((s) => s.host))];
  const first = hosts[0];
  if (!first) return null;
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-md bg-fd-muted/60 px-2 py-1 text-xs transition-colors hover:bg-fd-muted hover:text-fd-foreground"
      >
        <span className="flex -space-x-1">
          {hosts.slice(0, STACK).map((host) => (
            <span key={host} className="flex size-4 items-center justify-center rounded-full bg-fd-background ring-1 ring-fd-background">
              <SiteIcon host={host} />
            </span>
          ))}
        </span>
        <span className="font-medium text-fd-foreground">{first}</span>
        {hosts.length > 1 && (
          <span className="text-fd-muted-foreground">{t("more", { count: hosts.length - 1 })}</span>
        )}
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-80 gap-0 p-0 sm:max-w-sm">
          <SheetTitle className="flex h-14 shrink-0 items-center border-b border-fd-border px-4 text-sm">
            {t("web-title")}
          </SheetTitle>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
            <ul className="flex flex-col gap-1">
              {sources.map((s) => (
                <li key={s.url}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="group flex items-start gap-2.5 rounded-md p-2 transition-colors hover:bg-fd-muted/60"
                  >
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                      <SiteIcon host={s.host} className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm text-fd-foreground">{s.title ?? s.host}</span>
                      <span className="block truncate text-xs text-fd-muted-foreground">{s.host}</span>
                    </span>
                    <ArrowSquareOutIcon className="mt-0.5 size-3.5 shrink-0 text-fd-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </SheetContent>
      </Sheet>
    </li>
  );
}
