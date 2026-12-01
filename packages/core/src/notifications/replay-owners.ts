import { and, eq, inArray } from "drizzle-orm";
import { isRegion } from "@unicum.gg/wargaming";
import {
  account,
  APP_IDENTITY,
  battleReplays,
  BRAND_COLOR_INT,
  NotificationKind,
  NotificationSubject,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import {
  quoteBack,
  sendAuthorNotice,
} from "@unicum.gg/core/community/author-notice";
import {
  excerptOf,
  raiseNotifications,
  sitePath,
} from "@unicum.gg/core/notifications";

/**
 * Telling the people who recorded a battle that somebody commented on it.
 *
 * A battle can carry several replays, one per participant running the mod, so
 * every recorder who has an account here is told, except the comment's own
 * author: answering under your own replay is not news to you. Raised when the
 * comment is PUBLISHED rather than when it is written, since until then only
 * its author can read it, and a notification leading to a comment the reader
 * cannot see (or to spam a moderator is about to reject) is worse than none.
 */
export async function notifyReplayOwners(comment: {
  region: string;
  arenaUniqueId: string;
  /** The author, who is never told about their own comment. */
  userId: string;
  nickname: string;
  body: string;
  /** The battle's page, as the author's own notice links it. */
  url: string;
  /** The battle's arena id, which names it in the reader's language. */
  map: string | null;
}): Promise<void> {
  if (!isRegion(comment.region)) return;
  const region = comment.region;

  const recorders = await db
    .select({ accountId: battleReplays.accountId })
    .from(battleReplays)
    .where(
      and(
        eq(battleReplays.region, region),
        eq(battleReplays.arenaUniqueId, comment.arenaUniqueId),
      ),
    );
  if (recorders.length === 0) return;

  // A login holds its Wargaming account as `<region>-<account id>`, so the
  // recorders who have an account here are found by that key rather than by
  // guessing at user ids.
  const owners = await db
    .selectDistinct({ userId: account.userId })
    .from(account)
    .where(
      and(
        eq(account.providerId, "wargaming"),
        inArray(
          account.accountId,
          recorders.map((r) => `${region}-${r.accountId}`),
        ),
      ),
    );
  const told = owners
    .map((o) => o.userId)
    .filter((userId) => userId !== comment.userId);
  if (told.length === 0) return;

  const path = sitePath(comment.url);
  await raiseNotifications(
    told.map((userId) => ({
      userId,
      kind: NotificationKind.ReplayComment,
      payload: {
        subject: NotificationSubject.Battle,
        path,
        name: comment.map,
        excerpt: excerptOf(comment.body),
        by: comment.nickname,
      },
    })),
  );

  // In English, like everything the bot says (the Discord server's language).
  await Promise.all(
    told.map((userId) =>
      sendAuthorNotice({
        userId,
        scope: "replay-comments",
        embed: {
          title: `${comment.nickname} commented on your replay`,
          url: comment.url,
          description: quoteBack(comment.body),
          color: BRAND_COLOR_INT,
          footer: { text: APP_IDENTITY.NAME },
        },
      }),
    ),
  );
}
