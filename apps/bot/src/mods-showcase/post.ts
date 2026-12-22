import type { Unicum } from "@unicum.gg/sdk";
import { APP_IDENTITY } from "@unicum.gg/shared/app-identity";

/**
 * The posts of the mods showcase, as raw Discord API JSON.
 *
 * One post per mod the site offers, built from `GET /mods` and nothing else:
 * the words are the mod page's own, so a mod added to the site's catalogue
 * gets its post, and a sentence reworded there is reworded here, with nothing
 * written twice. The pack leads the forum as a pinned post of its own, since it
 * is what the catalogue offers first.
 *
 * Each post is found again by the address its card links to (`/mods/<key>`,
 * `/mods` for the pack), which is why that address is the card's `url` and
 * not a detail: it is the only key the sync needs, so the forum holds the
 * whole state and nothing is stored anywhere else.
 */

export type ModsCatalogue = Awaited<ReturnType<Unicum["mods"]>>;
export type ModsEntry = ModsCatalogue["mods"][number];

type Field = { name: string; value: string; inline?: boolean };
type Embed = {
  color?: number;
  author?: { name: string };
  title?: string;
  url: string;
  description?: string;
  fields?: Field[];
  footer?: { text: string };
  image?: { url: string };
};
type LinkButton = { type: 2; style: 5; label: string; url: string };

export type ShowcasePost = {
  /** The thread's name in the forum. */
  name: string;
  /** What the card links to, and what the sync recognises the post by. */
  url: string;
  embeds: Embed[];
  components: { type: 1; components: LinkButton[] }[];
};

export type ShowcaseChannels = { bugs?: string; ideas?: string };

/** The mods' release colour, the one `#mods-changelogs` cards wear. */
const COLOR = 0xa855f7;
/** Discord draws up to four pictures sharing a card's url as one gallery. */
const GALLERY = 4;

const button = (label: string, url: string): LinkButton => ({ type: 2, style: 5, label, url });

/** The client an archive was built for, read off its name (`..._wot_2.4.2.2.zip`). */
function clientOf(archive: string | null): string | null {
  return archive ? (/_wot_([\d.]+)\.zip$/.exec(archive)?.[1] ?? null) : null;
}

function versionLine(version: string | null, archive: string | null): string | null {
  if (!version) return null;
  const client = clientOf(archive);
  return client ? `${version} · World of Tanks ${client}` : version;
}

/** Where to talk about a mod, as channel mentions, which resolve in a field. */
function feedbackField(channels: ShowcaseChannels): Field | null {
  const parts = [
    channels.bugs ? `bugs in <#${channels.bugs}>` : null,
    channels.ideas ? `ideas in <#${channels.ideas}>` : null,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return {
    name: "Feedback",
    value: `Talk about it in this thread. Post ${parts.join(", ")}, with this mod's tag.`,
  };
}

/** One mod's post: the cover (or its first screenshot) then a gallery. */
export function modPost(
  mod: ModsEntry,
  catalogue: ModsCatalogue,
  channels: ShowcaseChannels,
): ShowcasePost {
  const name = `${APP_IDENTITY.NAME} ${mod.title}`;
  const pictures = [...(mod.cover ? [mod.cover] : []), ...mod.screenshots.map((shot) => shot.url)];
  const version = versionLine(catalogue.latest, mod.archive);
  const fields: Field[] = [
    { name: "What it does", value: mod.features.map((line) => `• ${line}`).join("\n") },
    ...(version ? [{ name: "Version", value: version, inline: true }] : []),
    {
      name: "On WGMods",
      value: mod.hub.version ?? "Waiting for Wargaming's review",
      inline: true,
    },
    { name: "Free and open source", value: `[Source code](${catalogue.source})`, inline: true },
  ];
  const feedback = feedbackField(channels);
  if (feedback) fields.push(feedback);

  return {
    name: mod.title,
    url: mod.url,
    embeds: [
      {
        color: COLOR,
        author: { name: `${APP_IDENTITY.NAME} mods` },
        title: name,
        url: mod.url,
        description: mod.tagline,
        fields,
        ...(pictures[0] ? { image: { url: pictures[0] } } : {}),
      },
      ...pictures.slice(1, GALLERY).map((url) => ({ url: mod.url, image: { url } })),
    ],
    components: [
      {
        type: 1,
        components: [
          button("Download", mod.url),
          // A hub page with nothing approved answers 404 to everyone but its
          // owner, so it is only linked once Wargaming has approved a version.
          ...(mod.hub.version ? [button("On WGMods", mod.hub.url)] : []),
          button("All mods", catalogue.url),
        ],
      },
    ],
  };
}

/** The pinned post: the pack, and every mod it installs. */
export function packPost(catalogue: ModsCatalogue): ShowcasePost {
  const version = versionLine(catalogue.latest, catalogue.pack.archive);
  const fields: Field[] = [
    {
      name: "In the pack",
      value: catalogue.mods.map((mod) => `• [${mod.title}](${mod.url}): ${mod.tagline}`).join("\n"),
    },
    ...(version ? [{ name: "Version", value: version, inline: true }] : []),
    {
      name: "On WGMods",
      value: catalogue.pack.hub.version ?? "Waiting for Wargaming's review",
      inline: true,
    },
    { name: "Free and open source", value: `[Source code](${catalogue.source})`, inline: true },
  ];
  return {
    name: "The pack: every mod in one install",
    url: catalogue.url,
    embeds: [
      {
        color: COLOR,
        author: { name: `${APP_IDENTITY.NAME} mods` },
        title: `The ${APP_IDENTITY.NAME} pack`,
        url: catalogue.url,
        description: catalogue.pack.intro,
        fields,
        footer: { text: "One post per mod below: open it to see it in action and talk about it." },
      },
    ],
    components: [
      {
        type: 1,
        components: [
          button("Get the pack", catalogue.url),
          ...(catalogue.pack.hub.version ? [button("On WGMods", catalogue.pack.hub.url)] : []),
        ],
      },
    ],
  };
}

/**
 * What a post shows, reduced to the parts we write, so a post read back from
 * Discord (which adds sizes, proxies and types) compares equal to the one we
 * would send when nothing changed.
 */
export function fingerprint(post: {
  embeds: readonly {
    title?: string | null;
    url?: string | null;
    description?: string | null;
    author?: { name: string } | null;
    footer?: { text: string } | null;
    image?: { url: string } | null;
    fields?: readonly { name: string; value: string; inline?: boolean }[];
  }[];
  components: readonly { components: readonly { label?: string | null; url?: string | null }[] }[];
}): string {
  return JSON.stringify({
    embeds: post.embeds.map((e) => [
      e.title ?? null,
      e.url ?? null,
      e.description ?? null,
      e.author?.name ?? null,
      e.footer?.text ?? null,
      e.image?.url ?? null,
      (e.fields ?? []).map((f) => [f.name, f.value, Boolean(f.inline)]),
    ]),
    buttons: post.components.flatMap((row) => row.components.map((c) => [c.label ?? null, c.url ?? null])),
  });
}
