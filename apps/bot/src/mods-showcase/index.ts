import { ChannelType, ChannelFlags, type Client, type ForumChannel, type Message, type ThreadChannel } from "discord.js";
import { env } from "@unicum.gg/shared";
import { unicum } from "../plugins/wot/lib/sdk.js";
import { fingerprint, modPost, packPost, type ModsCatalogue, type ShowcasePost } from "./post.js";

/**
 * Keep the mods showcase in step with the site: one forum post per mod the
 * site offers, the pack pinned above them, and a tag per mod on the bugs and
 * ideas forums.
 *
 * Nothing about it is stored. The forum is the state: each post is found again
 * by the address its card links to, and a post is edited only when what it
 * would say differs from what it says, so a pass that changes nothing sends
 * nothing. Hourly, because what moves (a new release, a hub approval, a mod
 * added to the catalogue) moves on that scale, and once at start so a deploy
 * that adds a mod shows it at once.
 *
 * A mod the site stops offering keeps its post: deleting a thread deletes the
 * conversation under it, which is not ours to throw away. Tags are only ever
 * added, for the same reason: a tag in use labels posts players wrote.
 *
 * Every post is a step of its own and a refusal is said once on `#alerts`
 * (`DISCORD_ALERTS_CHANNEL_ID`), then once more when it clears: the bot needs
 * Send Messages on a forum whose members may not open posts, and the day that
 * was taken away the new Statistics post failed every hour with only the
 * container log to say so.
 *
 * Off unless `DISCORD_MODS_SHOWCASE_CHANNEL_ID` is set, which only the
 * production bot has, so a bot started locally with the same token leaves the
 * real forum alone.
 */

const EVERY_MS = 60 * 60 * 1000;
/** Discord's ceiling on a forum's tags. */
const MAX_TAGS = 20;

let running = false;

async function forum(client: Client, id: string | undefined): Promise<ForumChannel | null> {
  if (!id) return null;
  const channel = await client.channels.fetch(id).catch(() => null);
  return channel?.type === ChannelType.GuildForum ? channel : null;
}

/** The forum's posts written by the bot, by the address their card links to. */
async function readPosts(
  client: Client,
  showcase: ForumChannel,
): Promise<Map<string, { thread: ThreadChannel; starter: Message }>> {
  const [active, archived] = await Promise.all([
    showcase.threads.fetchActive(),
    showcase.threads.fetchArchived({ fetchAll: true }),
  ]);
  const posts = new Map<string, { thread: ThreadChannel; starter: Message }>();
  for (const thread of [...active.threads.values(), ...archived.threads.values()]) {
    if (thread.parentId !== showcase.id || thread.ownerId !== client.user?.id) continue;
    const starter = await thread.fetchStarterMessage().catch(() => null);
    const url = starter?.embeds[0]?.url;
    if (starter && url) posts.set(url, { thread, starter });
  }
  return posts;
}

function message(post: ShowcasePost) {
  return { embeds: post.embeds, components: post.components, allowedMentions: { parse: [] } };
}

/** Pin a post, which needs Manage Threads: a refusal is logged, not fatal. */
async function pin(thread: ThreadChannel): Promise<void> {
  await thread.pin().catch((error: unknown) => {
    console.error(`[mods-showcase] could not pin "${thread.name}":`, error instanceof Error ? error.message : error);
  });
}

/** Write one post: create it, or edit it when it says something else. */
async function writePost(
  showcase: ForumChannel,
  existing: { thread: ThreadChannel; starter: Message } | undefined,
  post: ShowcasePost,
  pinned: boolean,
): Promise<string | null> {
  if (!existing) {
    const thread = await showcase.threads.create({ name: post.name, message: message(post) });
    if (pinned) await pin(thread);
    return `created "${post.name}"`;
  }
  const { thread, starter } = existing;
  if (pinned && !thread.flags.has(ChannelFlags.Pinned)) await pin(thread);
  const current = fingerprint({
    embeds: starter.embeds.map((e) => e.toJSON()),
    components: starter.components.map((row) => row.toJSON() as { components: { label?: string; url?: string }[] }),
  });
  const changed = current !== fingerprint(post) || thread.name !== post.name;
  if (!changed) return null;
  // An archived post cannot be edited; reopening it is what a reply would do.
  if (thread.archived) await thread.setArchived(false);
  if (thread.name !== post.name) await thread.setName(post.name);
  await starter.edit(message(post));
  return `updated "${post.name}"`;
}

