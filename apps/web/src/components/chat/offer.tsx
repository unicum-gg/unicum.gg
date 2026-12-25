"use client";

import {
  CheckIcon,
  DiscordLogoIcon,
  GameControllerIcon,
  RobotIcon,
  TwitchLogoIcon,
} from "@phosphor-icons/react";
import { ChatOffer, type ChatOfferCall } from "@unicum.gg/shared";
import type { ReactNode } from "react";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { useAccount } from "@/hooks/use-account";
import { useTranslation } from "@/hooks/use-translation";
import { isModKey, modEntry, type ModEntry } from "@/services/mod/catalog";

/** Each product's mark, in its own colour. */
const MARK: Record<ChatOffer, { icon: ReactNode; color: string }> = {
  [ChatOffer.Twitch]: { icon: <TwitchLogoIcon weight="fill" />, color: "#9146FF" },
  [ChatOffer.Discord]: { icon: <DiscordLogoIcon weight="fill" />, color: "#5865F2" },
  [ChatOffer.Bot]: { icon: <RobotIcon weight="fill" />, color: "#5865F2" },
  [ChatOffer.Mods]: { icon: <GameControllerIcon weight="fill" />, color: "var(--color-brand)" },
};

/** Where the button goes. A link comes back to this conversation. */
function hrefOf(offer: ChatOffer, mod: ModEntry | null): string {
  const here = typeof window === "undefined" ? "/chat" : `${window.location.pathname}${window.location.search}`;
  switch (offer) {
    case ChatOffer.Twitch:
      return `/api/connect/twitch?return=${encodeURIComponent(here)}`;
    case ChatOffer.Discord:
      return `/api/link/discord?return=${encodeURIComponent(here)}`;
    case ChatOffer.Bot:
      return "/api/discord/install";
    case ChatOffer.Mods:
      return mod ? ROUTES.MOD(mod.key) : ROUTES.MODS;
  }
}

/** The copy of a card: ours for every product, and for one mod the very
 * tagline its own page carries, so the two never say different things. */
function useOfferCopy(offer: ChatOffer, mod: ModEntry | null) {
  const { t } = useTranslation("components/chat/offer");
  const { t: tMod } = useTranslation("app/mods/detail/page");
  if (offer !== ChatOffer.Mods) {
    return { title: t(`${offer}.title`), body: t(`${offer}.body`), action: t(`${offer}.action`), done: t(`${offer}.done`) };
  }
  if (!mod) {
    return {
      title: t("mods.pack-title", { name: APP.NAME }),
      body: t("mods.pack-body"),
      action: t("mods.pack-action"),
      done: "",
    };
  }
  return {
    title: `${APP.NAME} ${mod.title}`,
    body: `${tMod(`${mod.key}.tagline`)} ${tMod("in-the-pack", { name: APP.NAME })}`,
    action: t("mods.mod-action"),
    done: "",
  };
}

/**
 * One of the site's products, offered under an answer (`offerTools`). The copy
 * is ours rather than the model's, so it says what the product really does in
 * the reader's language, and the button does it. A link already made since
 * reads as made instead of being offered again. An offer of the mods names one
 * mod or the pack; a key the catalogue does not know reads as the pack.
 */
export function ChatOfferCard({ offer }: { offer: ChatOfferCall }) {
  const { product } = offer;
  const mod = product === ChatOffer.Mods && offer.mod && isModKey(offer.mod) ? modEntry(offer.mod) : null;
  const copy = useOfferCopy(product, mod);
  const linkable = product === ChatOffer.Twitch || product === ChatOffer.Discord;
  const { data: account } = useAccount(linkable);
  const done = linkable && !!account?.[product];
  const mark = MARK[product];
  const href = hrefOf(product, mod);
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-fd-border p-3 sm:flex-row sm:items-center">
      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-md text-xl text-white"
        style={{ backgroundColor: mark.color }}
      >
        {mark.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{copy.title}</p>
        <p className="text-sm leading-snug text-fd-muted-foreground">{copy.body}</p>
      </div>
      {done ? (
        <span className="flex shrink-0 items-center gap-1.5 text-sm text-fd-muted-foreground">
          <CheckIcon className="size-4 text-brand" weight="bold" />
          {copy.done}
        </span>
      ) : (
        <Button size="sm" className="shrink-0" asChild>
          {product === ChatOffer.Mods ? (
            // A new tab, so the conversation stays where it was.
            <Link href={href} target="_blank">
              {copy.action}
            </Link>
          ) : (
            <a href={href} {...(product === ChatOffer.Bot ? { target: "_blank", rel: "noopener" } : {})}>
              {copy.action}
            </a>
          )}
        </Button>
      )}
    </div>
  );
}
