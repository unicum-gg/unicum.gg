import * as z from "zod";
import { answerLanguageField } from "./locale";
import {
  BattleFormat,
  BattleResult,
  BattleType,
  ClanBoard,
  DEFAULT_RATING_METRIC,
  DEFAULT_TIER_FLOOR,
  MapCamouflage,
  MapGameMode,
  MapRatingAxis,
  PaintLock,
  RatingBlock,
  RatingConsensus,
  RatingMetric,
  ReviewOutcome,
  ActivityWindow,
  DEFAULT_ACTIVITY_WINDOW,
  ServerStatsRange,
  BattleResultFilter,
  SessionGranularity,
  StatWindowMode,
  SpawnDirection,
  TankClient,
  TankRatingAxis,
  TankReviewStatus,
  TankVideoStatus,
  TournamentRangeColumn,
  TournamentShow,
  TournamentSortBy,
  TournamentSortDir,
  VoterBracket,
} from "@unicum.gg/shared";
import {
  BracketType,
  Region,
  REGIONS,
  TournamentGameMode,
  TournamentStatus,
  TournamentTeamStatus,
} from "@unicum.gg/wargaming";
// Imported from the dependency-free `period` modules (not the DB-heavy index)
// so loading these schemas never pulls in the leaderboard logic.
import { TopPlayersPeriod } from "@unicum.gg/core/wargaming/wot/players/top/period";
import { TopClansPeriod } from "@unicum.gg/core/wargaming/wot/clans/top/period";
import type { EnumSourceKey } from "./enum-sources";

// Single source of truth for the public API surface. These Zod schemas are
// consumed by the route handlers (runtime validation) and by the OpenAPI
// document builder, so the spec can never drift from the code.
//
// Enum fields pass their native source enum straight to `z.enum(...)`, so the
// domain enum is the one source of the allowed values (Zod validates against it
// at runtime). next-openapi-gen can't read a native enum, though, so it emits
// the param with no `enum` in the spec; each enum field therefore carries an
// `x-enum-source` marker (a key of `OPENAPI_ENUM_SOURCES`) that
// `scripts/inject-openapi-enums.ts` fills with the values after generation.
//
// Two hard constraints on the marker, both from next-openapi-gen's static AST
// reader: (1) the `.meta` MUST be an inline object literal — a helper call or a
// spread makes it silently drop the whole `.meta`; (2) the cast is `as EnumMeta`
// (not a checked object type) because Zod's meta type rejects custom `x-*` keys.
// So the marker's key is validated at build time by the injection script (it
// throws on an unknown one), not by tsc. `example` is inlined for the same AST
// reason.
// Exported so a co-located `schema.api.ts` can carry the marker on a field that
// belongs to its own endpoint, instead of hardcoding the values back.
export type EnumMeta = z.core.GlobalMeta & { "x-enum-source": EnumSourceKey };

/** Default page size of the tournament catalogue, shared by the handler and the
 * documented default so the two cannot drift. */
export const TOURNAMENTS_PAGE_SIZE = 50;

// Derived from REGIONS (the regions we SERVE) rather than from the `Region`
// enum (the regions the SDK can address). The two stopped being the same when
// China was declared: the enum knows `cn`, no route answers for it, and an API
// that advertised a region it 404s on would be lying to every generated client.
// A region joining REGIONS widens this on its own, with no edit here.
export const regionPath = z
  .enum(REGIONS as [Region, ...Region[]])
  .meta({
    description: "Game server region.",
    "x-enum-source": "REGION",
  } as EnumMeta);

export const regionParams = z.object({ region: regionPath });

// Param examples live in `PARAM_EXAMPLES` (next-openapi-gen drops `.meta`
// examples on params), so `.meta` here only carries the description.
export const playerLiveParams = z.object({
  region: regionPath,
  nickname: z.string().meta({ description: "Player nickname." }),
});

/** The language a battle's loadouts are named in. */
export const battleDetailQuery = z.object({
  language: answerLanguageField.optional(),
});

/** One battle, by the game's own id. */
export const battleParams = z.object({
  region: regionPath,
  id: z.string().meta({
    description:
      "The game's own battle id (`arenaUniqueID`), as digits. A string, not a number: it runs to 19 digits.",
  }),
});

/** Which side of a battle its card is drawn from. */
export const battleOgQuery = z.object({
  player: z.coerce.number().int().optional().meta({
    description:
      "The account whose battle the card shows: their result, vehicle and figures. Without it, the battle as a whole.",
  }),
});

/** Which page of a player's battles to return, how long a page is, and the
 * language it names equipment in. */
export const playerBattlesQuery = z.object({
  language: answerLanguageField.optional(),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .optional()
    .meta({
      description:
        "Which page of `limit` battles, newest first, counted from one. The first by default; `total` in the answer says how many there are.",
    }),
  mode: z.coerce
    .number()
    .int()
    .optional()
    .meta({
      description:
        "Only battles of this mode, by the game's own `bonusType` (1 is random battles). `facets.modes` lists the ones this account has.",
    }),
  tank: z.coerce
    .number()
    .int()
    .optional()
    .meta({
      description:
        "Only battles this account fought in this vehicle, by its tank id. `facets.tanks` lists the ones it has.",
    }),
  map: z
    .string()
    .optional()
    .meta({
      description:
        "Only battles on this arena, by the game's own map id (`05_prohorovka`). `facets.maps` lists the ones it has.",
    }),
  result: z
    .enum(BattleResultFilter)
    .optional()
    .meta({
      description: "Only battles this account won, lost or drew.",
      "x-enum-source": "BATTLE_RESULT_FILTER",
    } as EnumMeta),
  facets: z
    .enum(["true", "false"])
    .optional()
    .meta({
      description:
        "`true` to also answer `facets`: every mode, vehicle, map and result this account's battles have, counted over all of them regardless of the filters above. Left out by default, since only a page that draws filters needs it.",
    }),
  // `.optional()`, never `.default()`: see `QUERY_PARAM_DEFAULTS` below.
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .meta({ description: "Battles per page, newest first. Ten by default, a hundred at most." }),
});

