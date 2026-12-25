import { APP_IDENTITY, ChangelogProduct, env } from "@unicum.gg/shared";
import { AnnouncementColor } from "@unicum.gg/core/discord/announce";

/**
 * A changelog written from the repository's commit log, and everything that
 * differs between two of them: which commits it reads, who it is written for,
 * where it is posted and what its card looks like.
 *
 * There are two. The site's digest reads every commit, and the bot's reads the
 * commits that touched the bot, because the bot has users the site does not
 * (a server admin who installed it and has never opened unicum.gg) and its
 * changes were either lost in the site's digest or, being a slash command,
 * dropped by a writer told to write about pages. The pipeline under them (the
 * GitHub read, the model, the card, the marker, the catch-up) is one.
 */
export type CommitFeed = {
  product: ChangelogProduct;
  /** What the logs call it. */
  label: string;
  /** Repository paths a commit must touch to belong here. Absent reads every
   * commit, which is the site's digest. */
  paths?: string[];
  /** How far back the very first run reaches, before any marker exists. */
  firstRunHours: number;
  channelId: () => string | undefined;
  roleId: () => string | undefined;
  /** The cron expression, read when the cron is scheduled. */
  schedule: () => string;
  /** The writer's opening paragraph: what the product is and who reads it. */
  audience: string;
  /** Extra rules for the writer, after the shared ones. */
  rules: string[];
  card: {
    color: AnnouncementColor;
    author: string;
    title: string;
    url: string;
    button: { label: string; url: string };
  };
};

/** The week a digest covers, plus a day of slack for a tick that ran late. */
const WEEK_HOURS = 8 * 24;

export const WEB_FEED: CommitFeed = {
  product: ChangelogProduct.Web,
  label: "changelog",
  firstRunHours: WEEK_HOURS,
  channelId: () => env.DISCORD_CHANGELOG_CHANNEL_ID,
  roleId: () => env.DISCORD_WEBSITE_UPDATES_ROLE_ID,
  // Thursdays at 18:00, one digest a week rather than one a day: a day of work
  // is a handful of entries and reads as noise in a community channel, a week
  // of it reads as an update.
  schedule: () => env.CHANGELOG_CRON || "0 18 * * 4",
  audience: `You write the public changelog for ${APP_IDENTITY.NAME}, a free World of Tanks stats site (player, clan and tank statistics, ratings like WN8, leaderboards and a public API). It is posted in the community's Discord.`,
  rules: [
    "The Discord bot has a changelog of its own. Leave out the changes that are only about the bot (its slash commands, its replies, what it posts in Discord servers).",
    "Name pages by their path in backticks (`/eu/tanks`, `/docs`) when the change is about a specific page.",
  ],
  card: {
    color: AnnouncementColor.Website,
    author: `${APP_IDENTITY.NAME} · Website update`,
    title: "What's new this week",
    url: `${APP_IDENTITY.URL}/`,
    button: { label: `Open ${APP_IDENTITY.NAME}`, url: `${APP_IDENTITY.URL}/` },
  },
};

export const BOT_FEED: CommitFeed = {
  product: ChangelogProduct.Bot,
  label: "bot-changelog",
  // The bot's code, and the English strings its commands are described with,
  // which live in the site's locale tree so the translation workflow covers
  // them.
  paths: ["apps/bot", "apps/web/src/locales/en/bot"],
  // The first post introduces the channel, so it covers the last two months
  // rather than one week: the bot lands a few commits a month, and a first
  // card holding one line says the channel is empty.
  firstRunHours: 60 * 24,
  channelId: () => env.DISCORD_BOT_CHANGELOG_CHANNEL_ID,
  roleId: () => env.DISCORD_BOT_UPDATES_ROLE_ID,
  // Half an hour after the site's, so the two never land on the same minute.
  schedule: () => env.BOT_CHANGELOG_CRON || "30 18 * * 4",
  audience: `You write the public changelog for the ${APP_IDENTITY.NAME} Discord bot, which answers World of Tanks questions with slash commands (/player, /clan, /tank, /maps and others) in any Discord server that installs it. It is posted in the community's Discord and read by the people who use the bot, including server admins who installed it in their own server.`,
  rules: [
    "Only write about what the bot itself does in Discord: its slash commands, their options and replies, the cards it posts and the messages it sends. Every entry must name something that happens inside Discord.",
    "The commits were picked because they touched the bot's code, so many of them also shipped a website feature, and their subject names that feature (a page, a profile crest, a column on the site, a leaderboard). Write only the part the bot does. If the subject says nothing about what the bot does, leave the commit out entirely rather than describing the website change.",
    "Under each commit are its details and the bot's files it changed. Write the entry from what the details say the bot does, not from the subject: a commit named after a website feature whose details say the bot thanks new boosters is a change to the bot's messages (\"A thank-you message when someone boosts the server\"), never the website feature itself.",
    "Leave out what only the staff sees: the moderation queue, review cards, alerts and logs posted to private channels.",
    "Name commands as they are typed, in backticks (`/player`, `/follow`), and say what they do in a few words when they are new.",
  ],
  card: {
    color: AnnouncementColor.Bot,
    author: `${APP_IDENTITY.NAME} · Bot update`,
    title: "What's new in the bot",
    url: `${APP_IDENTITY.URL}/bot`,
    button: {
      label: "Add the bot to your server",
      url: `${APP_IDENTITY.URL}/api/discord/install`,
    },
  },
};

export const COMMIT_FEEDS = [WEB_FEED, BOT_FEED];
