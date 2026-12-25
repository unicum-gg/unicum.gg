"use client";

import {
  ChatCircleTextIcon,
  CheckCircleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import { NotificationKind, NotificationSubject } from "@unicum.gg/shared";
import Link from "@/components/link";
import { mapName } from "@/components/game-name";
import { RelativeTime } from "@/components/relative-time";
import type { NotificationItem } from "@/hooks/use-notifications";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

/**
 * One line of the bell's list: what happened, the words it was about, and
 * when, leading to the page where the comment now stands.
 */
export function NotificationRow({
  item,
  unread,
  onFollow,
}: {
  item: NotificationItem;
  /** Unread when the list was opened, so it stays marked while the reader
   * looks at it even though opening the list has already read it. */
  unread: boolean;
  onFollow: () => void;
}) {
  const { t } = useTranslation("components/notifications/item");
  const { t: tMaps } = useTranslation("game/maps");
  const { payload } = item;
  const name =
    payload.name === null
      ? null
      : payload.subject === NotificationSubject.Tank
        ? payload.name
        : mapName(payload.name, payload.name, tMaps);
  const replay = item.kind === NotificationKind.ReplayComment;
  const paymentFailed = item.kind === NotificationKind.PaymentFailed;

  const title = paymentFailed
    ? t("payment-failed")
    : replay
    ? name
      ? t("replay-comment.named", { by: payload.by ?? "", map: name })
      : t("replay-comment.unnamed", { by: payload.by ?? "" })
    : name
      ? t(`published.${payload.subject}.named`, { name })
      : t(`published.${payload.subject}.unnamed`);
  const Icon = paymentFailed
    ? WarningCircleIcon
    : replay
      ? ChatCircleTextIcon
      : CheckCircleIcon;

  return (
    <Link
      href={payload.path}
      onClick={onFollow}
      className={cn(
        "flex gap-3 px-3 py-2.5 transition-colors hover:bg-fd-secondary/40",
        unread && "bg-brand/5",
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          unread ? "text-brand" : "text-fd-muted-foreground",
        )}
        weight={unread ? "fill" : "regular"}
        aria-hidden
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm text-fd-foreground">{title}</span>
        {payload.excerpt ? (
          <span className="line-clamp-2 text-xs text-fd-muted-foreground">
            {payload.excerpt}
          </span>
        ) : null}
        <RelativeTime
          date={new Date(item.createdAt)}
          className="text-xs text-fd-muted-foreground"
        />
      </span>
    </Link>
  );
}