/** The battles list's own filters, narrowing which battles the players met are
 * counted over. */
export const playerBattleEncountersQuery = z.object({
  mode: z.coerce
    .number()
    .int()
    .optional()
    .meta({
      description:
        "Only count battles of this mode, by the game's own `bonusType` (1 is random battles).",
    }),
  tank: z.coerce
    .number()
    .int()
    .optional()
    .meta({
      description: "Only count battles this account fought in this vehicle, by its tank id.",
    }),
  map: z
    .string()
    .optional()
    .meta({
      description: "Only count battles on this arena, by the game's own map id (`05_prohorovka`).",
    }),
  result: z
    .enum(BattleResultFilter)
    .optional()
    .meta({
      description: "Only count battles this account won, lost or drew.",
      "x-enum-source": "BATTLE_RESULT_FILTER",
    } as EnumMeta),
});

/** How a player's sessions are bucketed. */
export const playerSessionsQuery = z.object({
  // `.optional()`, never `.default()`: see `QUERY_PARAM_DEFAULTS` below.
  granularity: z
    .enum(SessionGranularity)
    .optional()
    .meta({
      description: "Bucket size for the sessions.",
      "x-enum-source": "SESSION_GRANULARITY",
    } as EnumMeta),
});

/**
 * The window of one custom stats column. Exactly one of the two is given; the
 * bounds are `STAT_WINDOW_MAX`, written as literals because the generator
 * cannot read an imported value.
 */
export const playerStatWindowQuery = z.object({
  days: z.coerce.number().int().min(1).max(365).optional().meta({
    description: "Read back this many days from now (1 to 365). Give this or `battles`.",
  }),
  battles: z.coerce.number().int().min(1).max(10000).optional().meta({
    description: "Read back over the player's last N battles (1 to 10000). Give this or `days`.",
  }),
});

/** The window of one custom column on a mode tab, and the mode it reads. */
export const playerModeStatWindowQuery = z.object({
  mode: z.enum(StatWindowMode).meta({
    description:
      "The mode, by the player detail's own key under `strongholds`: skirmish, fortified (Advances), epic (Grand Battles), ranked, fallout (Rampage), cwAbsolute, cwChampion, cwMiddle (the three Clan Wars tiers).",
    "x-enum-source": "STAT_WINDOW_MODE",
  } as EnumMeta),
  days: z.coerce.number().int().min(1).max(365).optional().meta({
    description: "Read back this many days from now (1 to 365). Give this or `battles`.",
  }),
  battles: z.coerce.number().int().min(1).max(10000).optional().meta({
    description: "Read back over the player's last N battles IN THIS MODE (1 to 10000). Give this or `days`.",
  }),
});

/** The window of one custom column on the clan's stats tables. */
export const clanStatWindowQuery = z.object({
  days: z.coerce.number().int().min(1).max(365).meta({
    description: "Read back this many days from now (1 to 365).",
  }),
});

/**
 * How far back a server population series reads. Named `range` rather than
 * `period`, which the leaderboards already own with a different value set: the
 * doc's defaults and examples are keyed by parameter name across the whole API,
 * so two endpoints sharing a name would have to share its default too.
 */
/** Which window `/{region}/players/activity` measures over. Named `window`
 * rather than `period` or `range`, both of which this API already owns with
 * different value sets (the leaderboards' `period` carries an `overall` that is
 * a career rather than a span, and `range` is how far back a series reads, which
 * here is a separate axis from how far back "active" looks). */
export const playerActivityQuery = z.object({
  // `.optional()`, never `.default()`: see `QUERY_PARAM_DEFAULTS` below.
  window: z
    .enum(ActivityWindow)
    .optional()
    .meta({
      description: "How far back an account counts as active.",
      "x-enum-source": "ACTIVITY_WINDOW",
    } as EnumMeta),
});

export const serverStatsQuery = z.object({
  // `.optional()`, never `.default()`: see `QUERY_PARAM_DEFAULTS` below for why
  // the default lives there instead.
  range: z.enum(ServerStatsRange).optional().meta({
    description: "How far back the population series reads.",
    "x-enum-source": "SERVER_STATS_RANGE",
  } as EnumMeta),
});

/** A player and one of their vehicles: the Service Record of that pair. */
export const playerTankParams = z.object({
  region: regionPath,
  nickname: z.string().meta({ description: "Player nickname." }),
  slug: z.string().meta({ description: "Tank slug (e.g. is-7)." }),
});

export const clanLiveParams = z.object({
  region: regionPath,
  tag: z.string().meta({ description: "Clan tag." }),
});

export const tankParams = z.object({
  region: regionPath,
  slug: z.string().meta({ description: "Tank slug (e.g. is-7)." }),
});

export const mapParams = z.object({
  region: regionPath,
  slug: z.string().meta({ description: "Map slug (e.g. prokhorovka)." }),
});

export const tournamentParams = z.object({
  region: regionPath,
  id: z.string().meta({ description: "Tournament id." }),
});

export const tournamentTeamParams = z.object({
  region: regionPath,
  id: z.string().meta({ description: "Tournament id." }),
  teamId: z.string().meta({ description: "Team id within that tournament." }),
});

export const tournamentStatusField = z.enum(TournamentStatus).meta({
  description: "Where a tournament is in its lifecycle.",
  "x-enum-source": "TOURNAMENT_STATUS",
} as EnumMeta);

