// Imported from deep, env-free module paths rather than the package barrels on
// purpose: `scripts/inject-openapi-enums.ts` loads this module during the build
// chain (incl. `postinstall`, which may run with no env), and the barrels
// re-export `env.ts` whose t3-env validation would throw when the WG app ids are
// absent. Each enum file below imports nothing that reaches env, so this stays a
// pure, env-free value source. (The app-side `schemas.ts` still imports these
// enums from the barrels, the usual convention, only this build-tooling module
// takes the deep-path exception.)
import { RatingMetric } from "@unicum.gg/shared/constants/rating";
import { RatingColor } from "@unicum.gg/shared/wot/ratings";
import {
  RatingScale,
  RatingScaleUnit,
} from "@unicum.gg/shared/wot/rating-scales";
import { GlossaryCategory } from "@unicum.gg/shared/glossary/category";
import { GlossaryLinkTarget } from "@unicum.gg/shared/glossary/links";
import { MapGameMode } from "@unicum.gg/shared/wot/maps/game-modes";
import { MapCamouflage } from "@unicum.gg/shared/wot/maps/camouflage";
import { BattleType } from "@unicum.gg/shared/wot/maps/battle-types";
import {
  TournamentRangeColumn,
  TournamentShow,
  TournamentSortBy,
  TournamentSortDir,
} from "@unicum.gg/shared/wot/tournaments";
import { ClanBoard } from "@unicum.gg/shared/clans/badges";
import {
  ManeuversBoardKind,
  ManeuversOrder,
  ManeuversSort,
} from "@unicum.gg/shared/wot/maneuvers-query";
import {
  StrongholdPeriod,
  StrongholdSort,
  StrongholdTier,
} from "@unicum.gg/shared/constants/stronghold";
import { MarkWindow } from "@unicum.gg/shared/players/mark-progress";
import { SessionGranularity } from "@unicum.gg/shared/players/sessions";
import { StatWindowMode, StatWindowUnit } from "@unicum.gg/shared/players/stat-window";
import {
  BattleCatalogSort,
  BattleResultFilter,
} from "@unicum.gg/shared/players/battle-filters";
import { BattleCommentStatus } from "@unicum.gg/shared/db/schema/battle-comments";
import { ActivityWindow } from "@unicum.gg/shared/wot/player-activity";
import { ServerStatsRange } from "@unicum.gg/shared/wot/server-stats";
import { SpawnDirection } from "@unicum.gg/shared/wot/tanks/videos";
import { TankClient } from "@unicum.gg/shared/wot/tanks/common-test";
import { PaintLock } from "@unicum.gg/shared/wot/paint-lock";
import {
  LoadoutItemKind,
  LoadoutMode,
} from "@unicum.gg/shared/wot/loadout-stats";
import { MapFinishReason } from "@unicum.gg/shared/wot/maps/statistics";
import { TankBattleMode } from "@unicum.gg/shared/wot/tank-modes";
import { LanguageSource } from "@unicum.gg/shared/wot/language-flags";
import { TankAxis } from "@unicum.gg/shared/wot/tank-spec-fields";
import {
  BattleFormat,
  BattleResult,
  TankVideoStatus,
} from "@unicum.gg/shared/db/schema/tank-videos";
import {
  ReviewOutcome,
  TankRatingAxis,
  TankReviewStatus,
  VoterBracket,
} from "@unicum.gg/shared/db/schema/tank-ratings";
import { MapRatingAxis } from "@unicum.gg/shared/db/schema/map-ratings";
import {
  RatingBlock,
  RatingConsensus,
} from "@unicum.gg/shared/wot/tank-ratings";
import {
  FeedbackSentiment,
  FeedbackTopic,
} from "@unicum.gg/shared/feedback/index";
import { VehicleType } from "@unicum.gg/wargaming/api/wot/encyclopedia";
import { REGIONS } from "@unicum.gg/wargaming/region";
import {
  BracketType,
  TournamentGameMode,
  TournamentStatus,
} from "@unicum.gg/wargaming/tournaments/wot/catalog";
import { TournamentTeamStatus } from "@unicum.gg/wargaming/tournaments/wot/teams";
import { TopPlayersPeriod } from "@unicum.gg/core/wargaming/wot/players/top/period";
import { TopClansPeriod } from "@unicum.gg/core/wargaming/wot/clans/top/period";

/**
 * The single source for every enum param/field in the public API doc.
 *
 * next-openapi-gen's static AST reader can only pull an enum's values from an
 * inline literal or a same-file const (never an imported array or a native
 * enum), so `z.enum(SomeEnum)` in `schemas.ts` produces a param with no `enum`
 * in the generated spec. Rather than re-typing every value as a guarded literal,
 * each such schema carries an `x-enum-source` marker naming a key here, and
 * `scripts/inject-openapi-enums.ts` fills the values from these domain enums
 * after generation. So the domain enum is the one source: add a value there and
 * it flows to Zod validation (via `z.enum`) and to the doc/SDK (via injection),
 * with no literal to keep in sync.
 */
