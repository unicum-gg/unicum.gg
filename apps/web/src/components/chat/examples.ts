"use client";

import { useTranslation } from "@/hooks/use-translation";

/** The example questions an empty conversation offers. Apart from the
 * conversation so the home page's question box can offer the same ones
 * without pulling the chat's client into its bundle. */
export function useChatExamples(): string[] {
  const { t } = useTranslation("components/chat/conversation");
  return [t("example-me"), t("example-compare"), t("example-top"), t("example-wn8")];
}