export const tournamentGameModeField = z.enum(TournamentGameMode).meta({
  description: "Battle type a tournament is played in.",
  "x-enum-source": "TOURNAMENT_GAME_MODE",
} as EnumMeta);

export const tournamentBracketTypeField = z.enum(BracketType).meta({
  description: "How a stage's teams are paired up.",
  "x-enum-source": "TOURNAMENT_BRACKET_TYPE",
} as EnumMeta);

export const tournamentTeamStatusField = z.enum(TournamentTeamStatus).meta({
  description: "Where a team stands in the registration flow.",
  "x-enum-source": "TOURNAMENT_TEAM_STATUS",
} as EnumMeta);

/**
 * Which slice of the tournament catalogue to list.
 *
 * `limit`/`offset` are optional rather than `.default()`ed: a Zod default makes
 * the field REQUIRED in the generated types, so the SDK's `list(query?)` would
 * stop accepting a bare call. The defaults live in the handler, and are
 * advertised through `QUERY_PARAM_DEFAULTS` like every other documented default.
 */
export const tournamentShowField = z.enum(TournamentShow).meta({
  description: "Which slice of the tournament catalogue.",
  "x-enum-source": "TOURNAMENT_SHOW",
} as EnumMeta);

export const tournamentsQuery = z.object({
  show: z.enum(TournamentShow).optional().meta({
    description:
      "Which slice of the catalogue: what can still be entered or watched, what has been played, or everything.",
    "x-enum-source": "TOURNAMENT_SHOW",
  } as EnumMeta),
  status: z.enum(TournamentStatus).optional().meta({
    description: "Only tournaments in this lifecycle state.",
    "x-enum-source": "TOURNAMENT_STATUS",
  } as EnumMeta),
  q: z.string().optional().meta({
    description:
      "Free text over the title and the prize. Battle types are not searched: they are named in the reader's own language from a catalogue the database never sees, so use `modes` for those.",
  }),
  modes: z.array(tournamentGameModeField).optional().meta({
    description: "Only tournaments played in at least one of these battle types.",
  }),
  sizes: z.array(z.coerce.number().int()).optional().meta({
    description: "Only these team sizes, as the battle is played (7 for a 7v7).",
  }),
  tiers: z.array(z.coerce.number().int()).optional().meta({
    description:
      "Only tournaments admitting one of these vehicle tiers. A band of VIII-X answers to all three.",
  }),
  featured: z.coerce.boolean().optional().meta({
    description: "Only the events Wargaming itself flags, never the numbered dailies.",
  }),
  range_column: z.enum(TournamentRangeColumn).optional().meta({
    description:
      "Which column `range_min`/`range_max` band. Ignored when neither bound is given.",
    "x-enum-source": "TOURNAMENT_RANGE_COLUMN",
  } as EnumMeta),
  range_min: z.coerce.number().optional().meta({
    description: "Lower bound on `range_column`, inclusive.",
  }),
  range_max: z.coerce.number().optional().meta({
    description: "Upper bound on `range_column`, inclusive.",
  }),
  sort: z.enum(TournamentSortBy).optional().meta({
    description: "Which column to order by. Newest first when absent.",
    "x-enum-source": "TOURNAMENT_SORT_BY",
  } as EnumMeta),
  dir: z.enum(TournamentSortDir).optional().meta({
    description: "Which way `sort` runs.",
    "x-enum-source": "TOURNAMENT_SORT_DIR",
  } as EnumMeta),
  limit: z.coerce.number().int().min(1).max(100).optional().meta({
    description: "How many tournaments to return.",
  }),
  offset: z.coerce.number().int().min(0).optional().meta({
    description: "How many tournaments to skip.",
  }),
});

export const mapModeField = z.enum(MapGameMode).meta({
  description: "Random-battle game mode a map supports.",
  "x-enum-source": "MAP_MODE",
} as EnumMeta);

export const mapCamouflageField = z.enum(MapCamouflage).meta({
  description: "Vehicle camouflage kind the map is skinned with.",
  "x-enum-source": "MAP_CAMOUFLAGE",
} as EnumMeta);

export const mapBattleTypeField = z.enum(BattleType).meta({
  description: "Top-level battle type a map belongs to.",
  "x-enum-source": "MAP_BATTLE_TYPE",
} as EnumMeta);

export const battleResultField = z.enum(BattleResult).meta({
  description: "How the battle ended, as declared by the submitter.",
  "x-enum-source": "BATTLE_RESULT",
} as EnumMeta);

export const battleFormatField = z.enum(BattleFormat).meta({
  description: "Format the battle was played in.",
  "x-enum-source": "BATTLE_FORMAT",
} as EnumMeta);

export const tankVideoStatusField = z.enum(TankVideoStatus).meta({
  description: "Where a suggested video stands in moderation.",
  "x-enum-source": "TANK_VIDEO_STATUS",
} as EnumMeta);

export const paintLockField = z.enum(PaintLock).meta({
  description:
    "Why the game refuses to let a vehicle be dressed: `locked` for one whose customization is off entirely (a mode-locked machine, or a reward vehicle that is itself a style), `factory` for one wearing a livery of its own that cannot come off (the Skorpion G, the Tiger 131). The customization filters carry none of this, so a wardrobe built from them alone offers paint on every one of them.",
  "x-enum-source": "PAINT_LOCK",
} as EnumMeta);

export const spawnDirectionField = z.enum(SpawnDirection).meta({
  description: "Side of the map a team starts from.",
  "x-enum-source": "SPAWN_DIRECTION",
} as EnumMeta);

export const voterBracketField = z.enum(VoterBracket).meta({
  description:
    "How well the voter plays, cut on account WN8 at the same boundaries the site paints its ratings with.",
  "x-enum-source": "VOTER_BRACKET",
} as EnumMeta);

