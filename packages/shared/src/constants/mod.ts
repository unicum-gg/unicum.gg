/**
 * How long the site may go on offering a mod release GitHub has replaced.
 *
 * Two windows add up to it, and both are kept short for one reason: the release
 * is announced on Discord, and the announcement's Download button opens
 * `/mods`. A reader who clicks it and is handed the previous version has been
 * told about an update the page then refuses to give them.
 *
 * The first is the web's cache of the newest release (`services/mod/versions`),
 * the second the `/mods` pages' own `revalidate`, which has to be written as a
 * literal there (Next reads segment config statically) and must stay equal to
 * `MOD_PAGES_REVALIDATE_SECONDS`.
 *
 * Invalidating on demand when a release lands was the obvious alternative, and
 * does not hold on this stack: Next keeps which tags were revalidated in the
 * memory of the process that was told, and the ISR handler keeps a hot copy of
 * each page in every PM2 worker, so `revalidatePath` reaches one worker of the
 * cluster and the others go on serving their own copy for the rest of its hour.
 */
export const MOD_RELEASE_CACHE_SECONDS = 300;

/** The `/mods` pages' `revalidate`. See `MOD_RELEASE_CACHE_SECONDS`. */
export const MOD_PAGES_REVALIDATE_SECONDS = 300;

/**
 * How old a release must be before Discord is told about it: both windows
 * above have then run out, so the page the announcement links to already
 * offers it. Two minutes of margin cover the render itself.
 */
export const MOD_RELEASE_SETTLE_MS =
  (MOD_RELEASE_CACHE_SECONDS + MOD_PAGES_REVALIDATE_SECONDS + 120) * 1000;
