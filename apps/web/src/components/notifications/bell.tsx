"use client";

import { BellIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { DiscordNudge, NudgeSubject } from "@/components/discord/nudge";
import { Hint } from "@/components/hint";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  markNotificationsRead,
  useNotifications,
} from "@/hooks/use-notifications";
import { MOCK_NOTIFICATIONS } from "@/hooks/use-notifications.mock";
import { useTranslation } from "@/hooks/use-translation";
import { useSession } from "@/lib/auth-client";
import { NotificationRow } from "./item";

/** The badge stops counting here: past it the number is noise, not news. */
const BADGE_CAP = 9;

/**
 * The top bar's bell: what the site has to tell the signed-in account, which
 * for now is a comment of theirs passing moderation and somebody commenting
 * under a replay they recorded.
 *
 * Opening it reads everything, which is what a reader expects of a bell, but
 * the rows that were unread when it opened stay marked until it closes, so the
 * reader can still see which ones are new.
 *
 * A reader who has not linked Discord is told, under the list, that the same
 * news can reach them there: the bell only waits for them to come back, a
 * Discord message finds them wherever they are.
 */
export function NotificationBell() {
  const { t } = useTranslation("components/notifications/bell");
  const hydrated = useHydrated();
  const { data: session } = useSession();
  const signedIn = hydrated && (MOCK_NOTIFICATIONS || Boolean(session?.user));
  const { data, mutate } = useNotifications(signedIn);
  const [open, setOpen] = useState(false);
  /** The ids that were unread when the list was opened. */
  const [fresh, setFresh] = useState<Set<number>>(new Set());

  if (!signedIn) return null;

  const unread = data?.unread ?? 0;
  const items = data?.items ?? [];
  const askToLink = data ? data.discordAvailable && !data.discordLinked : false;

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setFresh(new Set());
      return;
    }
    setFresh(new Set(items.filter((item) => !item.read).map((item) => item.id)));
    if (unread > 0) {
      void markNotificationsRead().then(() =>
        mutate(
          (current) =>
            current && {
              ...current,
              unread: 0,
              items: current.items.map((item) => ({ ...item, read: true })),
            },
          { revalidate: false },
        ),
      );
    }
  }

  const label =
    unread > 0 ? t("trigger-unread", { count: unread }) : t("trigger");

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <Hint content={t("trigger")}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={label}
            className="relative flex shrink-0 cursor-pointer items-center text-fd-muted-foreground transition-colors hover:text-fd-foreground"
          >
            <BellIcon
              className="size-4"
              weight={unread > 0 ? "fill" : "regular"}
              aria-hidden
            />
            {unread > 0 ? (
              <span
                aria-hidden
                className="absolute -top-1.5 -right-2 min-w-4 bg-brand px-1 text-center text-[10px] leading-4 font-semibold text-white tabular-nums"
              >
                {unread > BADGE_CAP ? `${BADGE_CAP}+` : unread}
              </span>
            ) : null}
          </button>
        </PopoverTrigger>
      </Hint>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-fd-border px-3 py-2 text-sm font-medium text-fd-foreground">
          {t("title")}
        </div>
        {items.length === 0 ? (
          <p className="px-3 py-4 text-sm text-fd-muted-foreground">
            {t("empty")}
          </p>
        ) : (
          <ul className="max-h-96 divide-y divide-fd-border overflow-y-auto">
            {items.map((item) => (
              <li key={item.id}>
                <NotificationRow
                  item={item}
                  unread={fresh.has(item.id)}
                  onFollow={() => setOpen(false)}
                />
              </li>
            ))}
          </ul>
        )}
        {askToLink ? (
          <div className="border-t border-fd-border p-3">
            <DiscordNudge subject={NudgeSubject.Notifications} linked={false} />
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