export const tankRatingAxisField = z.enum(TankRatingAxis).meta({
  description: "An axis a vehicle is rated on.",
  "x-enum-source": "TANK_RATING_AXIS",
} as EnumMeta);

export const mapRatingAxisField = z.enum(MapRatingAxis).meta({
  description: "An axis a map is rated on.",
  "x-enum-source": "MAP_RATING_AXIS",
} as EnumMeta);

export const tankReviewStatusField = z.enum(TankReviewStatus).meta({
  description: "Where a written opinion stands in moderation.",
  "x-enum-source": "TANK_REVIEW_STATUS",
} as EnumMeta);

export const ratingBlockField = z.enum(RatingBlock).meta({
  description: "Why a signed-in account may not rate this tank yet.",
  "x-enum-source": "RATING_BLOCK",
} as EnumMeta);

export const reviewOutcomeField = z.enum(ReviewOutcome).meta({
  description: "What became of a written opinion attached to a rating.",
  "x-enum-source": "REVIEW_OUTCOME",
} as EnumMeta);

export const ratingConsensusField = z.enum(RatingConsensus).meta({
  description: "How far apart the voters sit, read off the spread.",
  "x-enum-source": "RATING_CONSENSUS",
} as EnumMeta);

/**
 * The clan a video credits, as the site draws one.
 *
 * Shared because two endpoints answer with it and they must agree: the lists
 * that render a credit, and the form that edits one. A tag on its own is not
 * enough for either, since a clan is read with its colour and its emblem
 * everywhere it appears.
 */
export const videoClanCredit = z
  .object({
    region: regionPath,
    id: z.number().int(),
    tag: z.string(),
    name: z.string(),
    color: z.string().nullable().meta({
      description: "The clan's own colour, which its tag is rendered in.",
    }),
    emblem: z.string().nullable().meta({
      description: "The clan's emblem, drawn beside its tag.",
    }),
  })
  .nullable()
  .meta({
    description:
      "Clan the battle was played for, resolved from a stored id so a rename cannot strand the credit.",
  });

/**
 * One community-suggested battle, marked in a video.
 *
 * Shared because four endpoints answer with it (a tank's list, a submitter's
 * own queue, a map's list, the community index) and they differ by which rows
 * they return, never by what a row is.
 */
export const videoBattle = z.object({
  id: z.number().int(),
  /** YouTube id, never a URL: the client builds the embed from it. */
  videoId: z.string(),
  startSeconds: z.number().int().meta({
    description: "Where the battle starts in the video, in seconds.",
  }),
  title: z.string(),
  channelName: z.string(),
  mapName: z.string().nullable(),
  mapSlug: z.string().nullable(),
  arenaId: z.string().nullable().meta({
    description:
      "The arena the battle was played on. Carried so a client can name the map in the reader's language, since `mapName` is the English the row was stored with.",
  }),
  mode: mapModeField.nullable(),
  direction: spawnDirectionField.nullable().meta({
    description:
      "Side the player spawned from, derived from the map's own geometry rather than declared.",
  }),
  directionLabel: z.string().nullable(),
  result: battleResultField.nullable(),
  format: battleFormatField,
  teamSize: z.number().int().nullable().meta({
    description:
      "Players per team, from the format where it fixes one and from the submitter otherwise.",
  }),
  tier: z.number().int().nullable().meta({
    description: "Tier the battle was fought at, on the same rule as team size.",
  }),
  clan: videoClanCredit,
  combinedDamage: z.number().int().nullable().meta({
    description:
      "Damage dealt plus assisted, as declared. Only ever set on a random battle.",
  }),
});

/**
 * The same battle, named with the vehicle it was played in.
 *
 * Every tank field is nullable: a competitive tactic has no vehicle to name, it
 * is filed under the ground it was fought on. The lists that cross tanks (the
 * community index, a map's own page) carry both kinds, so the shape has to
 * admit both.
 */
export const videoBattleWithTank = videoBattle
  .extend({
    tankId: z.number().int().nullable(),
    tankName: z.string().nullable(),
    tankSlug: z.string().nullable(),
    tankShortName: z.string().nullable(),
    tankTag: z.string().nullable(),
    vehicleTier: z.number().int().nullable().meta({
      description: "The vehicle's tier, as opposed to the battle's.",
    }),
    nation: z.string().nullable(),
    type: z.string().nullable(),
    role: z.string().nullable(),
    isPremium: z.boolean(),
    isReward: z.boolean(),
  })
  .meta({
    id: "CommunityVideo",
    description:
      "A community-suggested battle, with the vehicle it was played in when it was about one.",
  });

export const MIN_QUERY_LENGTH = 3;

/** Query of `GET /{region}/videos/editable`: which suggestion, and what lets a
 * moderator read someone else's. */
export const videoEditableQuery = z.object({
  id: z.coerce.number().int().meta({
    description: "The suggestion to read back.",
  }),
  token: z.string().optional().meta({
    description: "Signed moderator link, from the moderation channel.",
  }),
});

export const searchQuery = z.object({
  // Static description (no template literal): next-openapi-gen evaluates `.meta`
  // via AST and drops the whole object if it contains a non-literal expression.
  // The `minLength` from `.min()` already documents the 3-char minimum.
  q: z.string().min(MIN_QUERY_LENGTH).meta({
    description: "Search prefix.",
  }),
});

// The `/api/og/**` routes all return a 1200×630 PNG stats card (not JSON), so
// they document their body with this binary response + `@responseContentType
// image/png`.
export const ogImageResponse = z.string().meta({
  description: "A 1200×630 PNG stats card.",
  format: "binary",
});

// Title/subtitle for the generic text card. Optional: the route falls back to
// site defaults.
export const ogTextQuery = z.object({
  title: z.string().optional().meta({ description: "Card title." }),
  subtitle: z.string().optional().meta({ description: "Card subtitle." }),
});

