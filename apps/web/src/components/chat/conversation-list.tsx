"use client";

import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import Link from "@/components/link";
import ROUTES from "@/constants/routes";
import type { ChatConversationItem } from "@/hooks/use-chat";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

export function ChatConversationList({
  conversations,
  activeId,
  onNew,
  onOpen,
  onDelete,
}: {
  conversations: ChatConversationItem[] | undefined;
  activeId: string | null;
  onNew: () => void;
  /** Open a conversation in place. The entry is still a link, so a new tab
   * or a copied address works as any other. */
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { t } = useTranslation("components/chat/conversation-list");
  return (
    <nav aria-label={t("label")} className="flex min-h-0 flex-col gap-2">
      <button
        type="button"
        data-closes-aside
        onClick={onNew}
        className="flex items-center gap-2 rounded-md border border-fd-border px-3 py-2 text-sm font-medium transition-colors hover:bg-fd-muted"
      >
        <PlusIcon className="size-4" />
        {t("new")}
      </button>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {conversations === undefined ? null : conversations.length === 0 ? (
          <p className="px-1 py-2 text-xs text-fd-muted-foreground">{t("none")}</p>
        ) : (
          <ul className="flex flex-col">
            {conversations.map((c) => (
              <li key={c.id} className="group relative">
                <Link
                  href={ROUTES.CHAT_CONVERSATION(c.id)}
                  onClick={(e) => {
                    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    onOpen(c.id);
                  }}
                  className={cn(
                    "block truncate rounded-md py-1.5 pl-3 pr-8 text-sm transition-colors",
                    c.id === activeId
                      ? "bg-fd-muted text-fd-foreground"
                      : "text-fd-muted-foreground hover:bg-fd-muted/50 hover:text-fd-foreground",
                  )}
                  title={c.title ?? undefined}
                >
                  {c.title || t("untitled")}
                </Link>
                <button
                  type="button"
                  onClick={() => onDelete(c.id)}
                  aria-label={t("delete")}
                  className="absolute right-1 top-1/2 hidden -translate-y-1/2 p-1 text-fd-muted-foreground hover:text-red-500 group-hover:block focus-visible:block"
                >
                  <TrashIcon className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </nav>
  );
}
