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
      // And NEITHER sweep. `PlayerSweep` was switched on here on 2026-12-13 on
      // the bucket measurement below and taken back out the same hour, which is
      // the third reversal on this realm and the one that finally says why.
      //
      // The refusal names the thing: `REQUEST_LIMIT_EXCEEDED` with
      // `field: application_id`, on `account/info`, on the achievements batch
      // and on `tanks/stats` alike, within minutes of the pipeline starting.
      // So the documented-API ceiling here is a property of the CREDENTIAL and
      // not of the source address, and that is the question the entry below
      // called unmeasured. It is measured now, and it closes the whole family
      // of fixes that were being reached for: a second egress lane cannot help,
      // separating the buckets cannot help, and a lane the crons do not share
      // cannot help, because none of them changes how many requests one
      // `application_id` may make. China's only credential is a shared demo key
      // and it does not carry a player sweep at any arrangement of lanes.
      //
      // It also cost the clan rotation immediately rather than over hours,
      // which the 12-10 reading had not separated either: the same minutes
      // carried `[clan-backfill-cron-cn] members 33061 failed:
      // REQUEST_LIMIT_EXCEEDED (application_id)`. The rotation's own calls were
      // being refused on the key, not queued behind a bucket, so no cadence or
      // pacing on our side would have protected it.
      //
      // What WOULD change it is a credential of our own for this realm, which
      // is an application request to the operator rather than anything in this
      // repository. Until then the realm serves what a page view fills in, and
      // the split between `PlayerSweep` and `PlayerPortalSweep` stays: it is
      // still the right axis, the measurement below still holds, and it is what
      // let this attempt test one variable instead of four.
      //
      // The record of the attempt that conflated them follows.
      //
      // The realm holds 748,631 accounts, more than North America's 367,352 and
      // Asia's 269,630 together, because its clan catalogue is the only
      // enumerated one and its rosters are complete. It holds a battle count for
      // 13,389 of them, 1.8%, against 92 to 96% on the other three. Nothing had
      // landed since the ninety minutes below: 1,555 snapshots on 12-10, then 0,
      // 0 and 2 a day, those two being page views.
      //
      // What unblocked it was tracing which bucket each job spends rather than
      // reasoning about it (see `PlayerPortalSweep`). The pipeline is on the
      // documented API, measured at 0.0 of this realm's 2 rps; the marks refresh
      // and the clan-history spider are on the portal, which carries 0.7 of 2
      // and which `clans.members` and `clans.events` need. The pipeline was
      // never the drain's competitor. The two it shares with the rotation at
      // all are `clans/info` and the global map, about 0.4 rps of the
      // documented-API bucket.
      //
      // The first sweep was switched on here on 2026-12-10,
      // the clan list having landed (roster gap 0 of 32,302 against 9,198 five
      // days earlier, the rotation closing its 24h cycle with a minute to
      // spare), and taken back out ninety minutes later. That condition is
      // necessary and NOT sufficient, which is the thing this comment exists
      // to carry: the list does not merely have to land once, it has to be
      // MAINTAINED at about 1,346 clans an hour to hold the cycle, and at one
      // request a second the sweep and that maintenance cannot both run.
      //
      // Measured on the attempt rather than argued. The clan drain held 80 to
      // 140 clans per five minutes until the sweep's first snapshots landed at
      // 14:30 UTC, then went 40, 20, and nothing at all for the next
      // twenty-five minutes while snapshots came in at 100 to 200 a slot. The
      // arithmetic that said there was room was wrong in a way worth naming:
      // it compared DAILY volumes (about 323 clan calls a cycle against the
      // 86,400 a day 1 rps allows) when the limiter is a token bucket two
      // greedy consumers do not split fairly. The pipeline runs in its own
      // process against the same Redis bucket and holds it continuously, so
      // the crons never acquire a token, which is why `api:cn` vanished from
      // the crons' own rate line and the backfill logged nothing while it sat
      // blocked. That is the 2026-12-02 measurement again, one layer down.
      //
      // The sweep could not have paid for it either way: it managed about
      // 1,200 snapshots an hour, so one pass over the 725,857 due accounts is
      // twenty-five days, against EU's 48,000 an hour. So this is not a realm
      // waiting on a threshold, it is a realm waiting on BUDGET, and the way
      // in was `WG_EGRESS_CN`: the ceiling is roughly 1 rps per source IP and
      // the proxy already pins one lane per IP, so a second lane is what makes
      // the sweep and the rotation stop being each other's cost.
      //
      // That lane was WIRED on 2026-12-11, and the reason it had not been is
      // worth keeping: the second whitelisted address had been running since
      // July, billed yearly and already carrying EU and Asia, while CN was
      // absent from `egressTargets` in the wargaming client, so the variable
      // was declared in env, validated at boot, and read nowhere. The realm
      // left on the container's default IP alone for that whole time.
      //
      // The portal second really does double, measured the same night: the
      // drain went from 127 clans per five minutes to 240 across both slots
      // where a backlog still remained, about 2,880 an hour against 1,524,
      // with no refusal or timeout on any CN pool. It then fell to 132 and 40
      // as the last overdue clan cleared, which is the drain going
      // ARRIVAL-bound rather than capacity-bound: `pickStaleForRegion` can
      // only pick what is past 24h, so a second lane reads as headroom instead
      // of throughput the moment the rotation is level.
      //
      // That the sweep could come back did not follow from that lane, and the
      // two reasons given then were half right. Whether the documented-API
      // ceiling is per-IP or a property of the shared key is STILL unmeasured,
      // and that is the risk this carries knowingly. But the other reason was
      // wrong in a way worth keeping: it said the 12-10 failure was a shape
      // rather than a scale, a continuous greedy consumer starving a bursty one
      // at any size, so only a lane the crons do not share would settle it.
      // That is true of two consumers of ONE bucket and the three jobs were
      // never in one bucket. Separating them by bucket is what a second lane
      // could not do and what `PlayerPortalSweep` does.
      //
      // What the interruption COST took three tries to get right, and the two
      // wrong answers failed the same way: both read ONE hour's surplus as a
      // rate. Twenty-five minutes of stopped drain became fifty minutes of
      // drift. Against a flat 1,346 clans an hour the repayment looked like
      // eleven hours; against the rate the clans had actually been refreshed
      // at twenty-four hours earlier it looked like days, 1.4 minutes an hour
      // of oldest and twenty clans an hour of backlog measured over five.
      //
      // The mechanism behind the second answer is the real one and the
      // conclusion drawn from it was still wrong. Clans fall due at the rate
      // they were refreshed a day earlier, so the surplus is not a number but
      // yesterday's own hourly SHAPE read back: it swings hour by hour and
      // integrates to the deficit over one cycle, and the debt is repaid in
      // the window where the slow hours echo, about twenty-four hours after
      // the incident, rather than evenly. Measured at 01:09 UTC on 12-11, the
      // echo of the incident arriving: 410 clans overdue against 1,359 three
      // hours earlier, oldest 24h28 against 24h50, with the next six hours
      // due 922, 1,526, 1,156, 1,510, 1,312 and 1,263 against a drain holding
      // 1,524. So it cleared overnight, on its own, in about the eleven hours
      // first guessed and for none of the reasons that guess gave.
      //
      // The figure to weigh before stopping this drain again is therefore
      // neither of the two rates but the shape: an interruption is repaid a
      // day later, in the hour it happened, and it is invisible until then.
      //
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
