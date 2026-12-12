import { APP_IDENTITY, BRAND_COLOR_INT, env } from "@unicum.gg/shared";
// Type-only, so nothing is pulled in at runtime: this stays a plain-fetch
// client with no discord.js. `object` said nothing about what Discord accepts,
// and these are the shapes its REST API actually documents, so a malformed
// embed or a button missing its `custom_id` is a compile error rather than a
// 400 discovered in the channel.
import type {
  APIActionRowComponent,
  APIComponentInMessageActionRow,
  APIEmbed,
} from "discord-api-types/v10";

// Minimal bot-token Discord REST client, usable from the web AND the worker (no
// discord.js dep — plain fetch). Lets our own bot post boost notifications into
// a channel the officer picked, and enumerate the servers/channels for that
// picker, so no per-channel webhooks are needed.
const API = "https://discord.com/api/v10";

/** Text-like channel types we can post into (text, announcement). */
const POSTABLE_CHANNEL_TYPES = new Set([0, 5]);

export function discordBotEnabled(): boolean {
  return Boolean(env.DISCORD_BOT_TOKEN && env.DISCORD_APP_ID);
}

/**
 * Whether a player can connect their Discord account at all.
 *
 * The OAuth app, not the bot: the same two credentials `auth`'s
 * `socialProviders` gates the provider on, so this answers exactly whether
 * there is a link to start. Distinct from `discordBotEnabled` above (which can
 * post and assign roles) and from `isSupporterRoleEnabled` (which additionally
 * needs the guild and the role id): the link is worth having on its own, since
 * it is what lets a moderation verdict reach somebody.
 */
export function discordLinkEnabled(): boolean {
  return Boolean(env.DISCORD_APP_ID && env.DISCORD_CLIENT_SECRET);
}

/** How many times a call Discord rate-limits is sent again before giving up. */
const RATE_LIMIT_ATTEMPTS = 4;
/** The longest wait a 429 is honoured for: past it the caller is better off
 * failing now and trying on its next run than holding a cron tick. */
const RATE_LIMIT_MAX_WAIT_MS = 30_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** What Discord asked us to wait, from the 429's body or its header. */
async function retryAfterMs(res: Response): Promise<number> {
  const body = (await res.json().catch(() => null)) as { retry_after?: number } | null;
  const seconds = body?.retry_after ?? Number(res.headers.get("retry-after"));
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds * 1000) + 100 : 1_000;
}

/**
 * One bot-token REST call with its status: `status` is null when Discord could
 * not be reached at all, `data` is null on any failure.
 *
 * A 429 is waited out and sent again rather than returned, because it says
 * "not now" rather than "no": the scheduled-event routes allow five calls in a
 * few seconds, so a pass rewriting twenty events used to get one through and
 * read every other refusal as a failure. The calendar took the failed GET for
 * a moderator's deletion and left nineteen events with their old names.
 */
