import type { GuildMember, PartialGuildMember } from "discord.js";
import {
  APP_IDENTITY,
  boostThanksMessage,
  env as sharedEnv,
  memberAccountFromNickname,
} from "@unicum.gg/shared";
import { env } from "./env.js";

const apiBase = env.UNICUM_API_URL ?? `${APP_IDENTITY.URL}/api`;

/**
 * A member of OUR server started or stopped boosting it.
 *
 * Either way the API re-reads them at once, so the crest on their profile
 * follows the boost now rather than at the hourly pass. A boost that starts
 * is also thanked in `DISCORD_BOOST_THANKS_CHANNEL_ID`.
 *
 * Told apart from every other member update by `premiumSince` moving, which
 * needs the member's previous state: the bot fetches our server's members once
 * it is ready (`cacheOurMembers`), and an update for one it never held arrives
 * partial and is skipped rather than guessed at, since a guess either thanks a
 * booster twice or not at all.
 */
export async function onMemberUpdate(
  before: GuildMember | PartialGuildMember,
  after: GuildMember,
): Promise<void> {
  const guildId = sharedEnv.DISCORD_GUILD_ID;
  if (!guildId || after.guild.id !== guildId || before.partial) return;
  const started = !before.premiumSince && Boolean(after.premiumSince);
  const stopped = Boolean(before.premiumSince) && !after.premiumSince;
  if (!started && !stopped) return;

  resync(after.id);
  if (!started) return;

  const channelId = sharedEnv.DISCORD_BOOST_THANKS_CHANNEL_ID;
  const channel = channelId ? await after.guild.channels.fetch(channelId).catch(() => null) : null;
  if (!channel?.isSendable()) return;
  const message = boostThanksMessage({
    id: after.id,
    name: after.displayName,
    account: memberAccountFromNickname(after.nickname),
    boosts: after.guild.premiumSubscriptionCount ?? 1,
  });
  await channel
    .send({
      content: message.content,
      embeds: message.embeds,
      components: message.components,
      allowedMentions: message.allowed_mentions,
    })
    .then(() => console.log(`[bot] thanked ${after.user.tag} for boosting`))
    .catch((err: unknown) => console.warn("[bot] boost thanks failed:", err));
}

/** Hold our server's members, so a boost has a previous state to compare. */
export async function cacheOurMembers(guilds: { fetch(id: string): Promise<{ members: { fetch(): Promise<unknown> } }> }): Promise<void> {
  const guildId = sharedEnv.DISCORD_GUILD_ID;
  if (!guildId) return;
  try {
    const guild = await guilds.fetch(guildId);
    await guild.members.fetch();
  } catch (err) {
    console.warn("[bot] could not load our server's members:", err);
  }
}

function resync(discordUserId: string): void {
  fetch(`${apiBase}/internal/discord/member`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${sharedEnv.CRON_SECRET}`,
    },
    body: JSON.stringify({ discordUserId }),
    signal: AbortSignal.timeout(15_000),
  }).catch((err: unknown) => console.warn("[bot] member resync failed:", err));
}
