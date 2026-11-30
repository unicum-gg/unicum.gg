import useSWR from "swr";
import type {
  NotificationKind,
  NotificationPayload,
} from "@unicum.gg/shared";
import { MOCK_NOTIFICATIONS, mockNotifications } from "./use-notifications.mock";

/** The bell's one read. */
export const NOTIFICATIONS_KEY = "/api/account/notifications";

/** One notification, as `GET /api/account/notifications` answers it. */
export type NotificationItem = {
  id: number;
  kind: NotificationKind;
  payload: NotificationPayload;
  createdAt: string;
  read: boolean;
};

/** What `GET /api/account/notifications` answers. */
export type NotificationsState = {
  items: NotificationItem[];
  unread: number;
  /** Whether this deployment can link a Discord account at all. */
  discordAvailable: boolean;
  discordLinked: boolean;
};

/** Read again this often while a page stays open: a moderator's press is the
 * only thing that raises one, so a few minutes of lag costs nothing. */
const REFRESH_MS = 3 * 60 * 1000;

/**
 * The signed-in account's notifications, from one SWR entry. `enabled` is off
 * while nobody is signed in, which reads nothing.
 */
export function useNotifications(enabled: boolean) {
  return useSWR<NotificationsState>(
    MOCK_NOTIFICATIONS ? "mock:notifications" : enabled ? NOTIFICATIONS_KEY : null,
    MOCK_NOTIFICATIONS
      ? { fetcher: mockNotifications, revalidateOnMount: true }
      : { refreshInterval: REFRESH_MS },
  );
}

/** Tell the server the reader has seen everything. */
export async function markNotificationsRead(): Promise<void> {
  if (MOCK_NOTIFICATIONS) return;
  await fetch(`${NOTIFICATIONS_KEY}/read`, { method: "POST" }).catch(() => null);
}