// Compare inputs are honest arrays in the spec (serialized to `?names=a,b` CSV,
// which the routes parse and the SDK produces from a `string[]`). Shared by the
// data compare endpoints and their OG-image counterparts.
export const compareNamesQuery = z.object({
  names: z.array(z.string()).meta({
    description: "Player nicknames to compare (2 to 4).",
  }),
});

export const compareTagsQuery = z.object({
  tags: z.array(z.string()).meta({
    description: "Clan tags to compare (2 to 4).",
  }),
});

export const compareSlugsQuery = z.object({
  slugs: z.array(z.string()).meta({
    description:
      "Columns to compare (2 to 4). A slug on its own, or suffixed with the game client to read it on (`is-7@ct`) or with its position among the columns showing that same vehicle (`is-7~2`, one tank under two setups).",
  }),
});

export const periodField = z.enum(TopPlayersPeriod).meta({
  description: "Leaderboard time window.",
  example: "overall",
  "x-enum-source": "PLAYER_PERIOD",
} as EnumMeta);

// Clans expose only the lifetime and 30-day rankings (no 24h/7d), so their
// period param is a narrower enum than the player one.
export const clanPeriodField = z.enum(TopClansPeriod).meta({
  description: "Clan leaderboard time window.",
  example: "overall",
  "x-enum-source": "CLAN_PERIOD",
} as EnumMeta);

export const metricField = z.enum(RatingMetric).meta({
  description:
    "Rating metric the leaderboard is ranked by. `pr` (Personal Rating) and `wtr` (World of Tanks Rating) are Wargaming's account figures and exist on lifetime boards only: a recent period or a per-vehicle board asked for either answers with its `wnx` ranking.",
  "x-enum-source": "METRIC",
} as EnumMeta);

// Leaderboard limits live here (the API contract) and are imported by the route
// handlers, so the doc and the runtime clamp share one source. The player boards
// pull the whole ranking (up to 1000) in one request and paginate client-side,
// like every other table on the site (TablePager / usePagination).
export const TOP_DEFAULT_LIMIT = 10;
export const PLAYERS_TOP_MAX_LIMIT = 1000;
export const CLANS_TOP_MAX_LIMIT = 200;

export function limitField(max: number) {
  // Doc-only schema (handlers clamp the limit manually), so a plain number
  // renders cleanly as an integer param instead of the `object` that
  // `z.coerce.number()` produces in the generated spec.
  // Static description (a `${max}` template literal would make next-openapi-gen
  // drop the whole `.meta`); the schema's min/max already document the range.
  return z.number().int().min(1).max(max).default(TOP_DEFAULT_LIMIT).meta({
    description: "Maximum number of rows to return. Out-of-range values are clamped.",
  });
}

/**
 * The leaderboards' filter: not how the answer is written but which rows are in
 * it.
 *
 * `lang` rather than `language`, because `language` across the rest of the API
 * asks for the language the ANSWER is written in, and the two are not the same
 * question: one selects prose, this one selects rows. Naming both `language`
 * meant a caller reading the reference could not tell which they were setting,
 * and neither mistake shows: a leaderboard that ignored the parameter is simply
 * unfiltered, and a glossary that ignored it answers English.
 */
const langField = z.string().meta({
  description:
    "Two-letter language code. When set, the leaderboard is filtered to players/clans whose clan declares this language (period is ignored: language boards are lifetime WNX).",
});

/** The player board's own wording: it filters by language over every window. */
const playerLangField = z.string().meta({
  description:
    "Two-letter language code. When set, the leaderboard is filtered to players whose clan history infers this language, over the requested period like the unfiltered board.",
});

/**
 * The name the filter used to have, still accepted and marked for removal.
 *
 * Not for compatibility's sake alone: a caller still sending `language` here
 * would otherwise get a leaderboard that silently ignored it, which reads as a
 * complete board rather than as a rejected parameter. Keeping it answers their
 * question correctly while the reference says, in the one place they would
 * look, that the name is going away.
 */
const deprecatedLangField = z.string().meta({
  description:
    "Deprecated alias of `lang`, accepted while callers move. `lang` wins when both are given. Renamed because `language` elsewhere in this API asks for the language the ANSWER is written in, and this one selects which rows are in it.",
  deprecated: true,
});
const strictField = z.enum(["true", "false"]).meta({
  description:
    "With `lang`: only count clans that declare exactly this one language.",
});
const withLanguagesField = z.enum(["true", "false"]).meta({
  description:
    "Return the lifetime by-language board (each row carries its inferred languages) without filtering to one language. The recent periods always carry them.",
});

/**
 * The lowest tier whose battles a recent board counts (`TierFloor`).
 *
 * Literal strings rather than the enum: `TierFloor` is numeric, a query string
 * is not, and the generator cannot read an imported list anyway. The handlers
 * read it through `parseTierFloor`, which falls back to the default rather than
 * rejecting, so a value added to the enum before this list only goes
 * undocumented.
 */
const minTierField = z.enum(["6", "8", "10"]).meta({
  description:
    "Recent periods only: count only the battles fought at this tier or above (10 includes XI), so a low-tier farm cannot carry the board. Ignored on the lifetime board.",
});

/** Which board's pool the language counts are taken over. */
export const playerLanguagesQuery = z.object({
  period: periodField.optional(),
  min_tier: minTierField.optional(),
});

export const offsetField = z
  .coerce
  .number()
  .int()
  .min(0)
  .meta({ description: "Rows to skip, for paging through a board." });

export const playersTopQuery = z.object({
  period: periodField.optional(),
  min_tier: minTierField.optional(),
  limit: limitField(PLAYERS_TOP_MAX_LIMIT).optional(),
  offset: offsetField.optional(),
  metric: metricField.optional(),
  lang: playerLangField.optional(),
  language: deprecatedLangField.optional(),
  strict: strictField.optional(),
  languages: withLanguagesField.optional(),
});

