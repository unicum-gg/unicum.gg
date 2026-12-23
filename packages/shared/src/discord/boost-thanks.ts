import type { Region } from "@unicum.gg/wargaming";
import { APP_IDENTITY } from "../app-identity";

/**
 * The bot's thank-you when a member starts boosting our server, as raw Discord
 * API JSON (like `welcome.ts` beside it).
 *
 * Posted where everyone reads it, because the point is partly the member and
 * partly everyone else: it is how the server learns that boosting is a thing
 * people here do, and what it gives. It never asks anyone to boost. A linked
 * member is told the crest is on their profile; an unlinked one is told how to
 * get it, which is the one thing the crest can do for the link.
 */

/** Boosts the server's first collective perk needs: a tag members can wear
 * beside their name on every server, which Discord unlocks at three. */
export const SERVER_TAG_BOOSTS = 3;

const COLOR = 0xf47fff;

type LinkButton = { type: 2; style: 5; label: string; url: string };

export type BoostThanksMessage = {
  content: string;
  embeds: { title: string; description: string; color: number; footer?: { text: string } }[];
  components: { type: 1; components: LinkButton[] }[];
  allowed_mentions: { users: string[] };
};

const site = (path: string) => `${APP_IDENTITY.URL}${path}`;

export function boostThanksMessage(member: {
  id: string;
  name: string;
  account: { nickname: string; region: Region } | null;
  /** The server's boost count, this one included. */
  boosts: number;
}): BoostThanksMessage {
  const { account } = member;
  const profile = account
    ? site(`/${account.region}/players/${encodeURIComponent(account.nickname)}`)
    : null;
  const goal =
    member.boosts < SERVER_TAG_BOOSTS
      ? `${member.boosts}/${SERVER_TAG_BOOSTS} boosts towards a ${APP_IDENTITY.NAME} tag every member can wear beside their name, on every server.`
      : undefined;
  return {
    content: `<@${member.id}>`,
    embeds: [
      {
        title: `💎 ${member.name} just boosted the server`,
        description: profile
          ? `Thank you! The booster crest is on your ${APP_IDENTITY.NAME} profile now, for as long as the boost runs.`
          : `Thank you! Link your Wargaming account on ${APP_IDENTITY.NAME} and the booster crest shows on your profile, for as long as the boost runs.`,
        color: COLOR,
        ...(goal ? { footer: { text: goal } } : {}),
      },
    ],
    components: [
      {
        type: 1,
        components: [
          profile
            ? { type: 2, style: 5, label: "Your profile", url: profile }
            : { type: 2, style: 5, label: "Link my account", url: site("/api/link/discord?return=%2F") },
        ],
      },
    ],
    allowed_mentions: { users: [member.id] },
  };
}
