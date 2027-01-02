import { Region } from "../../region";
import type { Transport } from "../../client/transport";
import { WgLanguage } from "../../language";
import type { FieldPath, Selected } from "../../fields";
import { buildQuery } from "../../query";
import { chunkArray } from "../../util";
import { WargamingApiError } from "../../client/transport";

/** Sort order for `clans/list` (`order_by`). */
export enum ClanListOrder {
  Name = "name",
  NameDesc = "-name",
  MembersCount = "members_count",
  MembersCountDesc = "-members_count",
  CreatedAt = "created_at",
  CreatedAtDesc = "-created_at",
}

/** Extra blocks `clans/info` can add (`extra`). */
export enum ClanInfoExtra {
  PrivateOnlineMembers = "private.online_members",
}

/** Changes the `members` field shape of `clans/info` (`members_key`). */
export enum ClanInfoMembersKey {
  /** `members` becomes an object keyed by `account_id`. */
  Id = "id",
}

/** Clan emblem links by size (each size → `{ portal, wot }` URLs). */
export type ClanEmblems = Record<string, { portal?: string; wot?: string }> | null;

/** `/wot/clans/list/` — a clan search result. */
export type ClanListItem = {
  clan_id: number;
  color: string;
  created_at: number;
  members_count: number;
  name: string;
  tag: string;
  emblems: ClanEmblems;
};

/** A member row inside `clans/info`. */
export type ClanInfoMember = {
  account_id: number;
  account_name: string;
  joined_at: number;
  role: string;
  role_i18n: string;
};

/** Restricted `clans/info` treasury data (needs `access_token`). */
export type ClanTreasury = { credits: number; crystal: number; gold: number };

/** Restricted `clans/info` block (needs `access_token` / `extra`). */
export type ClanPrivateInfo = {
  online_members: number[];
  treasury: number;
  clan_treasury: ClanTreasury;
};

/** `/wot/clans/info/` — full clan details. */
export type ClanInfo = {
  accepts_join_requests: boolean;
  clan_id: number;
  color: string;
  created_at: number;
  creator_id: number;
  creator_name: string;
  description: string;
  description_html: string;
  is_clan_disbanded: boolean;
  leader_id: number;
  leader_name: string;
  members_count: number;
  motto: string;
  name: string;
  old_name: string;
  old_tag: string;
  renamed_at: number;
  tag: string;
  updated_at: number;
  emblems: ClanEmblems;
  /** Default shape; becomes an object keyed by `account_id` with `members_key: id`. */
  members: ClanInfoMember[];
  private: ClanPrivateInfo | null;
};

/** Short clan info embedded in `clans/accountinfo`. */
export type ClanShortInfo = {
  clan_id: number;
  color: string;
  created_at: number;
  members_count: number;
  name: string;
  tag: string;
  emblems: ClanEmblems;
};

/** `/wot/clans/accountinfo/` — a player's clan membership. */
export type ClanAccountInfo = {
  account_id: number;
  account_name: string;
  joined_at: number;
  role: string;
  role_i18n: string;
  clan: ClanShortInfo | null;
};

/** `/wot/clans/glossary/` — clan entity dictionaries. */
export type ClanGlossary = { clans_roles: Record<string, string> };

/** `/wot/clans/memberhistory/` — one past/current clan membership. */
export type ClanMemberHistoryEntry = {
  account_id: number;
  clan_id: number;
  joined_at: number;
  left_at: number;
  role: string;
};

/** `/wot/clans/messageboard/` — a clan message-board post (needs `access_token`). */
export type ClanMessageBoardPost = {
  author_id: number;
  created_at: number;
  editor_id: number;
  is_read: boolean;
  message: string;
  updated_at: number;
};

/** WG caps `clans/info` and `clans/accountinfo` at 100 ids per request. */
const CLAN_BATCH_SIZE = 100;

/** `/wot/clans/*` — clan search, details, membership and history. */
export class ApiClansResource {
  constructor(
    private readonly t: Transport,
    private readonly region: Region,
  ) {}

