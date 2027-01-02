"use client";

import { ChatCircleDotsIcon, SparkleIcon } from "@phosphor-icons/react";
import type { Region } from "@unicum.gg/wargaming";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/hooks/use-translation";
import { ChatEntry } from "@/lib/chat-link";
import { AskAssistantLink } from "./ask-link";

/** What a page is about, which decides the questions it offers. */
export enum AskSubject {
  Player = "player",
  /** The reader's own profile, asked about in the first person: the assistant
   * knows the account the reader signed in with. */
  OwnProfile = "own",
  Clan = "clan",
  Tank = "tank",
  Map = "map",
  Tournament = "tournament",
}

/** The keys of the questions each subject offers, in the order shown. */
const QUESTIONS: Record<AskSubject, readonly string[]> = {
  [AskSubject.Player]: ["player-strengths", "player-tanks", "player-progress"],
  [AskSubject.OwnProfile]: ["own-strengths", "own-tanks", "own-progress"],
  [AskSubject.Clan]: ["clan-compare", "clan-members", "clan-stronghold"],
  [AskSubject.Tank]: ["tank-worth", "tank-loadout", "tank-similar"],
  [AskSubject.Map]: ["map-tactics", "map-changes"],
  [AskSubject.Tournament]: ["tournament-summary", "tournament-teams"],
};

/**
 * The assistant offered where a question about the page is born: a button in
 * the page header opening a few questions about what the page shows, each of
 * them asked in the chat on a click, plus an empty chat for anything else.
 *
 * The questions name the region beside a player, clan or tournament, so the
 * answer is about the account on the page rather than a namesake elsewhere.
 */
export function AskAssistantMenu({
  subject,
  name,
  region,
}: {
  subject: AskSubject;
  name: string;
  region: Region;
}) {
  const { t } = useTranslation("components/chat/ask-menu");
  const own = subject === AskSubject.OwnProfile;
  const source = own ? ChatEntry.OwnProfile : ChatEntry.PageButton;
  const vars = { name, region: region.toUpperCase() };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-fd-primary/40 bg-fd-primary/10 px-2 py-1 max-sm:px-1.5 max-sm:py-1.5 text-xs font-medium text-fd-primary transition-colors hover:bg-fd-primary/20 focus-visible:outline-none aria-expanded:bg-fd-primary/20">
        <SparkleIcon className="size-3.5" weight="fill" />
        {/* The icon alone on a phone: spelled out, the label took a third of
            the header bar and pushed the page's title onto several lines. */}
        <span className="max-sm:sr-only">{own ? t("own-label") : t("label")}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-80">
        <DropdownMenuLabel className="text-xs text-fd-muted-foreground">
          {t("heading")}
        </DropdownMenuLabel>
        {QUESTIONS[subject].map((key) => {
          const question = t(key, vars);
          return (
            <DropdownMenuItem key={key} asChild className="items-start whitespace-normal">
              <AskAssistantLink question={question} source={source}>
                <SparkleIcon className="mt-0.5 shrink-0" />
                {question}
              </AskAssistantLink>
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <AskAssistantLink source={source}>
            <ChatCircleDotsIcon />
            {t("other")}
          </AskAssistantLink>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