/** Give every mod a tag on a forum, adding what is missing and nothing else. */
async function ensureTags(channel: ForumChannel | null, catalogue: ModsCatalogue): Promise<string[]> {
  if (!channel) return [];
  const have = new Set(channel.availableTags.map((tag) => tag.name.toLowerCase()));
  const missing = catalogue.mods.map((mod) => mod.title).filter((title) => !have.has(title.toLowerCase()));
  const room = MAX_TAGS - channel.availableTags.length;
  if (missing.length === 0 || room <= 0) return [];
  const added = missing.slice(0, room);
  await channel.setAvailableTags([...channel.availableTags, ...added.map((name) => ({ name }))]);
  return added.map((name) => `tagged #${channel.name} "${name}"`);
}

/** Run one step of the sync, turning a refusal into a line rather than an abort. */
async function attempt(
  what: string,
  step: () => Promise<string | string[] | null>,
  done: string[],
  failed: string[],
): Promise<void> {
  try {
    const outcome = await step();
    if (outcome) done.push(...(Array.isArray(outcome) ? outcome : [outcome]));
  } catch (error) {
    console.error(`[mods-showcase] ${what} failed:`, error);
    failed.push(`${what}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * What was last said on `#alerts`, so a failure that repeats every hour is said
 * once, and its end is said once. In memory: a restart costs one repeated
 * warning, never a silent one.
 */
let announced: string | null = null;

async function report(client: Client, failed: string[]): Promise<void> {
  const summary = failed.length > 0 ? failed.join("\n") : null;
  if (summary === announced) return;
  const message = summary
    ? `⚠️ **#mods-showcase** is out of step with the site. What failed:\n${summary}`
    : "✅ **#mods-showcase** is in step with the site again.";
  const previous = announced;
  announced = summary;
  // Nothing was ever announced, so there is nothing to call recovered.
  if (!summary && previous === null) return;
  const channel = env.DISCORD_ALERTS_CHANNEL_ID
    ? await client.channels.fetch(env.DISCORD_ALERTS_CHANNEL_ID).catch(() => null)
    : null;
  if (!channel?.isSendable()) return;
  await channel
    .send({ content: message.slice(0, 2000), allowedMentions: { parse: [] } })
    .catch((error: unknown) => console.error("[mods-showcase] could not alert:", error));
}

export async function syncModsShowcase(client: Client): Promise<void> {
  if (running) return;
  running = true;
  const done: string[] = [];
  const failed: string[] = [];
  try {
    const showcase = await forum(client, env.DISCORD_MODS_SHOWCASE_CHANNEL_ID);
    if (!showcase) throw new Error("the forum cannot be read (deleted, or the bot cannot see it)");
    const catalogue = await unicum.mods();
    const channels = { bugs: env.DISCORD_MODS_BUGS_CHANNEL_ID, ideas: env.DISCORD_MODS_IDEAS_CHANNEL_ID };
    const posts = await readPosts(client, showcase);

    // Each post is its own step: one Discord refuses (a permission taken away,
    // a post it cannot edit) must not hold back every post after it, which is
    // how a mod added to the catalogue once went missing from the forum while
    // the hourly pass failed in silence.
    // Created last first: a forum sorted by creation date lists the newest on
    // top, so the catalogue's first mod ends up first under the pinned pack.
    const pack = packPost(catalogue);
    await attempt(`the pack post`, () => writePost(showcase, posts.get(pack.url), pack, true), done, failed);
    for (const mod of [...catalogue.mods].reverse()) {
      const post = modPost(mod, catalogue, channels);
      await attempt(`"${post.name}"`, () => writePost(showcase, posts.get(post.url), post, false), done, failed);
    }

    const [bugs, ideas] = await Promise.all([forum(client, channels.bugs), forum(client, channels.ideas)]);
    await attempt("the bugs forum's tags", () => ensureTags(bugs, catalogue), done, failed);
    await attempt("the ideas forum's tags", () => ensureTags(ideas, catalogue), done, failed);
    if (done.length > 0) console.log(`[mods-showcase] ${done.join(", ")}`);
  } catch (error) {
    console.error("[mods-showcase] sync failed:", error);
    failed.push(`the sync: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    running = false;
  }
  await report(client, failed);
}

export function startModsShowcase(client: Client): void {
  if (!env.DISCORD_MODS_SHOWCASE_CHANNEL_ID) return;
  void syncModsShowcase(client);
  setInterval(() => void syncModsShowcase(client), EVERY_MS).unref();
}
