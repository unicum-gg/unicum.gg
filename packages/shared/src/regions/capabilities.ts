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
   * These come from our readers rather than from Wargaming: the mod uploads a
   * battle as it ends, and anyone signed in can upload a replay by hand. So a
   * realm can serve every player page and hold not one battle.
   *
   * Which is a reason to serve the section rather than to withhold it, and
   * that took a realm to learn. Holding none is the state this capability is
   * the cure for: the upload endpoint carries no region, so a realm without it
   * could be GIVEN a battle and could not open one, and the emptiness it was
   * withheld for was the withholding's own doing. Withhold it where a realm's
   * readers cannot feed it at all, never where they merely have not yet.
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
   * SWEEP is the jobs that read accounts nobody asked for. On a realm with a
   * key of its own the distinction buys nothing, since the budget covers both,
   * and the two lists are identical there. On a realm reading through a
   * credential measured in one request a second it is the whole question.
   *
   * This member is the DOCUMENTED-API half of that sweep: the snapshot
   * pipeline, which reads `account/info`, `tanks/stats`, `account/wtr` and the
   * medal cabinet. `PlayerPortalSweep` below is the other half, and the two are
   * apart because they are charged to different buckets. Keeping them under one
   * flag is what made the 2026-12-10 attempt unreadable: it turned on a
   * consumer of a bucket that was empty and three consumers of the bucket the
   * clan rotation lives on, at the same instant, and the failure was then
   * attributed to the pipeline.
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
   * China was held without it from 2026-12-02 on that measurement, switched on
   * for ninety minutes on 2026-12-10 once its clan list had landed, and held
   * again: the landing turned out to be necessary and not sufficient, since the
   * list needs maintaining at about 1,346 clans an hour and one request a
   * second does not cover that and a sweep at the same time. The CN entry in
   * `REGION_CAPABILITIES` carries what the attempt measured and what the way
   * out is, which is budget rather than a threshold.
   */
  PlayerSweep = "player-sweep",
  /**
   * The half of the sweep that reads the player base through the CLAN PORTAL:
   * the marks refresh past the board's published depth, the clan-history spider
   * that fires once per never-before-seen account, and the weekly discovery
   * walk over clan rosters.
   *
   * Apart from `PlayerSweep` because of which bucket each one spends, which was
   * traced call by call on 2026-12-13 rather than assumed. The transport keys a
   * limiter pool per host family (`RateLimit` in the SDK): `wgFetch` takes the
   * documented-API bucket and `portalFetch` the portal one, and nothing in
   * between. So the snapshot pipeline is entirely on the documented API, while
   * these three go through `portal/wot/{profile,clans}` and therefore share
   * their second with `clans.members` and `clans.events`, which ARE the clan
   * rotation.
   *
   * That is the whole reason the 12-10 reversal was misread. Measured on China
   * that night across both of its egress lanes: the portal bucket was carrying
   * 0.7 of its 2 rps and the documented-API bucket 0.0 of 2. The pipeline, the
   * one job that would fill a realm's empty accounts, was never the thing
   * competing with the drain; the marks refresh and the spider were, one bucket
   * over, and they are gated here.
   *
   * On a realm whose budget covers everything this is identical to
   * `PlayerSweep` and costs nothing to carry, which is why `EVERYTHING` picks
   * it up with no entry of its own.
   */
  PlayerPortalSweep = "player-portal-sweep",
  /**
   * Which vehicles the realm's Premium Shop sells and the link to each one:
   * from the realm's Tankopedia on Wargaming's three realms, from the shop's
   * own product list on China, whose shop is its operator's (360) and which
   * its Tankopedia never links to.
   */
  PremiumShop = "premium-shop",
  /**
   * Erasing the accounts Wargaming deletes, found by asking the realm rather
   * than by waiting for the monthly mail (`@unicum.gg/core/erasure`).
   *
   * Wargaming's three realms only: the deletion requests come under the
   * Wargaming API terms and data protection agreement, and China's accounts
   * are its operator's, reached through a shared key whose every request is
   * already spoken for (see `PlayerSweep`).
   */
  AccountErasure = "account-erasure",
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
      RegionCapability.PremiumShop,
      RegionCapability.Encyclopedia,
      RegionCapability.Players,
      RegionCapability.Clans,
      RegionCapability.Stronghold,
      RegionCapability.Tournaments,
      RegionCapability.Login,
      // Fed by our own readers rather than by the realm, which is what makes
      // this one different from `Servers` or `Onslaught`: nothing is asked of
      // Wargaming for it, so it costs this realm's measured request budget
      // nothing at all.
      //
      // It was withheld on the reading that China holds not one battle, and
      // that reading had closed on itself. `/api/replays/upload` carries no
      // region in its path, so the proxy's section gate never sees it and a
      // Chinese player signed in could upload a replay, have it written to
      // `cn_battles` and the file stored, and then find every link out of it
      // answering 404: the catalogue, the battle page and the whole
      // `/{region}/battles` API. They published something nobody could open,
      // themselves included. And the only door that could ever make the realm
      // hold a battle is that one, since the mod cannot be linked there, so
      // the section was empty because it was off and off because it was empty.
      //
      // What the realm serves on it today is an invitation rather than an
      // archive: the catalogue's hero IS the upload form, the home page's
      // replay strip hides itself while there is nothing to list, and the mod
      // usage panel now drops a realm with no mod battles rather than a realm
      // without the capability, so none of them claims a figure it does not
      // have.
      RegionCapability.Battles,
      // `PlayerSweep` is carried from 2026-12-23, at cadences of its own
      // (`refreshCadenceMs`, which is what a realm reading through a shared
      // credential needs and what the three failed attempts below were missing).
      // Not `PlayerPortalSweep`: the portal second is the clan rotation's and
      // the split between the two halves is exactly so this realm can run the
      // job that fills its accounts without the three that starve its rotation.
      //
      // What settles it is a budget nobody had measured, as against a ceiling
      // everybody had guessed at. A full survey of the realm's own activity ran
      // 2026-12-22 on the cheap half alone (one batched `account/info` per
      // hundred accounts, `surveyAccountActivity`): 738,539 accounts asked over
      // 12h21, 4,881 refusals, so about 14,350 accepted requests a day to one
      // consumer, 0.166 a second. And the clan rotation held THROUGHOUT, which
      // is the part that makes the figure usable: zero clans past their own due
      // date at the end of it, worst overdue 0h, against 32,297 living clans.
      // The budget is in addition to the rotation rather than taken off it.
      //
      // The ceiling is a property of the CREDENTIAL and not of the source
      // address, measured 2026-12-13 as `REQUEST_LIMIT_EXCEEDED` with
      // `field: application_id`. That is settled and it is what the limiter now
      // models (`isSharedCeiling`): the two CN egress lanes DIVIDE the key's
      // ceiling instead of each being granted it. Which is also the dated
      // mechanical reason the 12-13 attempt failed, and the reason it says less
      // than it appeared to: `RateLimit.Wg` was not in `HOST_WIDE_POOLS`, the
      // second lane had landed two days earlier, so the sweep was paced at twice
      // what the key would ever accept and the rotation's own calls were refused
      // beside it. A quota refusal has not been retried since 2026-12-02, so
      // retry amplification does not explain it either. The attempt was never run
      // at the key's real rate, and no reading taken from it bounds what the
      // realm can do.
      //
      // What the budget buys, which is the honest part to carry rather than the
      // ceiling: a snapshot costs about 1.03 requests, since `account/info`,
      // `account/wtr` and `account/achievements` all batch a hundred accounts to
      // the request and `tanks/stats` alone is one call per account. So roughly
      // 10,700 requests a day of steady-state demand under the cadences above,
      // about 13,900 snapshots a day at the ceiling, and a first pass over the
      // 739,000 accounts holding no battle count that runs for weeks rather than
      // hours. Against the 1 to 9 a day a page view alone was landing over the
      // week to 2026-12-21.
      //
      // The realm's activity, measured by that survey rather than projected:
      // 145,082 accounts played inside 24 hours, 284,439 inside 7 days, 359,000
      // inside 30 days, of 746,788 we hold a date for and 752,797 held. Read it
      // as "359,000 active players we can see" and not as a share of the realm:
      // the realm publishes no account directory, so every account here was
      // discovered from a clan member list and the population skews active by
      // construction. A projection off the first tenth of that walk said 60.6%
      // active in 30 days and the whole walk said 48.0%, which is the correction
      // worth remembering about any figure taken from the head of this table.
      //
      // The realm holds more accounts than North America's 367,352 and Asia's
      // 269,630 together, because its clan catalogue is the only enumerated one
      // and its rosters are complete, and it holds a battle count for 13,880 of
      // them, 1.8%, against 92 to 96% on the other three. Filling that is what
      // the sweep is FOR, and it is the one thing the cadences above are
      // generous enough to do: the 24h and 7d columns stay the business of a
      // page view on this realm and the coverage page says so, reading these
      // same figures rather than Europe's.
      //
      // A credential of our own would end all of this arithmetic and it is a
      // closed route rather than a pending request: both ends refused in
      // writing, a fortnight apart. Asked from a 360 account of the realm
      // itself, the operator's support answered five times over on 2026-12-01
      // that no such channel exists. Wargaming closed its own ticket on
      // 2026-12-15 stating that it does not support the CN region and holds no
      // information about its application process or about the party
      // responsible for issuing an `application_id` for `api.wotgame.cn`, so it
      // could not even name where to ask instead. The mail filed with the
      // operator on 2026-09-13 has been silent for fourteen weeks and their
      // support cannot see a forwarded request's handling, so there is no status
      // to ask after. Nobody is left to chase.
      //
      // Three lessons from the attempts, each of which outlives its attempt:
      //
      // Which BUCKET a job spends is the question, not which realm it runs on.
      // Traced call by call on 2026-12-13: the pipeline is entirely on the
      // documented-API bucket (measured at 0.0 of this realm's 2 rps) while the
      // marks refresh, the clan-history spider and the weekly roster walk are
      // all on the portal, which carries 0.7 of 2 and which `clans.members` and
      // `clans.events` ARE the rotation. The 12-10 attempt turned on one
      // consumer of an empty bucket and three of the contended one at the same
      // instant and the failure was attributed to the pipeline. That is why
      // there are two capabilities here and not one.
      //
      // Under `CLAN_CADENCE_MS` the only honest health metric is how many clans
      // are past their OWN due date. The 12-13 reversal trigger was "the oldest
      // `last_refreshed_at` past 25h", carried over unexamined from the flat-24h
      // world, where it means nothing: the oldest CN clan had five members, so
      // its cadence is 96h and its 25h was healthy. Any watcher still reading a
      // bare age is reading the previous design. The same attempt's other
      // watcher asked for "zero CN snapshots in eight minutes", which is true
      // both when the sweep is off and when the worker is restarting, and it
      // fired on the restart: a condition that cannot distinguish success from
      // absence is not a check.
      //
      // An interruption to the clan drain is repaid a day later, in the hour it
      // happened, and is invisible until then. Clans fall due at the rate they
      // were refreshed a day earlier, so the surplus is not a number but
      // yesterday's own hourly shape read back: it swings hour by hour and
      // integrates to the deficit over one cycle. Measured at 01:09 UTC on
      // 12-11, the echo of the 12-10 incident arriving: 410 clans overdue
      // against 1,359 three hours earlier, oldest 24h28 against 24h50, the next
      // six hours due 922, 1,526, 1,156, 1,510, 1,312 and 1,263 against a drain
      // holding 1,524. It cleared overnight on its own. Two earlier answers read
      // ONE hour's surplus as a rate and got eleven hours and then days.
      //
      // Not `Maneuvers`, which is fed by a feeder we run and which does not
      // run there: measured 2026-12-01, zero rows against EU's 1,778. A page
      // of dashes is exactly what the November encyclopedia lesson says not to
      // serve. `Battles` was withheld on the same reading and came back on
      // 2026-12-31, because the two are not alike after all: a reader can feed
      // that one by hand and was already being allowed to, so the dashes were
      // of our own making (see the comment on it above).
      RegionCapability.PlayerSweep,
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