/** The signed-in player's place on a player board, read as `/players/top` reads it. */
export const playersTopMeQuery = z.object({
  period: periodField.optional(),
  min_tier: minTierField.optional(),
  metric: metricField.optional(),
  lang: playerLangField.optional(),
  strict: strictField.optional(),
});

/** Which clan board's pool the language counts are taken over. */
export const clanLanguagesQuery = z.object({
  period: clanPeriodField.optional(),
});

/** The clan board's own selectors, for the signed-in player's clan's place on it. */
export const clansTopMeQuery = z.object({
  period: clanPeriodField.optional(),
  metric: metricField.optional(),
  lang: langField.optional(),
  strict: strictField.optional(),
});

export const clansTopQuery = z.object({
  period: clanPeriodField.optional(),
  limit: limitField(CLANS_TOP_MAX_LIMIT).optional(),
  metric: metricField.optional(),
  lang: langField.optional(),
  language: deprecatedLangField.optional(),
  strict: strictField.optional(),
  languages: withLanguagesField.optional(),
});

// The Rampage board is a single lifetime ranking, sortable by column. Inline
// literals: locked to `RampageSort` in `@unicum.gg/shared/constants/rampage`.
/** The Rampage board's column, for the signed-in player's place on it. */
export const rampageMeQuery = z.object({
  sort: z
    .enum(["mr", "battles", "winrate", "survival", "damage"])
    .optional()
    .meta({ description: "Ranking column (default mr)." }),
});

export const rampageQuery = z.object({
  limit: limitField(PLAYERS_TOP_MAX_LIMIT).optional(),
  sort: z
    .enum(["mr", "battles", "winrate", "survival", "damage"])
    .optional()
    .meta({ description: "Ranking column (default mr)." }),
});

/**
 * The Marks of Excellence board: one lifetime ranking, sortable by column, with
 * the leaderboards' own language filter.
 *
 * `sort` is an open string rather than an enum, for the reason the glossary's
 * `language` is: the set is not ours to publish. It is `total` plus one value
 * per tier the game has, and a closed list here would be a copy of the tier
 * list that goes stale silently. No `period` either: a mark is an achievement a
 * player keeps, so there is no week or month of it to rank.
 */
/** The marks board's own selectors, for the signed-in player's place on it. */
export const playerMarksMeQuery = z.object({
  sort: z.string().optional().meta({
    description:
      "Ranking column, as the board takes it: `total`, or `tier-<n>` for one tier.",
  }),
  lang: langField.optional(),
  strict: strictField.optional(),
});

export const playerMarksQuery = z.object({
  limit: limitField(PLAYERS_TOP_MAX_LIMIT).optional(),
  sort: z.string().optional().meta({
    description:
      "Ranking column: `total` for three-mark guns across every tier, or `tier-<n>` for one tier (`tier-10`). Default `total`, which is also what an unrecognised value falls back to. Not an enum: which tiers the game has is Wargaming's to decide, and the response's `tiers` names the ones this region has a ranking for.",
  }),
  lang: langField.optional(),
  strict: strictField.optional(),
});

export const tanksBoardMeQuery = z.object({
  sort: z.string().optional().meta({
    description:
      "Ranking column, as the board takes it: `total`, or `tier-<n>` for one tier.",
  }),
  lang: langField.optional(),
  strict: strictField.optional(),
});

export const tanksBoardQuery = z.object({
  limit: limitField(PLAYERS_TOP_MAX_LIMIT).optional(),
  sort: z.string().optional().meta({
    description:
      "Ranking column: `total` for tanks played across every tier, or `tier-<n>` for one tier (`tier-10`). Default `total`, which is also what an unrecognised value falls back to. Not an enum: which tiers the game has is Wargaming's to decide, and the response's `tiers` names the ones this region has a column for.",
  }),
  lang: langField.optional(),
  strict: strictField.optional(),
});

/**
 * What every board's `/me` endpoint answers with beside its own row: who is
 * asking, and where they stand. Each response `.extend`s it with its `player`,
 * so the floating row reads these the same way on every board.
 */
export const ownPosition = z.object({
  signed_in: z.boolean(),
  account_region: z.string().nullable().meta({
    description:
      "The server the signed-in account lives on. A position exists only when it is the region in the path.",
  }),
  rank: z.number().int().nullable().meta({
    description:
      "The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it.",
  }),
  ranked: z.number().int().meta({ description: "How many rows that board ranks." }),
});

/** Rows the clan finder and the clanless board answer with at most. Both pull
 * the whole list once and paginate client-side, like every other board. */
export const RECRUITMENT_MAX_LIMIT = 500;

const recruitmentLangField = z.string().meta({
  description:
    "Two-letter language code. When set, only the rows that speak it are returned: the clans declaring it, or the clanless players whose past clans infer it (a player never in a clan has no inferred language and is left out).",
});

/**
 * The clan finder and the clanless board, general or ranked for the signed-in
 * reader (`/me`). The subject of a personal ranking is never a parameter: it is
 * the account the session belongs to, so nobody ranks for somebody else.
 */
export const recruitmentQuery = z.object({
  limit: limitField(RECRUITMENT_MAX_LIMIT).optional(),
  metric: metricField.optional(),
  lang: recruitmentLangField.optional(),
});

/**
 * The clanless board's query: the recruitment one plus bounds on how long the
 * players have been without a clan. Written out rather than `.extend`ed, since the
 * OpenAPI generator reads these objects off the AST.
 */
