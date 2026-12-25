import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  type GuildTextBasedChannel,
  InteractionContextType,
  MessageFlags,
  type NewsChannel,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";
import type { DixtSlashCommandBuilder } from "dixt";
import { APP_IDENTITY, BRAND_COLOR_INT, env as sharedEnv } from "@unicum.gg/shared";
import { env } from "../../../env.js";
import { en, localized } from "../lib/localizations.js";

/** The announcement channels of our server another server can follow. */
enum Feed {
  TankChanges = "tank-changes",
  MapChanges = "map-changes",
  MarkRecords = "mark-records",
}

const FEED_CHANNEL: Record<Feed, string | undefined> = {
  [Feed.TankChanges]: sharedEnv.DISCORD_TANK_CHANGES_CHANNEL_ID,
  [Feed.MapChanges]: sharedEnv.DISCORD_MAP_CHANGES_CHANNEL_ID,
  [Feed.MarkRecords]: sharedEnv.DISCORD_MARK_RECORDS_CHANNEL_ID,
};

/** What the confirmation says a followed channel will receive. */
const FEED_PROMISE: Record<Feed, string> = {
  [Feed.TankChanges]:
    "Every balance change will land there, buffs and nerfs per vehicle, once an update or a Common Test settles.",
  [Feed.MapChanges]:
    "Every map change will land there: reworks, moved bases and spawns, maps added and removed.",
  [Feed.MarkRecords]:
    "Every new fastest three marks on a vehicle will land there, within minutes of it happening.",
};

/** Only the feeds this deployment has a channel for are offered. */
const FEEDS = (Object.values(Feed) as Feed[]).filter((f) => FEED_CHANNEL[f]);

const isFeed = (v: string): v is Feed => (FEEDS as string[]).includes(v);

/** Following needs a webhook in the destination channel, on both sides. */
const NEEDED = PermissionFlagsBits.ViewChannel | PermissionFlagsBits.ManageWebhooks;

/**
 * Re-adds the bot to this server with the permissions a follow needs. The
 * install itself asks for none (`/api/discord/install`), since every other
 * command only answers interactions, and asking every installer for Manage
 * Webhooks to serve the few who follow a feed would cost installs.
 */
function grantUrl(guildId: string): string {
  const url = new URL("https://discord.com/oauth2/authorize");
  url.searchParams.set("client_id", env.DIXT_APPLICATION_ID);
  url.searchParams.set("scope", "bot applications.commands");
  url.searchParams.set("permissions", NEEDED.toString());
  url.searchParams.set("guild_id", guildId);
  url.searchParams.set("disable_guild_select", "true");
  return url.toString();
}

const linkRow = (...links: { label: string; url: string }[]) =>
  new ActionRowBuilder<ButtonBuilder>().addComponents(
    links.map(({ label, url }) =>
      new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(label).setURL(url),
    ),
  );

async function follow(interaction: ChatInputCommandInteraction<"cached">): Promise<void> {
  const raw = interaction.options.getString("feed", true);
  if (!isFeed(raw)) {
    await interaction.editReply("Unknown feed.");
    return;
  }
  const feed = raw;
  const target = (interaction.options.getChannel("channel") ??
    interaction.channel) as GuildTextBasedChannel | null;
  if (!target || target.type !== ChannelType.GuildText) {
    await interaction.editReply("Pick a text channel to post the feed in.");
    return;
  }

  // The command is hidden from members without Manage Webhooks, but a server
  // can override that per channel, so the destination itself is what counts.
  const member = await interaction.guild.members.fetch(interaction.user.id);
  if (!target.permissionsFor(member).has(PermissionFlagsBits.ManageWebhooks)) {
    await interaction.editReply(
      `❌ You need **Manage Webhooks** on ${target} to follow a feed there.`,
    );
    return;
  }
  const me = interaction.guild.members.me;
  if (!me || !target.permissionsFor(me).has(NEEDED)) {
    await interaction.editReply({
      content: `❌ ${APP_IDENTITY.NAME} needs **Manage Webhooks** on ${target} to post the feed there. Grant it below, or on that channel in its settings, then run /follow again.`,
      components: [
        linkRow({ label: "Grant the permission", url: grantUrl(interaction.guildId) }),
      ],
    });
    return;
  }

  try {
    const source = (await interaction.client.channels.fetch(
      FEED_CHANNEL[feed] as string,
    )) as NewsChannel;
    await source.addFollower(target.id, `/follow by ${interaction.user.tag}`);
  } catch (err) {
    console.error(`[bot] /follow ${feed} into ${target.id} failed:`, err);
    await interaction.editReply(
      "Discord refused the follow. The channel may already hold its maximum of webhooks; try another one, or try again in a moment.",
    );
    return;
  }
  console.log(`[bot] ${interaction.guild.name} follows #${feed} in #${target.name}`);

  const embed = new EmbedBuilder()
    .setColor(BRAND_COLOR_INT)
    .setDescription(
      [
        `✅ ${target} now follows ${APP_IDENTITY.NAME} **#${feed}**`,
        "",
        FEED_PROMISE[feed],
        "",
        "-# Stop anytime: Server Settings → Integrations → Channels Followed.",
      ].join("\n"),
    );
  await interaction.editReply({
    embeds: [embed],
    components: [
      linkRow({ label: `${APP_IDENTITY.NAME} Discord`, url: APP_IDENTITY.DISCORD_INVITE_URL }),
    ],
  });
}

/**
 * `/follow <feed> [channel]`: subscribes a channel of this server to one of our
 * announcement channels, Discord's own "Follow", done by the bot so the admin
 * never has to join our server to press the button. The cards then arrive
 * under our server's name, which is the one way the bot can carry our server
 * into others.
 */
export const followCommand: DixtSlashCommandBuilder = {
  data: new SlashCommandBuilder()
    .setName("follow")
    .setDescription(en("follow.description"))
    .setDescriptionLocalizations(localized("follow.description"))
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageWebhooks)
    .addStringOption((o) =>
      o
        .setName("feed")
        .setDescription(en("follow.feed"))
        .setDescriptionLocalizations(localized("follow.feed"))
        .setRequired(true)
        .addChoices(
          ...FEEDS.map((f) => ({
            name: en(`follow.feeds.${f}`),
            name_localizations: localized(`follow.feeds.${f}`),
            value: f,
          })),
        ),
    )
    .addChannelOption((o) =>
      o
        .setName("channel")
        .setDescription(en("follow.channel"))
        .setDescriptionLocalizations(localized("follow.channel"))
        .addChannelTypes(ChannelType.GuildText),
    ),
  execute: async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (!interaction.inCachedGuild()) {
      await interaction.reply({
        content: "Run /follow in a server.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await follow(interaction);
  },
};

/**
 * The line under a stats reply telling whoever could use it that /follow
 * exists. Only to members who may run it, and never on our own server, where
 * the channels are right there.
 */
export function followHint(interaction: ChatInputCommandInteraction): string | undefined {
  if (!interaction.inGuild() || interaction.guildId === sharedEnv.DISCORD_GUILD_ID) return;
  if (!FEEDS.length) return;
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageWebhooks)) return;
  return "-# Get tank changes in this server automatically: /follow";
}
