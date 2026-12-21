import { ChangelogProduct, env, MOD_RELEASE_SETTLE_MS } from "@unicum.gg/shared";
import { discordBotEnabled } from "@unicum.gg/core/discord";
import {
  type Announcement,
  postAnnouncement,
} from "@unicum.gg/core/discord/announce";
import { readChangelogState, writeLastPublished } from "../state";
import { renderModAnnouncement } from "./message";
import { listPublishedReleases, releasesAfter } from "./releases";
import type { ModRelease } from "./releases";

/**
 * Announces the mod's releases to Discord: read what is published, keep what
 * landed since the last announcement, post each one as its author wrote it,
 * remember how far we got.
 *
 * No model and no OpenAI key, unlike the site's digest beside it. The site's
 * source is a commit log, which needs someone to decide what was user-visible
 * and say it in a player's words. The mod's source is a release whose notes are
 * already that, so the only work left is the shape of the message.
 */

export enum ModChangelogOutcome {
  /** Announced to the channel. */
  Posted = "posted",
  /** The repository has no published release at all. */
  NoReleases = "no-releases",
  /** Nothing new since the last announcement. */
  UpToDate = "up-to-date",
  /** The marker was absent or unknown, so it was set to the newest release
   * without announcing anything. */
  Seeded = "seeded",
  /** Rendered but not sent (dry run). */
  DryRun = "dry-run",
  /** GitHub or Discord did not answer, and the marker stays where it was. */
  Failed = "failed",
}

export type ModChangelogResult = {
  outcome: ModChangelogOutcome;
  /** Versions announced, in the order they went out. */
  versions: string[];
  /** The rendered announcements, one per release this run had to announce. */
  announcements?: Announcement[];
};

export function modChangelogEnabled(): boolean {
  return discordBotEnabled() && Boolean(env.DISCORD_MOD_CHANGELOG_CHANNEL_ID);
}

/**
 * Posts one release and records it.
 *
 * The marker moves per release rather than once at the end of the run, because
 * a run can carry more than one (a release and the hotfix behind it) and a
 * failure on the second must not replay the first. The release counts as
 * announced once its card is posted: its thread is best-effort, and reposting
 * the card because the thread failed would tell the channel the same thing
 * twice.
 */
async function announce(release: ModRelease): Promise<boolean> {
  const announcement = renderModAnnouncement(release);
  if (!announcement) return true;
  const posted = await postAnnouncement(
    env.DISCORD_MOD_CHANGELOG_CHANNEL_ID!,
    announcement,
  );
  if (!posted) {
    console.error(
      `[mod-changelog] ${release.version} did not post, the marker stays put`,
    );
    return false;
  }
  await writeLastPublished(ChangelogProduct.Mod, release.tag);
  return true;
}

/** The announcements a list of releases renders to, skipping the note-less. */
function render(releases: ModRelease[]): Announcement[] {
  return releases
    .map(renderModAnnouncement)
    .filter((a): a is Announcement => a !== null);
}

export async function publishModChangelog(
  options: { dryRun?: boolean } = {},
): Promise<ModChangelogResult> {
  const state = await readChangelogState(ChangelogProduct.Mod);
  const releases = await listPublishedReleases();
  // Null is "GitHub did not answer". Read as an empty list it would reseed the
  // marker off nothing, and the next real release would be the only one the
  // channel ever hears about.
  if (releases === null) {
    return { outcome: ModChangelogOutcome.Failed, versions: [] };
  }
  if (releases.length === 0) {
    return { outcome: ModChangelogOutcome.NoReleases, versions: [] };
  }

  const newest = releases.at(-1)!;
  const after = releasesAfter(releases, state?.ref ?? null);
  // A release younger than the site's caches is held for a later tick, because
  // the card's Download button opens `/mods` and that page would still hand out
  // the previous version (see `MOD_RELEASE_SETTLE_MS`). The list is oldest
  // first, so what is kept is a prefix, and the marker never jumps a release
  // that has not gone out. A dry run previews everything, held or not.
  const settledBy = Date.now() - MOD_RELEASE_SETTLE_MS;
  const pending =
    after && !options.dryRun
      ? after.filter((release) => release.publishedAt.getTime() <= settledBy)
      : after;
  if (after && pending && pending.length < after.length) {
    console.log(
      `[mod-changelog] holding ${after
        .slice(pending.length)
        .map((release) => release.version)
        .join(", ")} until /mods offers it`,
    );
  }

  // No marker, or one naming a tag that is gone. Record where we are and say
  // nothing: the first run of this feature would otherwise announce four
  // releases at once, the newest of them a fortnight old, as though the mod had
  // just shipped all of it. The next release is the first the channel hears
  // about, which is what switching an announcer on should mean.
  if (pending === null) {
    const reason = state ? `${state.ref} is gone from GitHub` : "no marker yet";
    if (options.dryRun) {
      // The one path a person reads directly, and "seeded" would show them
      // nothing. Preview the newest release so the rendering can be checked
      // before the feature is ever armed.
      return {
        outcome: ModChangelogOutcome.DryRun,
        versions: [newest.version],
        announcements: render([newest]),
      };
    }
    console.log(
      `[mod-changelog] ${reason}, marking ${newest.tag} as the starting point without announcing it`,
    );
    await writeLastPublished(ChangelogProduct.Mod, newest.tag);
    return { outcome: ModChangelogOutcome.Seeded, versions: [] };
  }

  // A release with no notes is not announced, and does not hold the queue
  // behind it: `release.yml` writes "No changelog entry for x.y.z." when the
  // CHANGELOG has no section, which is a sentence for whoever cut the release
  // and not an update for a channel.
  const announceable = pending.filter(
    (release) => renderModAnnouncement(release) !== null,
  );

  if (announceable.length === 0) {
    if (pending.length > 0 && !options.dryRun) {
      // Consume them, or every later run re-reads the same note-less releases.
      await writeLastPublished(ChangelogProduct.Mod, pending.at(-1)!.tag);
    }
    return {
      outcome: options.dryRun
        ? ModChangelogOutcome.DryRun
        : ModChangelogOutcome.UpToDate,
      versions: [],
      announcements: options.dryRun ? render([newest]) : undefined,
    };
  }

  if (options.dryRun) {
    return {
      outcome: ModChangelogOutcome.DryRun,
      versions: announceable.map((release) => release.version),
      announcements: render(announceable),
    };
  }

  const announced: string[] = [];
  for (const release of announceable) {
    if (!(await announce(release))) {
      // Whatever went out before this stays recorded, so the next run resumes
      // at the one that failed rather than starting over.
      return {
        outcome: announced.length > 0
          ? ModChangelogOutcome.Posted
          : ModChangelogOutcome.Failed,
        versions: announced,
      };
    }
    announced.push(release.version);
  }

  return {
    outcome: ModChangelogOutcome.Posted,
    versions: announced,
    announcements: render(announceable),
  };
}