export const clanlessQuery = z.object({
  limit: limitField(RECRUITMENT_MAX_LIMIT).optional(),
  metric: metricField.optional(),
  lang: recruitmentLangField.optional(),
  min_days_without_clan: z.coerce.number().int().min(0).max(36500).optional().meta({
    description:
      "Only the players without a clan for at least this many whole days since they left their last one. A player never in a clan counts as without one for ever, so is kept. Applied before `limit`.",
  }),
  max_days_without_clan: z.coerce.number().int().min(0).max(36500).optional().meta({
    description:
      "Only the players without a clan for at most this many whole days (0 is today, 2 is the last three days). A player never in a clan is left out. Applied before `limit`, so the rows are the best of those players rather than the few of them among the best.",
  }),
});

// The Onslaught board is the game's own full ranked standings (every player down
// to the Master cutoff, a few thousand), not a top-N of a huge population, so it
// gets a much higher cap than the WNX/SH boards.
export const ONSLAUGHT_MAX_LIMIT = 60000;

// The Onslaught board is the game's own ranking, served in that fixed rank
// order. `limit` caps the rows; `season` picks a past season (default current).
/** The season to place the signed-in player in. */
export const onslaughtMeQuery = z.object({
  season: z.string().optional().meta({
    description:
      "Season event id (default the current season), as the board's own `season`.",
  }),
});

export const onslaughtQuery = z.object({
  limit: limitField(ONSLAUGHT_MAX_LIMIT).optional(),
  offset: z.coerce.number().int().min(0).optional().meta({
    description:
      "Rows to skip before the page begins, applied to the standings AND to the lost places, so one pair of parameters pages both. The aggregates always describe the whole board, whatever the slice.",
  }),
  season: z.string().optional().meta({
    description:
      "Season event id to load (default the current season). From the seasons list in the response.",
  }),
});

/** Which season's curve to load. No `limit`: a season's curve is read whole. */
export const onslaughtHistoryQuery = z.object({
  season: z.string().optional().meta({
    description:
      "Season event id to load (default the current season). From the seasons list on the leaderboard.",
  }),
});

// next-openapi-gen doesn't serialize `.default()` on enum params, so the doc
// defaults are applied when serving the spec (see `api/openapi.json/route.ts`),
// keyed by query-param name. Sourced from the app constants so they can't drift.
//
// Which is why a param with a default is written `.optional()` and never
// `.default()`. The generator reads these objects off the AST and treats a field
// that is not optional as REQUIRED, so `.default()` buys nothing (it is dropped)
// and costs the one thing that matters: the doc then tells every caller they
// must send a parameter the handler already falls back on, and the SDK generates
// a mandatory argument for it. Both halves are silent, since the endpoint keeps
// answering fine for anyone who ignores the doc.
export const QUERY_PARAM_DEFAULTS: Record<string, string> = {
  period: TopPlayersPeriod.Overall,
  metric: DEFAULT_RATING_METRIC,
  min_tier: String(DEFAULT_TIER_FLOOR),
  granularity: SessionGranularity.Daily,
  range: ServerStatsRange.Day,
  window: DEFAULT_ACTIVITY_WINDOW,
  client: TankClient.Live,
  limit: String(TOURNAMENTS_PAGE_SIZE),
  offset: "0",
};

// next-openapi-gen drops `.meta({ example })` on path/query params (it injects a
// literal `example: "example"` placeholder instead), so the examples shown in
// the docs live here and are applied when serving the spec (see
// `api/openapi.json/route.ts`), keyed by parameter name.
//
// Keyed by name means one entry per name across the whole API, so a param whose
// example depends on the endpoint does not belong here: `slug` did, and every
// map endpoint documented the tank example `is-7`. Those advertise their example
// in their own description instead ("Map slug (e.g. prokhorovka).", read back by
// `exampleFromDescription` in `./normalize`), which wins over this table.
export const PARAM_EXAMPLES: Record<string, string> = {
  tag: "FAME",
  nickname: "Animal",
  q: "uni",
};

export const playerSummary = z
  .object({
    account_id: z.number(),
    nickname: z.string(),
    // Lifetime win rate (0..1). Present on the top-players leaderboard rows.
    winrate: z.number().nullable().optional(),
    // The ranked metric over the last 30 days, beside the lifetime value, on
    // the lifetime leaderboard rows. Null when the player has not played inside
    // the window.
    wnx_30d: z.number().nullable().optional(),
    battles_30d: z.number().nullable().optional(),
    // Public badges (present on leaderboard/list rows): the owner connected this
    // account on the site, is an active non-anonymous supporter, and/or has a
    // linked Twitch channel.
    is_verified: z.boolean().optional(),
    is_supporter: z.boolean().optional(),
    twitch_login: z.string().nullable().optional(),
    // Tournament honours, for the winner's crest. Counted apart because a
    // featured event and a nightly gold ladder are not the same achievement.
    tournament_wins: z.number().optional(),
    tournament_featured_wins: z.number().optional(),
    tournament_best_title: z.string().nullable().optional(),
    // The Onslaught place ever held, for its crest. Absent rather than null on
    // the overwhelming majority, who have never been on the ranked board.
    onslaught_best_tier: z.string().nullable().optional(),
    onslaught_best_rank: z.number().nullable().optional(),
    onslaught_seasons: z.number().optional(),
  })
  .loose()
  .meta({
    id: "PlayerSummary",
    description: "Player row (additional fields may be present).",
  });

/**
 * The Onslaught season shapes, shared rather than co-located because three
 * endpoints describe the same seasons: the player board, the clan board and a
 * clan's own record. next-openapi-gen resolves a schema imported from another
 * route's file for its first importer only and emits a bare object for the
 * next, so a shape more than one route reads lives here.
 */
/** The current Onslaught season: window plus the rank thresholds the board
 * colors by (Elite / Master). */