export const OPENAPI_ENUM_SOURCES = {
  // `REGIONS`, the regions we SERVE, not `Region`, every realm the SDK can
  // address. The two stopped being the same when China and Russia were
  // declared, and documenting a realm whose every endpoint answers 404 would
  // hand each generated client a region it can call and never get an answer
  // from. Matches `regionPath` in `schemas.ts`, which is derived the same way.
  REGION: [...REGIONS],
  METRIC: Object.values(RatingMetric),
  RATING_COLOR: Object.values(RatingColor),
  RATING_SCALE: Object.values(RatingScale),
  RATING_SCALE_UNIT: Object.values(RatingScaleUnit),
  PLAYER_PERIOD: Object.values(TopPlayersPeriod),
  CLAN_PERIOD: Object.values(TopClansPeriod),
  MAP_MODE: Object.values(MapGameMode),
  MAP_CAMOUFLAGE: Object.values(MapCamouflage),
  MAP_BATTLE_TYPE: Object.values(BattleType),
  CLAN_BOARD: Object.values(ClanBoard),
  STRONGHOLD_PERIOD: Object.values(StrongholdPeriod),
  STRONGHOLD_TIER: Object.values(StrongholdTier),
  STRONGHOLD_SORT: Object.values(StrongholdSort),
  BATTLE_RESULT: Object.values(BattleResult),
  TANK_VIDEO_STATUS: Object.values(TankVideoStatus),
  BATTLE_FORMAT: Object.values(BattleFormat),
  SPAWN_DIRECTION: Object.values(SpawnDirection),
  TANK_CLIENT: Object.values(TankClient),
  PAINT_LOCK: Object.values(PaintLock),
  LOADOUT_ITEM_KIND: Object.values(LoadoutItemKind),
  LOADOUT_MODE: Object.values(LoadoutMode),
  MAP_FINISH_REASON: Object.values(MapFinishReason),
  LANGUAGE_SOURCE: Object.values(LanguageSource),
  TANK_AXIS: Object.values(TankAxis),
  TANK_BATTLE_MODE: Object.values(TankBattleMode),
  VOTER_BRACKET: Object.values(VoterBracket),
  TANK_RATING_AXIS: Object.values(TankRatingAxis),
  MAP_RATING_AXIS: Object.values(MapRatingAxis),
  TANK_REVIEW_STATUS: Object.values(TankReviewStatus),
  RATING_CONSENSUS: Object.values(RatingConsensus),
  RATING_BLOCK: Object.values(RatingBlock),
  REVIEW_OUTCOME: Object.values(ReviewOutcome),
  SESSION_GRANULARITY: Object.values(SessionGranularity),
  STAT_WINDOW_UNIT: Object.values(StatWindowUnit),
  STAT_WINDOW_MODE: Object.values(StatWindowMode),
  BATTLE_RESULT_FILTER: Object.values(BattleResultFilter),
  BATTLE_CATALOG_SORT: Object.values(BattleCatalogSort),
  BATTLE_COMMENT_STATUS: Object.values(BattleCommentStatus),
  MARK_WINDOW: Object.values(MarkWindow),
  SERVER_STATS_RANGE: Object.values(ServerStatsRange),
  ACTIVITY_WINDOW: Object.values(ActivityWindow),
  VEHICLE_TYPE: Object.values(VehicleType),
  FEEDBACK_TOPIC: Object.values(FeedbackTopic),
  FEEDBACK_SENTIMENT: Object.values(FeedbackSentiment),
  GLOSSARY_CATEGORY: Object.values(GlossaryCategory),
  GLOSSARY_LINK_TARGET: Object.values(GlossaryLinkTarget),
  TOURNAMENT_STATUS: Object.values(TournamentStatus),
  TOURNAMENT_SHOW: Object.values(TournamentShow),
  TOURNAMENT_SORT_BY: Object.values(TournamentSortBy),
  TOURNAMENT_SORT_DIR: Object.values(TournamentSortDir),
  TOURNAMENT_RANGE_COLUMN: Object.values(TournamentRangeColumn),
  TOURNAMENT_GAME_MODE: Object.values(TournamentGameMode),
  TOURNAMENT_BRACKET_TYPE: Object.values(BracketType),
  TOURNAMENT_TEAM_STATUS: Object.values(TournamentTeamStatus),
  MANEUVERS_BOARD: Object.values(ManeuversBoardKind),
  MANEUVERS_SORT: Object.values(ManeuversSort),
  MANEUVERS_ORDER: Object.values(ManeuversOrder),
} satisfies Record<string, readonly string[]>;

/** Marker value a schema's `x-enum-source` may name. A typo is a compile error
 * where the marker is written, and the injection script throws on an unknown
 * one, so a source can never silently go unfilled. */
export type EnumSourceKey = keyof typeof OPENAPI_ENUM_SOURCES;