export async function botCall<T>(
  path: string,
  init?: RequestInit,
): Promise<{ status: number | null; data: T | null }> {
  if (!env.DISCORD_BOT_TOKEN) return { status: null, data: null };
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}${path}`, {
      ...init,
      // Every call here is a small JSON round trip and nothing above bounds one,
      // so a half-open connection would hold its caller for undici's five-minute
      // default. The changelog's publish lock is held for exactly as long as a
      // post takes, which makes that default long enough to disable the catch-up
      // meant to cover for it. Callers with their own deadline keep it.
      signal: init?.signal ?? AbortSignal.timeout(15_000),
      headers: {
        authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
        "content-type": "application/json",
        ...init?.headers,
      },
    }).catch(() => null);
    if (!res) return { status: null, data: null };
    if (res.status === 429 && attempt < RATE_LIMIT_ATTEMPTS) {
      const wait = await retryAfterMs(res);
      if (wait <= RATE_LIMIT_MAX_WAIT_MS) {
        await sleep(wait);
        continue;
      }
    }
    if (!res.ok) return { status: res.status, data: null };
    return { status: res.status, data: (await res.json().catch(() => null)) as T | null };
  }
}

/** One bot-token REST call, null on any failure (a 429 is waited out first,
 * see `botCall`). Exported for `./announce`, which builds the channel
 * announcements on top of it. */
export async function botFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  return (await botCall<T>(path, init)).data;
}

export type DiscordGuild = { id: string; name: string; icon: string | null };
export type DiscordChannel = { id: string; name: string; position: number };

/** The guilds our bot is a member of (so the officer can only pick from ones it
 * can actually post to). Bot guild lists are capped at 200 without pagination —
 * fine for our scale. */
export async function listBotGuilds(): Promise<DiscordGuild[]> {
  const guilds = await botFetch<DiscordGuild[]>("/users/@me/guilds?limit=200");
  return guilds ?? [];
}

/**
 * How many servers our bot is in, or `null` when we could not ask: no token
 * configured, or Discord did not answer. Zero is a real answer and must not be
 * read as "we don't know", which is why `listBotGuilds`'s empty-array fallback
 * is no good here.
 *
 * Same uncounted tail as the picker above: one page, so a bot in more than 200
 * servers would report 200. Worth paginating the day that stops being absurd.
 */
export async function countBotGuilds(): Promise<number | null> {
  const guilds = await botFetch<DiscordGuild[]>("/users/@me/guilds?limit=200", {
    // The caller is a page, not a job: better a missing figure than a coverage
    // request held open by a silent Discord. Generous, because the deadline is
    // measured against a server that may be busy answering the rest of that
    // same page (the coverage scans run for tens of seconds on a cold cache),
    // and a deadline missed for our own load would read as Discord being down.
    signal: AbortSignal.timeout(10_000),
  });
  return Array.isArray(guilds) ? guilds.length : null;
}

/** The postable text channels of a guild, ordered as Discord shows them. */
export async function listGuildChannels(
  guildId: string,
): Promise<DiscordChannel[]> {
  const channels = await botFetch<
    { id: string; name: string; type: number; position: number }[]
  >(`/guilds/${guildId}/channels`);
  if (!channels) return [];
  return channels
    .filter((c) => POSTABLE_CHANNEL_TYPES.has(c.type))
    .sort((a, b) => a.position - b.position)
    .map((c) => ({ id: c.id, name: c.name, position: c.position }));
}

/** Bot-token request that only cares about success (role and member ops return 204, which
 * `botFetch` can't distinguish from a failure since it parses JSON). */
export async function botRequestOk(path: string, init: RequestInit): Promise<boolean> {
  if (!env.DISCORD_BOT_TOKEN) return false;
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
      "content-type": "application/json",
      ...init.headers,
    },
  }).catch(() => null);
  return Boolean(res?.ok);
}

/**
 * Put a user on our server with their own OAuth token (the `guilds.join` scope
 * the Discord link asks for). A no-op answer (204) when they are already in.
 * Needs the bot on the server with Create Invite. Best-effort boolean.
 */
export async function joinGuild(
  guildId: string,
  discordUserId: string,
  accessToken: string,
): Promise<boolean> {
  return botRequestOk(`/guilds/${guildId}/members/${discordUserId}`, {
    method: "PUT",
    body: JSON.stringify({ access_token: accessToken }),
  });
}

/** Grant a role to a guild member as the bot. Idempotent (204 whether or not the
 * member already had it). Needs the bot to have Manage Roles and to sit above the
 * role in the hierarchy, else Discord answers 403. Best-effort boolean. */
export async function assignGuildRole(
  guildId: string,
  userId: string,
  roleId: string,
): Promise<boolean> {
  return botRequestOk(`/guilds/${guildId}/members/${userId}/roles/${roleId}`, {
    method: "PUT",
  });
}

/** Remove a role from a guild member as the bot. Idempotent; `true` also when the
 * member is unknown/left (404), since the desired end state — no role — holds. */
export async function removeGuildRole(
  guildId: string,
  userId: string,
  roleId: string,
): Promise<boolean> {
  if (!env.DISCORD_BOT_TOKEN) return false;
  const res = await fetch(
    `${API}/guilds/${guildId}/members/${userId}/roles/${roleId}`,
    {
      method: "DELETE",
      headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
    },
  ).catch(() => null);
  return Boolean(res && (res.ok || res.status === 404));
}

export type DiscordAccount = {
  id: string;
  /** The handle, without a discriminator on a migrated account. */
  username: string;
  /** What Discord shows instead of the handle, when they set one. */
  globalName: string | null;
};

/**
 * Who a linked Discord id actually is, so a page can name the account rather
 * than reporting that one exists.
 *
 * It costs a call because nothing stores it: Better Auth keeps the id and the
 * token, and the handle is the one thing a player can change at any time, so a
 * copy of it would be a second truth that silently rots. Best-effort, and a
 * null means "could not ask" rather than "not linked", which the caller already
 * knows from its own row.
 */
export async function getDiscordAccount(
  discordUserId: string,
): Promise<DiscordAccount | null> {
  const user = await botFetch<{
    id: string;
    username: string;
    global_name: string | null;
  }>(`/users/${discordUserId}`);
  if (!user?.username) return null;
  return {
    id: user.id,
    username: user.username,
    globalName: user.global_name ?? null,
  };
}

/** Post a single embed to a channel as the bot. Best-effort: `true` on success,
 * `false` if the bot can't post (removed, missing permission, unknown channel). */
export async function postChannelEmbed(
  channelId: string,
  embed: APIEmbed,
): Promise<boolean> {
  const res = await botFetch(`/channels/${channelId}/messages`, {
    method: "POST",
    body: JSON.stringify({ embeds: [embed] }),
  });
  return res !== null;
}

/** Post one embed and answer with the message's id, null when it failed. */
export async function postChannelEmbedId(channelId: string, embed: APIEmbed): Promise<string | null> {
  const res = await botFetch<{ id: string }>(`/channels/${channelId}/messages`, {
    method: "POST",
    body: JSON.stringify({ embeds: [embed] }),
  });
  return res?.id ?? null;
}

/** Add or remove the bot's own reaction on a message. Best-effort. */
export async function setOwnReaction(
  channelId: string,
  messageId: string,
  emoji: string,
  on: boolean,
): Promise<boolean> {
  return botRequestOk(
    `/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`,
    { method: on ? "PUT" : "DELETE" },
  );
}

/**
 * Open a post in a forum channel, its first message being one embed. Answers
 * with the post's id (a forum post is a thread, so later messages go to that
 * id through `postChannelEmbed`), null when the bot could not post.
 */
export async function createForumPost(
  forumId: string,
  name: string,
  embed: APIEmbed,
  tagIds: string[] = [],
): Promise<string | null> {
  const res = await botFetch<{ id: string }>(`/channels/${forumId}/threads`, {
    method: "POST",
    body: JSON.stringify({ name, message: { embeds: [embed] }, applied_tags: tagIds }),
  });
  return res?.id ?? null;
}

/** A forum's tags by name, for a caller that tags posts by what they are
 * rather than by ids that change if a tag is recreated. */
export async function forumTagIds(forumId: string): Promise<Map<string, string>> {
  const channel = await botFetch<{ available_tags?: { id: string; name: string }[] }>(
    `/channels/${forumId}`,
  );
  return new Map((channel?.available_tags ?? []).map((t) => [t.name, t.id]));
}

/** Replace the tags on a forum post. Best-effort boolean. */
export async function setForumPostTags(threadId: string, tagIds: string[]): Promise<boolean> {
  const res = await botFetch(`/channels/${threadId}`, {
    method: "PATCH",
    body: JSON.stringify({ applied_tags: tagIds }),
  });
  return res !== null;
}

/**
 * Post an embed carrying interactive components (the video moderation card and
 * its Approve / Reject buttons).
 *
 * Separate from `postChannelEmbed` rather than an optional argument on it,
 * because a message with components is only half a feature: something has to be
 * listening for the presses. That listener is the gateway process (`apps/bot`),
 * not this REST client, so a caller reaching for this one is signing up for a
 * handler on the other side.
 *
 * Answers with the message id, so a card that describes something editable can
 * be rewritten in place later rather than posted a second time. Null when the
 * post failed, which every caller treats as best-effort: a card is how a
 * moderator is told, never where the record lives.
 */
export async function postChannelEmbedWithComponents(
  channelId: string,
  embed: APIEmbed,
  components: APIActionRowComponent<APIComponentInMessageActionRow>[],
): Promise<string | null> {
  const res = await botFetch<{ id: string }>(`/channels/${channelId}/messages`, {
    method: "POST",
    body: JSON.stringify({ embeds: [embed], components }),
  });
  return res?.id ?? null;
}

/**
 * Rewrite a card we posted earlier, embed and components alike.
 *
 * The queue is only useful while a card means one thing to do, so a submission
 * corrected after it was posted rewrites its own card instead of leaving the
 * moderator reading the battle it used to be. Best-effort like the post above,
 * and for a stronger reason: the message may be gone (deleted, purged, a
 * channel that changed), and an edit nobody can display must not fail the edit
 * that was actually asked for.
 */
export async function editChannelEmbedWithComponents(
  channelId: string,
  messageId: string,
  embed: APIEmbed,
  components: APIActionRowComponent<APIComponentInMessageActionRow>[],
): Promise<boolean> {
  const res = await botFetch(`/channels/${channelId}/messages/${messageId}`, {
    method: "PATCH",
    body: JSON.stringify({ embeds: [embed], components }),
  });
  return res !== null;
}

/**
 * Post a plain-text message to a channel as the bot (the changelog digest, which
 * reads as a written update rather than a card, so no embed). `@here`/`@everyone`
 * in the content are allowed through explicitly — Discord still only delivers the
 * ping if the bot has Mention Everyone in that channel. Best-effort boolean.
 */
export async function postChannelMessage(
  channelId: string,
  content: string,
): Promise<boolean> {
  const res = await botFetch(`/channels/${channelId}/messages`, {
    method: "POST",
    body: JSON.stringify({
      content,
      allowed_mentions: { parse: ["everyone"] },
    }),
  });
  return res !== null;
}

/**
 * Replace a message's components and nothing else.
 *
 * For a card whose text is still true but whose buttons no longer are: rewriting
 * the embed as well would rebuild a description of a battle that has moved on,
 * from data this caller no longer holds.
 */
export async function editChannelComponents(
  channelId: string,
  messageId: string,
  components: APIActionRowComponent<APIComponentInMessageActionRow>[],
): Promise<boolean> {
  const res = await botFetch(`/channels/${channelId}/messages/${messageId}`, {
    method: "PATCH",
    body: JSON.stringify({ components }),
  });
  return res !== null;
}

/**
 * Send someone a direct message as the bot.
 *
 * Two calls, because Discord has no "message this user" endpoint: a DM channel
 * is opened first (idempotent, it answers the existing one), then posted into.
 *
 * Best-effort by design, and it fails for ordinary reasons rather than broken
 * ones: a bot may only DM someone who shares a server with it, and anyone can
 * refuse DMs from server members. So a false here means "could not be told",
 * never "something went wrong", and no caller may treat it as a failure of the
 * thing it is reporting.
 */
export async function sendDirectMessage(
  discordUserId: string,
  embed: APIEmbed,
): Promise<boolean> {
  const channel = await botFetch<{ id: string }>("/users/@me/channels", {
    method: "POST",
    body: JSON.stringify({ recipient_id: discordUserId }),
  });
  if (!channel?.id) return false;
  const res = await botFetch(`/channels/${channel.id}/messages`, {
    method: "POST",
    body: JSON.stringify({ embeds: [embed] }),
  });
  return res !== null;
}

/**
 * `sendDirectMessage` for a full message body (embeds AND link buttons), as the
 * welcome and the one-off "what's new" build it. Same best-effort contract:
 * false means "could not be told", which closed DMs make ordinary.
 */
export async function sendDirectMessageBody(
  discordUserId: string,
  body: { embeds: unknown[]; components?: unknown[] },
): Promise<boolean> {
  const channel = await botFetch<{ id: string }>("/users/@me/channels", {
    method: "POST",
    body: JSON.stringify({ recipient_id: discordUserId }),
  });
  if (!channel?.id) return false;
  const res = await botFetch(`/channels/${channel.id}/messages`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  return res !== null;
}

export type BoostNotification = {
  clanTag: string;
  clanUrl: string;
  workflowName: string;
  onlineCount: number;
  reserves: { name: string; level: number; percent: number | null }[];
};

/** Post a boost-activation embed to a channel as the bot. Best-effort: resolves
 * `true` on success, `false` if the bot can't post (removed, no permission…). */
export async function sendBoostNotification(
  channelId: string,
  n: BoostNotification,
): Promise<boolean> {
  const lines = n.reserves.map(
    (r) =>
      `• **${r.name}** L${r.level}${r.percent != null ? ` (+${r.percent}%)` : ""}`,
  );
  return postChannelEmbed(channelId, {
    title: "⚡ Stronghold boosts activated",
    url: n.clanUrl,
    description: `**[${n.clanTag}]** · ${n.workflowName || "Boost workflow"}\n${lines.join("\n")}`,
    color: BRAND_COLOR_INT,
    footer: { text: `${n.onlineCount} online · ${APP_IDENTITY.NAME}` },
  });
}

/** Post a plain test message so the officer can confirm the channel works. */
export async function sendTestNotification(
  channelId: string,
  clanTag: string,
): Promise<boolean> {
  return postChannelEmbed(channelId, {
    title: "✅ Boost notifications connected",
    description: `[${clanTag}] Stronghold boost activations will be posted here.`,
    color: BRAND_COLOR_INT,
    footer: { text: APP_IDENTITY.NAME },
  });
}