  /** `/wot/clans/list/` — search/sort clans (one page). */
  async list<const F extends readonly FieldPath<ClanListItem>[] = readonly never[]>(params: {
    search?: string;
    orderBy?: ClanListOrder;
    limit?: number;
    pageNo?: number;
    fields?: F;
    language?: WgLanguage;
  } = {}): Promise<Selected<ClanListItem, F>[]> {
    const query = buildQuery(params);
    if (params.search) query.search = params.search;
    return this.t.wgFetch<Selected<ClanListItem, F>[]>(
      this.region,
      "/wot/clans/list/",
      query,
    );
  }

  /** `/wot/clans/info/` — full details for one clan. */
  async info<const F extends readonly FieldPath<ClanInfo>[] = readonly never[]>(params: {
    clanId: number;
    extra?: readonly ClanInfoExtra[];
    membersKey?: ClanInfoMembersKey;
    accessToken?: string;
    fields?: F;
    language?: WgLanguage;
  }): Promise<Selected<ClanInfo, F> | null> {
    const query = this.#infoQuery(params);
    query.clan_id = String(params.clanId);
    const data = await this.t.wgFetch<Record<string, Selected<ClanInfo, F> | null>>(
      this.region,
      "/wot/clans/info/",
      query,
    );
    return data[String(params.clanId)] ?? null;
  }