export const onslaughtSeason = z
  .object({
    eventId: z.string(),
    name: z.string(),
    codename: z.string().nullable().meta({
      description:
        "Season codename ('Season of the Jade Dragon'), from the client; null if unavailable.",
    }),
    seasonOrdinal: z.string().nullable().meta({
      description:
        "Season ordinal word ('third' for Jade), selecting its themed rank art.",
    }),
    assetsRef: z.string().nullable().meta({
      description:
        "Mirror commit to build rank-art URLs from (null = live branch); pins a past season's art to when it was live.",
    }),
    startDate: z.string().nullable(),
    endDate: z.string().nullable(),
    ended: z.boolean().meta({
      description: "True once the season has ended (standings are final).",
    }),
    elitePosition: z.number().nullable().meta({
      description: "Top N ranks that are Elite tier.",
    }),
    masterPosition: z.number().nullable().meta({
      description:
        "Top N ranks that are at least Master (as far as the board reaches).",
    }),
    lastRecalculationTs: z.number().nullable().meta({
      description: "Unix seconds of the source's last leaderboard recompute.",
    }),
  })
  .meta({
    id: "OnslaughtSeason",
    description: "Onslaught season metadata.",
  });

/** One entry of the season selector. Mirrors the game's full season history so
 * the list is complete; `available` marks the seasons we hold data for (the rest
 * render disabled). */
export const onslaughtSeasonRef = z
  .object({
    key: z.string().meta({ description: "Stable list key." }),
    label: z.string().meta({
      description:
        "Display label ('Season of the Jade Dragon' or 'Year of the Griffin').",
    }),
    ordinal: z.string().nullable().meta({
      description:
        "Season ordinal word ('third'), which is how the client keys its own season names. Null for a year archive.",
    }),
    available: z.boolean().meta({
      description: "True when we hold standings for this season (selectable).",
    }),
    eventId: z.string().nullable().meta({
      description: "Season id to navigate to (available seasons only).",
    }),
  })
  .meta({ id: "OnslaughtSeasonRef", description: "A season selector entry." });

/**
 * A podium position on one of the clan leaderboards. Shared rather than
 * co-located because it rides along with a clan wherever one is returned: the
 * detail payload, the leaderboard rows, search.
 */
export const clanRankBadge = z
  .object({
    board: z.enum(ClanBoard).meta({
      description: "The leaderboard this placing is on.",
      "x-enum-source": "CLAN_BOARD",
    } as EnumMeta),
    rank: z.number().int(),
  })
  .meta({
    id: "ClanRankBadge",
    description:
      "A top-ten position the clan currently holds on one leaderboard.",
  });

export const clanSummary = z
  .object({
    clan_id: z.number(),
    tag: z.string(),
    name: z.string(),
    // Battle-weighted mean lifetime win rate (0..1) of the roster.
    winrate: z.number().nullable().optional(),
    // The roster's rating over the last 30 days (members who played inside it,
    // weighted by their battles there), beside the lifetime value, on the
    // lifetime leaderboard rows. WNX on a PR or WTR board. Null when no member
    // played inside the window.
    wnx_30d: z.number().nullable().optional(),
    battles_30d: z.number().nullable().optional(),
    badges: z.array(clanRankBadge).optional(),
    // Tournament honours, for the winner's crest beside the tag. Absent rather
    // than zero when the clan has never won one.
    tournament_wins: z.number().optional(),
    tournament_featured_wins: z.number().optional(),
    tournament_best_title: z.string().nullable().optional(),
  })
  .loose()
  .meta({
    id: "ClanSummary",
    description: "Clan row (additional fields may be present).",
  });


/** How well one pairing fits, every axis 0..1 and the score 0..100. */
export const recruitmentFit = z
  .object({
    score: z.number().meta({ description: "Overall fit, 0 to 100." }),
    level: z.number().meta({
      description:
        "How close the two ratings are, 0 to 1 (1 when equal, about 0.6 at 20% apart).",
    }),
    activity: z.number().meta({
      description:
        "How close the two 30-day battle counts are, 0 to 1. Far looser than the level.",
    }),
    language: z.number().meta({
      description:
        "1 when the two share a language, 0 when they share none, 0.5 when either side has none we know.",
    }),
  })
  .meta({ id: "RecruitmentFit" });

/**
 * One bar of a five-star community histogram.
 *
 * Shared by every community rating endpoint, which is why the prose names no
 * subject: the shape and the meaning are identical whether the five stars were
 * given to a vehicle or to a map. The share travels with the count so the bar
 * needs no division at render, and so a client cannot draw a different
 * distribution from the same numbers.
 */
export const starBar = z
  .object({
    stars: z.number().int().meta({ description: "1 to 5." }),
    votes: z.number().int(),
    share: z
      .number()
      .meta({ description: "Share of this subject's votes, 0 to 1." }),
  })
  .meta({
    id: "StarBar",
    description: "One bar of a five-star histogram.",
  });

/**
 * What one server thinks of a rated subject, on its own.
 *
 * Shared for the same reason as the bar above, and the headline average is
 * global for the same reason in both features: a tank and an arena are the same
 * everywhere, so splitting the votes three ways would leave three averages
 * nobody should trust. The split is still worth showing, because the servers
 * play different metas.
 */
export const regionVerdict = z
  .object({
    region: regionPath,
    votes: z.number().int(),
    overall: z.number().nullable(),
    fun: z.number().nullable(),
  })
  .meta({
    id: "RegionVerdict",
    description: "One server's own verdict on a rated subject.",
  });

/**
 * The language Wargaming's own words are answered in.
 *
 * The same `language` the rest of the API uses for this. What it selects is the
 * words Wargaming owns, so an unpublished language falls back to English and
 * `Content-Language` says so.
 */
export const playerAchievementsQuery = z.object({
  language: answerLanguageField.optional(),
});

export const playerTankQuery = z.object({
  language: answerLanguageField.optional(),
});
