"use client";

import { ShieldCheckIcon, SidebarSimpleIcon } from "@phosphor-icons/react";
import { type MouseEvent, type ReactNode, useState } from "react";
import { Interpolate } from "@/components/interpolate";
import Link from "@/components/link";
import { ScrollRail } from "@/components/scroll-rail";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import APP from "@/constants/app";
import LEGAL from "@/constants/legal";
import ROUTES from "@/constants/routes";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useTranslation } from "@/hooks/use-translation";

/**
 * The page around a conversation: the conversation, centred in the page, and
 * the reader's conversations beside it. Where there is room beside the column
 * (from 1600px, the site's own sidebar included) the list is a column of its
 * own, open by default. Below that it would have to lie over the thread, so it
 * is a drawer instead: full height, its own ground, the thread dimmed behind
 * it, and closed as soon as a conversation is picked or a new one started.
 */
export function ChatShell({ aside, children }: { aside?: ReactNode; children: ReactNode }) {
  const { t } = useTranslation("components/chat/shell");
  const roomy = useMediaQuery("3xl");
  const [picked, setPicked] = useState<boolean | null>(null);
  const [drawer, setDrawer] = useState(false);
  const docked = roomy && (picked ?? true);
  const open = roomy ? docked : drawer;
  const toggle = () => (roomy ? setPicked(!docked) : setDrawer(!drawer));
  // A link in the list (a conversation) or its "new" button leaves the list's
  // job done: the drawer gets out of the way. Deleting one keeps it open.
  const closeOnPick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("a, [data-closes-aside]")) setDrawer(false);
  };
  const toggleButton = (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={open}
      aria-label={t(open ? "hide-conversations" : "show-conversations")}
      title={t(open ? "hide-conversations" : "show-conversations")}
      className="flex size-8 shrink-0 items-center justify-center rounded-md text-fd-muted-foreground transition-colors hover:bg-fd-muted/50 hover:text-fd-foreground"
    >
      <SidebarSimpleIcon className="size-[18px]" />
    </button>
  );
  return (
    <div className="relative flex flex-1 flex-col">
      {aside && (
        <>
          {!docked && <div className="absolute left-3 top-3 z-30">{toggleButton}</div>}
          {docked && (
            <aside className="absolute inset-y-0 left-0 z-20 w-60">
              {/* Held in view under the site's sticky top bar (h-14) while the
                  thread scrolls the page, its toggle with it. */}
              <div className="sticky top-14 flex max-h-[calc(100dvh-3.5rem)] flex-col gap-3 bg-background p-3">
                {toggleButton}
                {aside}
              </div>
            </aside>
          )}
          {!roomy && (
            <Sheet open={drawer} onOpenChange={setDrawer}>
              <SheetContent side="left" className="w-72 gap-0 p-0">
                <SheetTitle className="flex h-14 shrink-0 items-center border-b border-fd-border px-4 text-sm">
                  {t("conversations")}
                </SheetTitle>
                <div className="flex min-h-0 flex-1 flex-col gap-3 p-3" onClick={closeOnPick}>
                  {aside}
                </div>
              </SheetContent>
            </Sheet>
          )}
        </>
      )}
      <section className="flex min-w-0 flex-1 flex-col px-4">{children}</section>
    </div>
  );
}

/**
 * One conversation laid out in its two states. Empty, the input is the page:
 * centred, the welcome above it and the example questions below, so the first
 * thing a reader meets is the place to type. Started, the thread runs down the
 * page in one reading column and the input rests on the bottom edge.
 */
export function ChatStage({
  empty,
  thread,
  composer,
  suggestions,
  below,
}: {
  empty: boolean;
  thread: ReactNode;
  composer: ReactNode;
  suggestions?: ReactNode;
  /** Under the input: the allowance and the disclaimer. */
  below?: ReactNode;
}) {
  if (empty) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 py-12">
        <ChatWelcome />
        <div className="flex flex-col gap-3">
          {composer}
          {suggestions}
        </div>
        {thread}
        {below}
      </div>
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-6 py-8">{thread}</div>
      {/* The page scrolls, the input stays on the bottom edge of the window,
          on the page's own ground (the body's `background`, which is not
          `fd-background`), so it hides the text under it without showing as
          a block of its own. The next questions sit right above it. */}
      {/* Its ground is a fade rather than a block: transparent at the top, so
          the thread melts away behind the next questions as it scrolls under
          them, and solid by the time it reaches the input. */}
      <div className="sticky bottom-0 z-10 flex flex-col gap-2 pb-3 pt-2 before:pointer-events-none before:absolute before:inset-x-0 before:-top-8 before:bottom-0 before:-z-10 before:bg-[linear-gradient(to_bottom,transparent,var(--background)_5.5rem)] before:content-['']">
        {suggestions}
        {composer}
        {below}
      </div>
    </div>
  );
}

function ChatWelcome() {
  const { t } = useTranslation("components/chat/shell");
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {/* The site's own mark, an SVG served as is: nothing to optimise. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" className="size-10" />
      <h2 className="font-heading text-2xl font-semibold tracking-tight text-balance">
        {t("welcome-title", { name: APP.NAME })}
      </h2>
      <p className="max-w-lg text-sm text-fd-muted-foreground text-balance">{t("welcome-body", { name: APP.NAME })}</p>
    </div>
  );
}

/** Example questions, one row inside the column, with the site's own scroll
 * arrows when it is wider than the column. */
export function ChatSuggestions({
  examples,
  onPick,
  disabled,
}: {
  examples: string[];
  onPick: (text: string) => void;
  disabled?: boolean;
}) {
  return (
    <ScrollRail fade>
      <div className="flex w-max gap-2">
        {examples.map((example) => (
          <button
            key={example}
            type="button"
            disabled={disabled}
            onClick={() => onPick(example)}
            className="shrink-0 rounded-md border border-fd-border bg-background px-3 py-1.5 text-sm text-fd-muted-foreground transition-colors hover:bg-fd-muted hover:text-fd-foreground disabled:opacity-50"
          >
            {example}
          </button>
        ))}
      </div>
    </ScrollRail>
  );
}

export function ChatDisclaimer() {
  const { t } = useTranslation("components/chat/shell");
  return (
    <p className="text-center text-[11px] text-fd-muted-foreground text-balance">
      <ShieldCheckIcon className="mr-1 inline size-3.5 align-[-3px]" />
      <Interpolate
        template={t("disclaimer")}
        values={{
          privacy: (
            <Link
              href={`${ROUTES.PRIVACY}#${LEGAL.ANCHORS.PRIVACY_AI_ASSISTANT}`}
              className="underline underline-offset-2 hover:text-fd-foreground"
            >
              {t("privacy")}
            </Link>
          ),
        }}
      />
    </p>
  );
}
