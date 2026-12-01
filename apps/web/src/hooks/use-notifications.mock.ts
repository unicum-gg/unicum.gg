import { NotificationKind, NotificationSubject } from "@unicum.gg/shared";
import type { NotificationsState } from "./use-notifications";

/**
 * A signed-in reader's bell, made up, for looking at the bell on a machine
 * that cannot sign in (Wargaming refuses most local origins). Development
 * only: `NEXT_PUBLIC_MOCK_NOTIFICATIONS=1` on `pnpm dev`, and inert in any
 * other build whatever the variable says.
 */
export const MOCK_NOTIFICATIONS =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_MOCK_NOTIFICATIONS === "1";

const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

export function mockNotifications(): NotificationsState {
  return {
    unread: 2,
    discordAvailable: true,
    discordLinked: false,
    items: [
      {
        id: 4,
        kind: NotificationKind.ReplayComment,
        read: false,
        createdAt: minutesAgo(3),
        payload: {
          subject: NotificationSubject.Battle,
          path: "/eu/battles/1234567890123456?tab=replay",
          name: "05_prohorovka",
          excerpt:
            "Clean flank on the hill, but you could have held the bushes a bit longer before pushing.",
          by: "Straik",
        },
      },
      {
        id: 3,
        kind: NotificationKind.CommentPublished,
        read: false,
        createdAt: minutesAgo(42),
        payload: {
          subject: NotificationSubject.Battle,
          path: "/eu/battles/1234567890123456?tab=replay",
          name: "02_malinovka",
          excerpt: "GG, the arty kept tracking me from the start.",
        },
      },
      {
        id: 2,
        kind: NotificationKind.CommentPublished,
        read: true,
        createdAt: minutesAgo(60 * 26),
        payload: {
          subject: NotificationSubject.Tank,
          path: "/tanks/is-7/community",
          name: "IS-7",
          excerpt:
            "Still the most forgiving heavy at tier X once you learn to angle the pike nose.",
        },
      },
      {
        id: 1,
        kind: NotificationKind.CommentPublished,
        read: true,
        createdAt: minutesAgo(60 * 24 * 5),
        payload: {
          subject: NotificationSubject.Map,
          path: "/maps/himmelsdorf/community",
          name: "04_himmelsdorf",
          excerpt: "Too corridor-heavy for mediums, but the hill fights are great.",
        },
      },
    ],
  };
}