  /** Batched `clans/info` (WG caps a request at 100 clan ids). */
  async infoBatch<const F extends readonly FieldPath<ClanInfo>[] = readonly never[]>(params: {
    clanIds: number[];
    extra?: readonly ClanInfoExtra[];
    accessToken?: string;
    fields?: F;
    language?: WgLanguage;
    /**
     * Throw when every chunk failed instead of answering with an empty Map.
     *
     * Off by default, because most callers read a page of clans and would
     * rather render what came back. Pass it when an empty answer would be
     * acted upon as a fact, which `getClansFullInfoBatch` does: the clan
     * refresh drain reads "not in the Map" as "this clan no longer exists"
     * and deletes the row from its queue. See `#keyedBatch`.
     */
    strict?: boolean;
  }): Promise<Map<number, Selected<ClanInfo, F>>> {
    const query = this.#infoQuery(params);
    return this.#keyedBatch(
      "/wot/clans/info/",
      "clan_id",
      params.clanIds,
      query,
      params.strict ?? false,
    );
  }

  #infoQuery(params: {
    extra?: readonly ClanInfoExtra[];
    membersKey?: ClanInfoMembersKey;
    accessToken?: string;
    fields?: readonly string[];
    language?: WgLanguage;
  }): Record<string, string> {
    const query = buildQuery(params);
    if (params.membersKey) query.members_key = params.membersKey;
    return query;
  }

  /** `/wot/clans/accountinfo/` — one player's clan membership. */
  async accountinfo<const F extends readonly FieldPath<ClanAccountInfo>[] = readonly never[]>(params: {
    accountId: number;
    fields?: F;
    language?: WgLanguage;
  }): Promise<Selected<ClanAccountInfo, F> | null> {
    const query = buildQuery(params);
    query.account_id = String(params.accountId);
    const data = await this.t.wgFetch<Record<string, Selected<ClanAccountInfo, F> | null>>(
      this.region,
      "/wot/clans/accountinfo/",
      query,
    );
    return data[String(params.accountId)] ?? null;
  }

  /** Batched `clans/accountinfo` (WG caps a request at 100 account ids). */
  async accountinfoBatch<const F extends readonly FieldPath<ClanAccountInfo>[] = readonly never[]>(params: {
    accountIds: number[];
    fields?: F;
    language?: WgLanguage;
  }): Promise<Map<number, Selected<ClanAccountInfo, F>>> {
    return this.#keyedBatch(
      "/wot/clans/accountinfo/",
      "account_id",
      params.accountIds,
      buildQuery(params),
    );
  }

  /** `/wot/clans/glossary/` — clan entity dictionaries (roles). */
  async glossary<const F extends readonly FieldPath<ClanGlossary>[] = readonly never[]>(
    params: { fields?: F; language?: WgLanguage } = {},
  ): Promise<Selected<ClanGlossary, F>> {
    return this.t.wgFetch<Selected<ClanGlossary, F>>(
      this.region,
      "/wot/clans/glossary/",
      buildQuery(params),
    );
  }

  /** `/wot/clans/memberhistory/` — a player's last 10 clan memberships. */
  async memberhistory<const F extends readonly FieldPath<ClanMemberHistoryEntry>[] = readonly never[]>(params: {
    accountId: number;
    fields?: F;
    language?: WgLanguage;
  }): Promise<Selected<ClanMemberHistoryEntry, F>[]> {
    const query = buildQuery(params);
    query.account_id = String(params.accountId);
    const data = await this.t.wgFetch<Record<string, Selected<ClanMemberHistoryEntry, F>[] | null>>(
      this.region,
      "/wot/clans/memberhistory/",
      query,
    );
    return data[String(params.accountId)] ?? [];
  }

  /**
   * `/wot/clans/messageboard/` — the caller's clan message board (needs
   * `access_token`). WG labels this method deprecated, but it stays live.
   */
  async messageboard<const F extends readonly FieldPath<ClanMessageBoardPost>[] = readonly never[]>(params: {
    accessToken: string;
    fields?: F;
  }): Promise<Selected<ClanMessageBoardPost, F>[]> {
    return this.t.wgFetch<Selected<ClanMessageBoardPost, F>[]>(
      this.region,
      "/wot/clans/messageboard/",
      buildQuery(params),
    );
  }

  /**
   * Chunk a batched id-keyed endpoint and merge the non-null entries into a Map.
   *
   * A failed chunk is swallowed so a caller reading a hundred clans gets the
   * ninety that answered. With `strict`, a call where EVERY chunk failed
   * rethrows instead, and that distinction is the whole point: an empty Map is
   * how this endpoint says "none of these ids exist", so returning one for a
   * call that never got an answer states a fact that was never established.
   *
   * Measured on China, 2026-12-02: the clan refresh drain asks for five ids,
   * which is one chunk, and the shared `demo` id refuses `clans/info` whenever
   * our own player-side traffic saturates it. Every refusal arrived as an empty
   * Map, the drain read it as five ghosts, and it deleted five rows of a
   * 32,319-clan seed per pass, about 1,480 of them before this was found. The
   * drain's own guard could not help: it catches a rejection, and nothing here
   * ever rejected.
   *
   * It is opt-in rather than the default because the other six callers enrich a
   * listing, where an empty answer costs a column rather than a row, and a
   * throw would turn a Wargaming outage into a failed page.
   *
   * The original reason is rethrown rather than wrapped, so a caller can still
   * branch on `WargamingApiError.code`.
   */
  async #keyedBatch<R>(
    path: string,
    idKey: string,
    ids: number[],
    query: Record<string, string>,
    strict = false,
  ): Promise<Map<number, R>> {
    const out = new Map<number, R>();
    const unique = Array.from(new Set(ids));
    if (unique.length === 0) return out;
    const chunks = chunkArray(unique, CLAN_BATCH_SIZE);
    const results = await Promise.allSettled(
      chunks.map((batch) => this.#chunk<R>(path, idKey, batch, query, out)),
    );
    let failed = 0;
    let firstReason: unknown;
    results.forEach((res, i) => {
      if (res.status === "rejected") {
        failed += 1;
        if (firstReason === undefined) firstReason = res.reason;
        console.error(`[clans ${path}] chunk failed:`, res.reason);
        return;
      }
      // A chunk whose every id was refused alone is a chunk that learned
      // NOTHING, and `strict` has to see it: bisecting a realm-wide outage
      // bottoms out at one id per request and each leaf returns rather than
      // throwing, so without this the recursion would quietly turn the very
      // outage `strict` was written for into an empty answer. One hole in a
      // chunk is a success; a chunk that is all hole is a failure.
      const chunk = chunks[i];
      if (chunk !== undefined && res.value === chunk.length) {
        failed += 1;
        if (firstReason === undefined) {
          firstReason = new WargamingApiError(
            "SOURCE_NOT_AVAILABLE",
            `Wargaming API error: SOURCE_NOT_AVAILABLE`,
          );
        }
      }
    });
    if (strict && failed > 0 && failed === results.length) {
      throw firstReason instanceof Error
        ? firstReason
        : new Error(`[clans ${path}] every chunk failed`);
    }
    return out;
  }

  /**
   * One chunk, halved rather than lost when a single id in it is unreadable.
   *
   * Wargaming serves some clan ids with a permanent `SOURCE_NOT_AVAILABLE`
   * (504) and the refusal is contagious: measured on 2027-01-02, EU clan
   * 500,261,855 is refused on its own on every attempt, and a request pairing
   * it with a healthy id is refused whole. Flat, that costs the ninety-nine
   * clans beside it, and costs them again on every later pass, since nothing
   * unwritten is remembered. The id-space walk met several of them clustered in
   * 500,261,600 to 500,262,500 and lost four hundred clans to them across two
   * runs while waiting out an error no wait can clear.
   *
   * So the read degrades the way the write already does one layer over
   * (`writeLiveClans` falls back to one row at a time on a tag collision) and
   * the way the account batches in this same SDK already do on
   * `INVALID_ACCOUNT_ID`: halve, recurse, and drop the single id that is still
   * refused alone. About fourteen requests to isolate one bad id in a hundred,
   * against a hundred for one-at-a-time. It answers with how many ids it could
   * not read, because a chunk that is ALL hole has to stay a failure.
   *
   * **Only on that code.** A quota refusal must keep failing the whole chunk:
   * splitting it sends two requests to a bucket that has just said no, then
   * four, which is the amplification `Transport` deliberately avoids by not
   * retrying a quota refusal at all. Narrowed here for `isTagCollision`'s
   * reason, that degrading the wrong error hides a different bug entirely.
   *
   * It does relax what `strict` promises, for one case and knowingly: an id
   * refused ALONE is left out of the Map, so a caller reading "not in the Map"
   * as "not a clan" reads a refusal as an absence, which is the exact thing
   * `strict` exists to prevent. The trade is that this refusal is permanent,
   * so there is no later call that would ever answer differently, against
   * ninety-nine clans lost on every pass for as long as the realm holds a bad
   * id. The id is named on the console rather than swallowed.
   */
  async #chunk<R>(
    path: string,
    idKey: string,
    ids: number[],
    query: Record<string, string>,
    out: Map<number, R>,
  ): Promise<number> {
    if (ids.length === 0) return 0;
    try {
      const data = await this.t.wgFetch<Record<string, R | null>>(
        this.region,
        path,
        { ...query, [idKey]: ids.join(",") },
      );
      for (const [id, value] of Object.entries(data)) {
        if (value != null) out.set(Number(id), value);
      }
      return 0;
    } catch (err) {
      if (!isUnreadableSource(err)) throw err;
      if (ids.length === 1) {
        console.error(
          `[clans ${path}] ${ids[0]} is refused on its own and poisons any ` +
            `request holding it, skipping it`,
        );
        return 1;
      }
      const mid = Math.floor(ids.length / 2);
      const [lo, hi] = await Promise.all([
        this.#chunk(path, idKey, ids.slice(0, mid), query, out),
        this.#chunk(path, idKey, ids.slice(mid), query, out),
      ]);
      return lo + hi;
    }
  }
}

/**
 * Whether this failure is one that a single id in the request can cause.
 *
 * `SOURCE_NOT_AVAILABLE` is the upstream behind the API having refused, which
 * happens both for a realm-wide outage and for one unreadable clan, and the
 * two are told apart by asking for less: an outage refuses the halves too, and
 * a bad id is cornered in about fourteen requests.
 */
function isUnreadableSource(err: unknown): boolean {
  return (
    err instanceof WargamingApiError && err.code === "SOURCE_NOT_AVAILABLE"
  );
}
