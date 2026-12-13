"use client";

import {
  ArrowRightIcon,
  ChartLineUpIcon,
  ScalesIcon,
  TrophyIcon,
  UserIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { enterChat } from "@/components/chat/ask-link";
import { useChatExamples } from "@/components/chat/examples";
import { startNavigationProgress } from "@/components/navigation-progress";
import { Panel, PanelHeader, PanelTitle } from "@/components/panel";
import { PanelHeaderLink } from "@/components/panel-header-link";
import ROUTES from "@/constants/routes";
import { useRouter } from "@/hooks/use-router";
import { useTranslation } from "@/hooks/use-translation";
import { ChatEntry, chatHref } from "@/lib/chat-link";

/** One icon per chat example, in the order `useChatExamples` returns them:
 * your own form, a comparison, a leaderboard, a rating explained. */
const EXAMPLE_ICONS: ReactNode[] = [
  <UserIcon key="me" />,
  <ScalesIcon key="compare" />,
  <TrophyIcon key="top" />,
  <ChartLineUpIcon key="wn8" />,
];

/**
 * The assistant on the home page, drawn as the page's other panels are: a
 * titled header, then ruled cells. The first row is the question field, the
 * cells under it are the chat's own examples, each one a question asked in a
 * click. The examples are buttons rather than links, so the page publishes no
 * chat address for a crawler to follow.
 */
export function HomeAskBar() {
  const { t } = useTranslation("components/home/ask-bar");
  const router = useRouter();
  const examples = useChatExamples();
  const [draft, setDraft] = useState("");

  const ask = (text: string) => {
    const question = text.trim();
    if (!question) return;
    enterChat(question, ChatEntry.Home);
    startNavigationProgress();
    router.push(chatHref(question, ChatEntry.Home));
  };

  return (
    <Panel>
      <PanelHeader className="flex flex-wrap items-center justify-between gap-2">
        <PanelTitle>{t("title")}</PanelTitle>
        <PanelHeaderLink href={ROUTES.CHAT}>{t("open")}</PanelHeaderLink>
      </PanelHeader>
      <form
        className="flex items-stretch border-b border-fd-border"
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          className="h-14 min-w-0 flex-1 bg-transparent px-4 text-base outline-none placeholder:text-fd-muted-foreground focus-visible:bg-fd-secondary/40"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 border-l border-fd-border bg-brand px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-default disabled:bg-transparent disabled:text-fd-muted-foreground"
        >
          <span className="hidden sm:inline">{t("send")}</span>
          <ArrowRightIcon weight="bold" className="size-4" />
        </button>
      </form>
      {/* Each cell rules its own right and bottom edges; the wrapper clips the
          last column's and last row's, as the features grid does. */}
      <div className="overflow-hidden">
        <div className="-mr-px -mb-px grid sm:grid-cols-2 xl:grid-cols-4">
          {examples.map((example, i) => (
            <button
              key={example}
              type="button"
              onClick={() => ask(example)}
              className="group flex cursor-pointer items-start gap-3 border-r border-b border-fd-border p-4 text-left transition-colors hover:bg-fd-secondary/40"
            >
              <span className="mt-0.5 flex shrink-0 text-brand [&_svg]:size-5">
                {EXAMPLE_ICONS[i]}
              </span>
              <span className="text-sm text-fd-muted-foreground transition-colors group-hover:text-fd-foreground">
                {example}
              </span>
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}
