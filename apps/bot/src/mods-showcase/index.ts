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

export async function syncModsShowcase(client: Client): Promise<void> {
  if (running) return;
  running = true;
  try {
    const showcase = await forum(client, env.DISCORD_MODS_SHOWCASE_CHANNEL_ID);
    if (!showcase) return;
    const catalogue = await unicum.mods();
    const channels = { bugs: env.DISCORD_MODS_BUGS_CHANNEL_ID, ideas: env.DISCORD_MODS_IDEAS_CHANNEL_ID };
    const posts = await readPosts(client, showcase);
    const done: string[] = [];

    // Created last first: a forum sorted by creation date lists the newest on
    // top, so the catalogue's first mod ends up first under the pinned pack.
    const pack = packPost(catalogue);
    const outcome = await writePost(showcase, posts.get(pack.url), pack, true);
    if (outcome) done.push(outcome);
    for (const mod of [...catalogue.mods].reverse()) {
      const post = modPost(mod, catalogue, channels);
      const result = await writePost(showcase, posts.get(post.url), post, false);
      if (result) done.push(result);
    }

    const [bugs, ideas] = await Promise.all([forum(client, channels.bugs), forum(client, channels.ideas)]);
    done.push(...(await ensureTags(bugs, catalogue)), ...(await ensureTags(ideas, catalogue)));
    if (done.length > 0) console.log(`[mods-showcase] ${done.join(", ")}`);
  } catch (error) {
    console.error("[mods-showcase] sync failed:", error);
  } finally {
    running = false;
  }
}

export function startModsShowcase(client: Client): void {
  if (!env.DISCORD_MODS_SHOWCASE_CHANNEL_ID) return;
  void syncModsShowcase(client);
  setInterval(() => void syncModsShowcase(client), EVERY_MS).unref();
}
