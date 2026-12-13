"use client";

import { useTranslation } from "@/hooks/use-translation";
import {
  DotsThreeVerticalIcon,
  ShareNetworkIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { PageAiActions } from "@/components/page-ai-actions";
import { AskAssistantMenu, AskSubject } from "@/components/chat/ask-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ShareModal } from "@/components/share-modal";
import APP from "@/constants/app";
import ROUTES from "@/constants/routes";
import { unicumPublic } from "@/services/sdk";
import type { Region } from "@unicum.gg/wargaming";

/**
 * Overflow menu for the map header: share the map + open-in-AI, behind a single
 * "⋯" button. Mirrors the player/tank/clan header menus (maps have no favorite
 * or WoT-portal counterpart, so it is share + AI only).
 */
export function MapActionsMenu({
  region,
  slug,
  name,
}: {
  region: Region;
  slug: string;
  name: string;
}) {
  const { t } = useTranslation("components/maps/detail/actions-menu");
  const { t: tMenu } = useTranslation("components/actions-menu");
  const [shareOpen, setShareOpen] = useState(false);
  const url = `${APP.URL}${ROUTES.MAP(region, slug)}`;

  return (
    <>
      <AskAssistantMenu subject={AskSubject.Map} name={name} region={region} />
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t("more-actions")}
          className="inline-flex cursor-pointer items-center justify-center rounded-md border border-fd-border bg-fd-secondary/30 p-1.5 text-fd-muted-foreground transition-colors hover:bg-fd-secondary hover:text-fd-foreground focus-visible:outline-none aria-expanded:bg-fd-secondary aria-expanded:text-fd-foreground"
        >
          <DotsThreeVerticalIcon className="size-3.5" weight="bold" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setShareOpen(true)}>
            <ShareNetworkIcon weight="bold" />
            {tMenu("share")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <PageAiActions />
        </DropdownMenuContent>
      </DropdownMenu>

      <ShareModal
        open={shareOpen}
        onOpenChange={setShareOpen}
        title={tMenu("share-title", { name })}
        url={url}
        shareText={tMenu("share-text-map", { name, app: APP.NAME })}
        ogImage={unicumPublic.og.region(region).maps(slug).url()}
      />
    </>
  );
}
