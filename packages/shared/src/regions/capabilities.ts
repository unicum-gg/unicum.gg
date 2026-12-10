import { Region, REGIONS, type ServedRegion } from "@unicum.gg/wargaming";

/**
 * What a region is able to serve, section by section.
 *
 * Being served used to be one boolean: a region was in `REGIONS` or it was
 * not, and that single list decided BOTH which `/{region}/...` URLs resolve
 * AND which regions every cron loops over. That holds only while every region
 * is fed the same way, which stopped being true the moment RU and CN came up:
 * both are reachable through the game portal with no `application_id`, so
 * their clans, players and tournaments are readable, while the documented API
 * that `wgn/servers/info` lives on is not. A region there is neither off nor
 * fully on, and expressing that as one flag means either serving pages with no
 * data behind them or serving nothing at all.
 *
 * So a region declares what it can do, and each page and each cron asks for
 * the one capability it needs rather than assuming that served means complete.
 */
export enum RegionCapability {
  /**
   * Tanks, maps, crew skills, equipment and field modifications: everything
   * derived from the game client through the wot-src mirror. It needs no key
   * and no account, which is why it is the capability a new region opens with.
   */
  Encyclopedia = "encyclopedia",
  /** Player profiles, snapshots, leaderboards, distributions and ratings. */
  Players = "players",
  /** Clan pages, membership, clan leaderboards and Global Map history. */
  Clans = "clans",
  /**
   * Strongholds and Advances, which ride a host of their own (`wgsh-*`) and
   * can therefore be absent on a region whose clans we otherwise read.
   */
  Stronghold = "stronghold",
  /**
   * Cluster population: the live counter and the whole `/servers` history.
   * The narrowest of them all, since `wgn/servers/info` has no portal
   * equivalent, so a region without a key cannot have it at any price.
   */
  Servers = "servers",
  /** The tournament system mirrored from `tmsis`. */
  Tournaments = "tournaments",
  /** Onslaught standings, captures and crests. */
  Onslaught = "onslaught",
  /**
   * Signing in with the realm's own account system. Its own capability rather
   * than a consequence of serving players, because the identity provider is
   * not Wargaming everywhere: RU accounts live at Lesta and CN accounts at
   * 360, so a realm whose profiles we read is not necessarily one we can log
   * anybody into.
   */
  Login = "login",
  /**
   * The Maneuvers stronghold event's boards.
   *
   * Apart from `Stronghold` because it is not read from that host, nor from
   * any Wargaming endpoint: the feeder spends a session token taken from a
   * game client, per realm, and a realm nobody has deposited one for records
   * nothing at all. So this is capability as "somebody is feeding it" rather
   * than "the data exists somewhere", which is the one case the other eight
   * do not cover.
   */
  Maneuvers = "maneuvers",
  /**
   * Battle reports, their loadouts and the economy panels built on them.
   *
   * These come from our own mod, uploaded by the players who run it, so this
   * one does not depend on Wargaming at all: it depends on having readers on
   * that realm who installed it. A realm can therefore serve every player
   * page and hold not one battle.
   */
  Battles = "battles",
  /**
   * Walking the realm's whole player base in the background, as opposed to
   * serving the players a reader asked for.
   *
   * Apart from `Players` because the two cost entirely different things. A
   * player PAGE is a read of our own tables plus, at worst, one refresh of the
   * account somebody just looked up, and the boards, distributions, coverage
   * trends and percentiles built on it are SQL over what we already hold. The
   * SWEEP is the four jobs that read accounts nobody asked for: the snapshot
   * pipeline, the weekly discovery walk, the clan-history spider that fires
   * once per never-before-seen account, and the marks refresh past the board's
   * own published depth. On a realm with a key of its own the distinction buys
   * nothing, since the budget covers both, and the two lists are identical
   * there. On a realm reading through a credential measured in one request a
   * second it is the whole question.
   *
   * Measured on China over twenty minutes of worker log, 2026-12-02: 1,015
   * quota refusals, 482 of them the spider and 459 the pipeline, against 74
   * for every clan call put together. The clan drain was managing 42 clans an
   * hour against a queue of 30,276 while the spider added 90 an hour to it, so
   * the backlog was growing rather than draining and the realm would never
   * have finished coming up. With the sweep off, a drain tick is bound by the
   * portal rather than by a bucket it shares with the player side: five clans,
   * ten portal calls at one a second, about 1,600 clans an hour.
   *
   * What it costs on such a realm is said plainly, because it is not nothing:
   * a player row is then refreshed when somebody opens it and not before, so
   * the 24h/7d/30d columns stay empty until a second snapshot lands, and the
   * clan history behind a profile is read on the page view rather than warmed
   * ahead of it. Both are visible on the page, which already says when each
   * figure was read.
   *
   * That measurement is history rather than China's state: the realm was held
   * without the sweep from 2026-12-02 until its clan list had landed, and has
   * had it since 2026-12-10. `REGION_CAPABILITIES` is what says so, and the
   * CN entry carries what the return rests on.
   */
  PlayerSweep = "player-sweep",
}

const EVERYTHING = Object.freeze(
  Object.values(RegionCapability),
) as readonly RegionCapability[];

