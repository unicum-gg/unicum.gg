"use client";

import { CoinsIcon, GlobeIcon, HeartIcon } from "@phosphor-icons/react";
import { CHAT_MODEL_NAMES, ChatModelChoice } from "@unicum.gg/shared";
import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { ChatPackDialog } from "./pack-dialog";

/**
 * Under an answer the free model could not give because it needed the web:
 * the way to get it, drawn by the page rather than written by the model. A
 * reader with paid usage asks the same question again of the model that can
 * search, in one click; anyone else is shown how to get one.
 */
export function NeedsWebCard({
  canUsePaid,
  onAskWithWeb,
}: {
  canUsePaid: boolean;
  onAskWithWeb: () => void;
}) {
  const { t } = useTranslation("components/chat/needs-web");
  const standard = CHAT_MODEL_NAMES[ChatModelChoice.Standard];
  const deep = CHAT_MODEL_NAMES[ChatModelChoice.Deep];
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-fd-border p-3 sm:flex-row sm:items-center">
      <GlobeIcon className="size-5 shrink-0 text-brand" />
      <p className="flex-1 text-sm text-fd-muted-foreground">
        {canUsePaid ? t("paid", { standard }) : t("free", { standard, deep })}
      </p>
      {canUsePaid ? (
        <Button size="sm" onClick={onAskWithWeb}>
          <GlobeIcon />
          {t("ask", { standard })}
        </Button>
      ) : (
        <div className="flex shrink-0 gap-2">
          <ChatPackDialog>
            <Button size="sm" variant="outline">
              <CoinsIcon />
              {t("buy-usage")}
            </Button>
          </ChatPackDialog>
          <Button size="sm" asChild>
            <Link href={ROUTES.SUPPORT}>
              <HeartIcon />
              {t("support")}
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
