import type { MapMarker } from "@unicum.gg/shared";
import type { BattleEconomy } from "@unicum.gg/shared";
import type { PlayerIdentity } from "@/components/entity/player-identity";
import type { LineupTank } from "./battle-lineup";

export type MapOverlay = {
  bounds: {
    bottomLeft: { x: number; z: number };
    upperRight: { x: number; z: number };
  };
  widthMeters: number;
  heightMeters: number;
  bases: { team1: MapMarker[]; team2: MapMarker[] };
  spawns: { team1: MapMarker[]; team2: MapMarker[] };
  controlPoint: MapMarker | null;
  pois: { marker: MapMarker; type: number }[];
};

export type { BattleEconomy };

/**
 * Which view of a battle is open, as the game's own results screen names them.
 *
 * Here rather than beside the component that draws them, because the battle
 * page reads `?tab=` on the server, and a value imported from a client module
 * reaches a server component as a client reference rather than as a string.
 */
export enum BattleTab {
  /** A recorder's own results screen, on their side of the battle. */
  Personal = "personal",
  Teams = "teams",
  Report = "report",
  Replay = "replay",
}

/**
 * The query params a battle's own page keeps its view in, so a link names the
 * view and the player it was copied from. Here for the reason `BattleTab` is:
 * the page reads them on the server.
 */
export enum BattleParam {
  Tab = "tab",
  /** The opened player, by battle-scoped vehicle id rather than nickname:
   * a bot or an account we never named has a vehicle and no name. */
  Player = "player",
}

/**
 * What the battle endpoint hands over, as the roster and its panel read it.
 *
 * Kept apart from both so the panel and the table agree by construction rather
 * than by two hand-written copies drifting.
 */
/**
 * Whether a participant is driven by the game rather than by a player: the
 * battle result names no account for it. Event modes field dozens of them (the
 * Winter Raid's turrets and guardians), and read as "unknown" they looked like
 * players we had failed to identify, where an account with no row here is.
 */
export function isBot(participant: { account?: number | null }): boolean {
  return participant.account == null;
}

export type Participant = {
  /** Battle-scoped vehicle id, unique within the battle. */
  id: number;
  account?: number;
  player: PlayerIdentity | null;
  team: number;
  /** Their platoon's number within their team, absent when they went in alone. */
  squad?: number;
  tank: {
    id: number;
    shortName: string;
    name: string;
    tier: number;
    type: string;
    nation: string;
    tag: string;
    slug: string | null;
    /** An event mode's vehicle, on which nobody has a published record. */
    isEvent: boolean;
    /** Metres, top configuration, before crew and equipment. */
    viewRange?: number | null;
  } | null;
  /** Their real view range in metres, moving and still, when their whole
   * loadout is known (the recorder's). */
  vision?: { moving: number; still: number } | null;
  /** Every tank they fought in, when it was more than one (Frontline). */
  lineup?: LineupTank[];
  /**
   * Their whole line as a bag of numbers.
   *
   * Every field is optional because the mod sends each only when it is
   * non-zero, and because a battle recorded by a client older than a field
   * carries none of it. A missing figure means "nothing to report", which is
   * why the panel drops its row rather than drawing a zero.
   */
  own: Partial<Record<string, number>>;
  /** The medals this battle awarded them, by the game's own ids. */
  medals?: number[];
  rating: Partial<Record<string, number | null>>;
  /**
   * What the battle earned them, present only for the player whose page this
   * is AND only when their own client reported it. See `BattleEconomy`.
   */
  personal?: BattleEconomy | null;
  /** What they had fitted, per life, when a recording of this battle said so. */
  loadouts?: BattleLoadoutView[];
};

/** One loadout slot, named and pictured, or empty. */
export type BattleLoadoutSlot = {
  name: string | null;
  image: string | null;
  overlay: string | null;
};

/** One vehicle's loadout for one life, as the battle endpoint names it. */
export type BattleLoadoutView = {
  life: number;
  optDevices: BattleLoadoutSlot[];
  boosters: BattleLoadoutSlot[];
  consumables: BattleLoadoutSlot[];
  shells: { kind: string; count: number; premium: boolean; image: string | null }[];
  fieldMods: BattleLoadoutSlot[];
  /** Both equipment setups and which was played, when there were two. */
  deviceSetups?: {
    active: number;
    layouts: { optDevices: BattleLoadoutSlot[]; boosters: BattleLoadoutSlot[] }[];
  };
  /** Both ammunition setups and which was played, when there were two. */
  ammoSetups?: {
    active: number;
    layouts: {
      consumables: BattleLoadoutSlot[];
      shells: { kind: string; count: number; premium: boolean; image: string | null }[];
    }[];
  };
  crew: {
    role: string;
    roleImage: string | null;
    skills: { name: string; image: string }[];
  }[];
};

export type BattleDetailData = {
  id: string;
  duration: number | null;
  winnerTeam: number | null;
  finishReason: number | null;
  server: string | null;
  clientVersion: string | null;
  reporters: number;
  /** Whether the archive holds this battle's replay, so the viewer has something to draw. */
  hasReplay: boolean;
  /**
   * Where one player's mark stood after this battle, and after the one before,
   * with `account` naming whose gun it is.
   *
   * The owner has to travel with the figure. It comes from one client's own
   * results, so in a battle somebody else reported it belongs to them, and a
   * page showing another participant was putting a stranger's mark and a
   * stranger's progress under its own player's name.
   */
  mark: { percent: number; previous: number | null; account: number } | null;
  participants: Participant[];
};