/**
 * What each realm serves today.
 *
 * Keyed on `Region` rather than on `ServedRegion` so a realm can declare its
 * capabilities BEFORE it is served, which is what lets a region be brought up
 * one section at a time instead of in one commit. The record being total is
 * the guard that matters: adding a member to `Region` fails to compile until
 * it says what it serves, so a new realm can never arrive silently claiming
 * everything.
 *
 * Nothing is derived from the environment, deliberately. A stray variable must
 * not be able to switch a region on, and a capability that is absent here is
 * absent everywhere, whatever a key or a table might make possible.
 */
export const REGION_CAPABILITIES: Record<Region, readonly RegionCapability[]> =
  {
    [Region.EU]: EVERYTHING,
    [Region.NA]: EVERYTHING,
    [Region.ASIA]: EVERYTHING,
    // China serves six of the eight, and which six was measured endpoint by
    // endpoint on 2026-12-01 rather than inferred from the realm. The two it
    // lacks are absences at the source: `wgn/servers/info` answers
    // SOURCE_NOT_AVAILABLE there, the same outage EU/NA/Asia sat under for
    // fourteen days in October, so it may well return on its own; and
    // Onslaught has no portal page at all, its board being captured by a
    // feeder we run per realm rather than read from anywhere.
    //
    // What the other six rest on, since the realm answers on three different
    // surfaces and reading only the documented API is what made an earlier
    // pass declare half of this dead: Players and Clans on the documented API
    // (nickname search, account/info, tanks/stats, achievements, 32,319
    // clans), Clans additionally on the portal's own claninfo (rating,
    // position, treasury), Stronghold on the dedicated `wgsh-wotcn360` host
    // (elo per vehicle tier), Tournaments on the tmsis lobby (1,310 settled),
    // Login on the OpenID flow the realm serves through its operator's
    // account system, and the Encyclopedia as before.
    //
    // The Encyclopedia stops being the trap it was in November, when it was
    // served alone for a day and withdrawn: its catalogue is a strict subset
    // of Europe's and every `stats` was null for want of a player to
    // aggregate. Players is what fills those figures in, so the section now
    // answers something `/eu` does not.
    [Region.CN]: [
      RegionCapability.Encyclopedia,
      RegionCapability.Players,
      RegionCapability.Clans,
      RegionCapability.Stronghold,
      RegionCapability.Tournaments,
      RegionCapability.Login,
      // `PlayerSweep` came back on 2026-12-10, on the condition this comment
      // used to state: the clan list has finished landing. Measured that day,
      // the roster gap is 0 of 32,302 tracked clans, against 9,198 on
      // 2026-12-05, and the rotation closes its 24h cycle with a minute to
      // spare, so the clan drain that the 2026-12-02 measurement found starved
      // no longer needs the budget it was starved of.
      //
      // What the sweep itself needs is the DOCUMENTED api, and that is where
      // the room is: the clan side now spends about 323 calls a cycle there
      // (32,302 clans read a hundred at a time by `getClanMembersBatch`)
      // against the 86,400 a day 1 rps allows, so a full `account/info`
      // change-check pass over 746,537 accounts at 7,465 calls, plus one
      // `tanks/stats` per mover, which does not batch, comes to about nine
      // hours of the twenty-four at 3% daily actives.
      //
      // The budget to watch is therefore NOT that one but the portal's, which
      // this also puts `marks-refresh-cron` back onto: the clan backfill is
      // already portal-bound (twenty clans a 44s tick, two calls each, against
      // 1 rps) and holds its cycle with little slack. If the oldest
      // `last_refreshed_at` drifts past 24h, this line is what to take out.
      RegionCapability.PlayerSweep,
      // Not `Maneuvers` and not `Battles`: both are fed by something we run
      // rather than by the realm, and neither runs there. Measured 2026-12-01,
      // zero rows against EU's 1,778 and 1,814. A page of dashes is exactly
      // what the November encyclopedia lesson says not to serve.
    ],
    // Russia serves nothing: it is not in `REGIONS` either, for the two
    // blockers spelled out there.
    [Region.RU]: [],
  };

/**
 * Whether `region` serves `capability`.
 *
 * Both halves are checked: a capability declared by a realm that is not in
 * `REGIONS` counts for nothing, so the two lists cannot drift into serving a
 * section of a region that does not exist as a URL.
 */
export function regionHas(
  region: Region,
  capability: RegionCapability,
): boolean {
  return (
    (REGIONS as readonly Region[]).includes(region) &&
    REGION_CAPABILITIES[region].includes(capability)
  );
}

/**
 * The served regions offering `capability`, in `REGIONS` order.
 *
 * This is what a cron loops over instead of `REGIONS`: a job that walks every
 * region is really a job that walks every region holding the data it works on,
 * and the two were the same list only while every region held everything.
 */
export function regionsWith(capability: RegionCapability): ServedRegion[] {
  return REGIONS.filter((region) =>
    REGION_CAPABILITIES[region].includes(capability),
  );
}

/**
 * Whether the region serves anything at all beyond resolving as a URL.
 *
 * A region with no capability left is a region whose every page would be
 * empty, which is worth catching at the edge rather than three panels deep.
 */
export function regionServesAnything(region: Region): boolean {
  return REGION_CAPABILITIES[region].length > 0;
}
