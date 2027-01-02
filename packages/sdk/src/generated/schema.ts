export interface paths {
    "/{region}/players/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search players
         * @description Search players by nickname prefix (minimum 3 characters). Returns the combined result set in a single JSON response: our database hits first, then Wargaming API hits (deduped). Waits for the (rate-limited) Wargaming call, so it can be slower than the streamed variant. For progressive results, use `/search/ndjson`.
         */
        get: operations["get-{region}-players-search"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/search/ndjson": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search players (streamed)
         * @description Search players by nickname prefix (minimum 3 characters). Streams NDJSON (one JSON object per line): a `local` chunk from our database first (instant), then a `remote` chunk from the Wargaming API (deduped against local) as it arrives. For a single combined JSON response, use `/search`.
         */
        get: operations["get-{region}-players-search-ndjson"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/top": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Top players
         * @description Player leaderboard for a region.
         */
        get: operations["get-{region}-players-top"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/battles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Battles and replays
         * @description Every battle whose `.wotreplay` file was archived, whether the unicum.gg mod sent it or a player uploaded it on the site, each drawn from the player who recorded it, which is the one point of view a replay holds: the map, the mode, their vehicle, what they did and what they had fitted, and a 2D replay on the battle's own page. Ranked by the recorder's damage by default, or their assisted damage, experience or kills, or by date (`recent`). Filtered by mode, map and game update on the battle, and by vehicle and result on the recorder (`version=latest` for the newest update the catalogue holds). A recorder who keeps their battle list private is left out, with their replays.
         */
        get: operations["get-{region}-battles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/clanless": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clanless players
         * @description Active players with no clan, ranked by rating. The ranking by fit for one clan is `/me`, for the signed-in player's own clan only.
         */
        get: operations["get-{region}-players-clanless"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/clanless/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clanless players for my clan
         * @description The active players with no clan, ranked by how well each fits the signed-in player's own clan (its active members' rating, rhythm and language). Any member may ask. Signed out, clanless, or signed in on another server answers with no ranking rather than an error.
         */
        get: operations["get-{region}-players-clanless-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/compare": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Compare players
         * @description Inputs for a side-by-side comparison of up to 4 players (`?names=a,b,c`): each player's tracked row, latest snapshot and raw per-tank stats, plus the vehicle catalogue and the WN8/WNX expected-value tables the ratings derive from. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-players-compare"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/coverage": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player coverage
         * @description How much of the realm's player base has actually been read: accounts held, how many of those hold a career record, and whether the realm is still on its first pass. Read straight off the materialized coverage row and never recomputed, so it is cheap enough to sit in the chrome of every page; the counters are null until that row carries the figure.
         */
        get: operations["get-{region}-players-coverage"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/distribution": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player distribution
         * @description How the region's tracked players are spread across win rate and each rating, as histograms, over their careers and over the last 30 days, and how its battles are spread across tiers and vehicle classes. Materialised hourly rather than read live: the histograms are a full scan of the region's players. 404 until the first run. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-players-distribution"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/languages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player languages
         * @description Languages the region's ranked players speak (inferred from their clan history), with total and strict (single-language) counts, over the pool of the requested leaderboard period (and tier floor, on a recent period). Backs the by-language leaderboards.
         */
        get: operations["get-{region}-players-languages"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/marks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Marks of Excellence leaderboard
         * @description Players ranked by how many guns carry three Marks of Excellence, in total or at one tier. `tiers` names the tiers with a ranking, `coverage` says which accounts it is drawn from.
         */
        get: operations["get-{region}-players-marks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/marks/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My place on the Marks of Excellence board
         * @description The signed-in player's row and rank on the region's Marks of Excellence board, under the same sort and language as the board, however deep it is. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
         */
        get: operations["get-{region}-players-marks-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/onslaught": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Onslaught leaderboard
         * @description The Onslaught (Competitive 7) ranked leaderboard for a region,
         */
        get: operations["get-{region}-players-onslaught"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/onslaught/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Onslaught season history
         * @description How an Onslaught season's leaderboard moved while it ran: how many players held a place, and what it cost to hold Legend or Champion, sampled through the season. The game recomputes its board every few minutes and serves only the current instant, keeping no history of its own, so this series exists because we recorded it.
         */
        get: operations["get-{region}-players-onslaught-history"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/onslaught/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My place in the Onslaught standings
         * @description The signed-in player's row and Wargaming's own place for it in a season's Onslaught standings, or the place they held and lost this season. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
         */
        get: operations["get-{region}-players-onslaught-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/rampage": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Rampage leaderboard
         * @description The Rampage player leaderboard for a region, ranked by the chosen `sort` column (MR by default). Only players with at least 100 Rampage battles are ranked. Rampage is the event Wargaming carries as `statistics.fallout`, which this board was published as "Steel Hunter" until October 2026; the two are different modes and Wargaming publishes no Steel Hunter statistics at all. The mode is not in the current rotation, so the totals behind this ranking are not moving.
         */
        get: operations["get-{region}-players-rampage"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/rampage/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My place on the Rampage board
         * @description The signed-in player's row and rank on the region's Rampage board, under the chosen column, however deep it is. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
         */
        get: operations["get-{region}-players-rampage-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/streamers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Streamers leaderboard
         * @description Every Twitch streamer linked to an account of the region, with that account's ratings, the channel's followers and its hours and viewers over the last 7 days. Unranked and whole, at most a couple of hundred rows: sort it however you need.
         */
        get: operations["get-{region}-players-streamers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/tanks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tanks leaderboard
         * @description Players ranked by how many tanks they have played, in total or at one tier, with their verified garage beside it where one exists. `tiers` names the tier columns, `coverage` says which accounts the ranking is drawn from.
         */
        get: operations["get-{region}-players-tanks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/tanks/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My place on the tanks board
         * @description The signed-in player's row and rank on the region's tanks board, under the same sort and language as the board, however deep it is. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
         */
        get: operations["get-{region}-players-tanks-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/top/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My place on the player leaderboard
         * @description The signed-in player's row and rank on the region's player leaderboard (lifetime, or a recent window at a tier floor, optionally narrowed to a language), by the chosen metric, however deep it is. The subject is the session: there is no parameter naming a player. Signed out, or signed in on another server, answers with no position rather than an error.
         */
        get: operations["get-{region}-players-top-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Competitive rating leaderboard
         * @description Players ranked by a skill rating learned from every 7v7 Onslaught tournament match we mirror, rated per player from the rosters rather than per team. Ranked: ten matches or more, the last inside 180 days. Rebuilt nightly. Also carries how often the rating's tournament forecast picks the winner over the trailing year.
         */
        get: operations["get-{region}-players-tournaments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/winrate-by-tier": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Win rate by tier and rating band
         * @description What each band of the region's players wins at each tier: the band's wins at that tier over its battles there. Rebuilt nightly as a by-product of the pass over the per-vehicle snapshots, the only place a win rate per tier exists. 404 until the first run. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-players-winrate-by-tier"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/battles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Battles and replays
         * @description Every archived `.wotreplay` across every server at once, whether the unicum.gg mod sent it or a player uploaded it on the site, each drawn from the player who recorded it, which is the one point of view a replay holds: the map, the mode, their vehicle, what they did and what they had fitted, and a 2D replay on the battle's own page. Region-less because a replay is not a rating: a map, a vehicle and a damage figure mean the same thing on every server, so there is nothing to compare within a realm. `/{region}/battles` is the same catalogue narrowed to one, and every row says which realm it came from. Ranked by the recorder's damage by default, or their assisted damage, experience or kills, or by date (`recent`). Filtered by mode, map and game update on the battle, and by vehicle and result on the recorder (`version=latest` for the newest update the catalogue holds). A recorder who keeps their battle list private is left out, with their replays.
         */
        get: operations["get-battles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/replays/upload": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Upload a replay
         * @description Add a finished battle to the site from its `.wotreplay` file, for players who do not run the mod. Requires a signed-in Wargaming account, and the file must have been recorded by that account: a replay names who recorded it, and a battle is a statement about thirty players, so the one claim an account is in a position to make is about the battles it played itself. The battle is read entirely out of the file (results, map, client version) through the same conversion and the same checks as the mod's live reports, so a battle uploaded here and the same battle reported by the mod are one row. The file itself is archived so the battle's 2D replay can be watched on its page. Answers 200 with the battle's id, whether this upload created it or it was already held. 401 when signed out, 413 when too large, 422 with a reason when the file cannot be taken, 429 past 30 uploads an hour.
         */
        post: operations["post-replays-upload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/activity": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player activity by band
         * @description Whether each band of the region's players is still playing, as a daily series. The histograms on `/players/distribution` count how many accounts reached a level; this counts how many of them turned up, which is the only way to tell a thriving band from a large dormant one. Rates should be read against `observed` (accounts actually read inside the window) rather than against `players`, since an account nobody read is not known to be idle. Recorded hourly and keyed by UTC day, so the newest day is still refining. The series cannot be backfilled: every counter is measured relative to the instant it was read. 404 until the first run. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-players-activity"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/battles/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Battle
         * @description One whole battle: every vehicle on both teams, each one named where this site holds the account and each one rated on this battle alone against its own vehicle's expected values, with what a recording of it said they had fitted, named in the requested language. Wargaming publishes nothing about a single battle, so a battle exists here only because somebody who was in it shared it through the unicum.gg mod. 404 when we hold no such battle.
         */
        get: operations["get-{region}-battles-{id}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/battles/{id}/comment": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Comment on a battle
         * @description Write a comment under a battle's replay. Requires a signed-in Wargaming account. The comment is queued for a moderator and shown to nobody but its author until it is published, so the answer is always `pending`. An account may comment as often as it likes on one battle, within ten comments an hour. 401 when signed out, 404 for an unknown battle or when this deployment takes no comments, 400 for an empty or overlong one, 429 past the hourly limit.
         */
        post: operations["post-{region}-battles-{id}-comment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/battles/{id}/comment/delete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Delete a battle comment
         * @description Take down one of the caller's own comments, whether it is still waiting on a moderator or already published. 401 when signed out, 404 when the comment is not the caller's or is already gone.
         */
        post: operations["post-{region}-battles-{id}-comment-delete"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/battles/{id}/comments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Battle comments
         * @description What players wrote under a battle's replay, oldest first. Every comment is read by a moderator before it is shown, so this answers the published ones; a signed-in reader is also given their own that are still waiting or were turned down, which nobody else sees. `inBattle` says whether the author fought in the battle.
         */
        get: operations["get-{region}-battles-{id}-comments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/battles/{id}/replay": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Battle replay
         * @description Where every vehicle was through a battle, for the 2D viewer, decoded from the replay file the players' own clients recorded. The decoded positions and nothing else: the file itself carries the whole packet stream the recording client received, the battle chat included, which is not published. 404 when no replay was kept for this battle, which is the ordinary case, since one exists only when a player who was there had recording on and shared it.
         */
        get: operations["get-{region}-battles-{id}-replay"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/battles/{id}/view": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Count a replay view
         * @description Record that a reader opened one recording of a battle, which the page shows beside its download count. Sent by the page itself once it is on screen, so a crawler or a link preview that never runs it is not counted, and counted once an hour per address. Always answers `ok`: a view that was not counted is not an error.
         */
        post: operations["post-{region}-battles-{id}-view"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player detail
         * @description Full player detail for a region: profile, random-battles totals with 24h/7d/30d period diffs, derived per-tank-breakdown stats (average tier, assistance damages, WN7/WN8/WNX), the tank-by-tank table with all three ratings, the tanks lifting or dragging the overall rating, rating history, clan history, and every non-random game mode's totals. Works for ANY player: cached data is served immediately; on a cold cache the account is resolved on Wargaming, fetched live and recorded (which also starts tracking it). 403 with error "account_locked" when the account exists but Wargaming has locked it (no stats available), 410 with error "profile_removed" when its owner removed their profile from unicum.gg, 404 only when Wargaming doesn't know the nickname either. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-players-{nickname}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/achievements": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player achievements
         * @description The full Wargaming medal catalogue with the number of times this player earned each one (0 when never), grouped into Wargaming's own sections and ordered the way the in-game cabinet is. Includes retired event medals, flagged as outdated, so the client can offer them as a filter rather than decide for the reader. 404 when the nickname is unknown in this region.
         */
        get: operations["get-{region}-players-{nickname}-achievements"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/battles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player battles
         * @description A player's most recent battles: the map, the mode, the vehicle they brought and what it did, newest first. Wargaming publishes an account's running totals and nothing about a single battle, so every battle here exists only because somebody who was in it runs the unicum.gg mod and shares them. A player's history therefore begins the day someone in their battles started sharing, and an empty list means nobody has, not that they have not played. A player may keep this list to themselves: it then answers `hidden: true` with no battles to anyone but them, signed in. 404 when the nickname is unknown in this region.
         */
        get: operations["get-{region}-players-{nickname}-battles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/battles/economy": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player profit by mode
         * @description What each battle mode paid this player at each tier over the last 90 days: credits earned per battle, the repair, ammunition and consumable bills, and what landed in the account, per battle and per minute of battle. Wargaming publishes no credits for anyone, so this is read from the battles the player uploaded themselves through the unicum.gg mod, the only results that carry their own wallet; battles somebody else uploaded are not counted. Empty rows when they have uploaded none. A player who keeps their battle list to themselves keeps this too: it then answers `hidden: true` with no rows to anyone but them, signed in. 404 when the nickname is unknown in this region.
         */
        get: operations["get-{region}-players-{nickname}-battles-economy"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/battles/players": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Players met in battle
         * @description Who this player keeps meeting in the battles we hold: the players most often on their team and the ones most often across from them, each with the battles shared, the wins and the last time. Counted over the battles shared through the unicum.gg mod, so it covers those and nothing else, and takes the battles list's own filters. Somebody met once is not listed. 404 when the nickname is unknown in this region.
         */
        get: operations["get-{region}-players-{nickname}-battles-players"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/boards": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player's place on the boards
         * @description Where the player stands on the region's tanks board (by tanks played, within its published top 1,000) and, if they stream, among its streamers (by followers). Null for a board they are not on. 404 when the player is unknown.
         */
        get: operations["get-{region}-players-{nickname}-boards"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/clan": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player current clan
         * @description The player's current clan (tag, name, color) from cached data only, with no live Wargaming call. Returns `{ clan: null }` when the player is not in a clan or is not yet tracked. A lightweight companion to the full player detail, meant for compact UI such as nav bars.
         */
        get: operations["get-{region}-players-{nickname}-clan"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/maneuvers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player Maneuvers record
         * @description This player's record in Maneuvers, the recurring Stronghold clan event: their place and Fame Points on the edition being played with the day's move, their climb through it, and every edition they held a place on. The game keeps no history of its boards, so all of it comes from our own captures. 404 when the nickname is unknown in this region.
         */
        get: operations["get-{region}-players-{nickname}-maneuvers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/onslaught": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player Onslaught record
         * @description This player's Onslaught (Competitive 7) record: every season they held a place on the leaderboard, and how they climbed through the most recent one. Only players who reach Champion enter the board, so an empty record means unranked rather than missing. The game keeps no history of its board, so the climb comes from our own samples. 404 when the nickname is unknown in this region.
         */
        get: operations["get-{region}-players-{nickname}-onslaught"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/period": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player stats over a custom window
         * @description The profile's period column for any window: the last N days (1 to 365) or the player's last N battles (1 to 10000). Same counters, average tier, assistance and WN7/WN8/WNX as the 24h/7d/30d columns of the player detail, each one the difference between the player's vehicles now and as they stood when the window began. A battle window can only start where we took a snapshot, so it holds the nearest count at or beyond the one asked for. When the window reaches past our history of the account it covers everything since we first tracked it, and says so in `truncated`. Give exactly one of `days` or `battles`, else 400. 404 when the player is unknown.
         */
        get: operations["get-{region}-players-{nickname}-period"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/period/mode": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player mode stats over a custom window
         * @description A mode tab's period column for any window: the last N days (1 to 365) or the player's last N battles in that mode (1 to 10000), for Skirmish, Advances, Grand Battles, Ranked, Rampage and the three Clan Wars tiers. Same counters as the 24h/7d/30d columns under `strongholds` in the player detail, each one the difference between the account now and as it stood when the window began. These modes are read off the account, which Wargaming refreshes at logout, so a battle window starts where a session did and holds the nearest count at or beyond the one asked for. When the window reaches past our history it covers everything since, and says so in `truncated`. Give exactly one of `days` or `battles`, else 400. 404 when the player is unknown.
         */
        get: operations["get-{region}-players-{nickname}-period-mode"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player sessions
         * @description What a player played, session by session: battles, average tier, the vehicles taken out, and the per-battle averages and ratings of that stretch alone. The game keeps no session log and Wargaming exposes none, so each bucket is the difference between two consecutive snapshots of the player's vehicles, attributed to when it was observed. Bucketed by day, week or month; newest first. 404 when the player is unknown.
         */
        get: operations["get-{region}-players-{nickname}-sessions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/skirmish": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player Skirmishes by tier
         * @description This player's Skirmishes split by tier (VI, VIII, X, XI), which Wargaming publishes for clans and not for players. Rebuilt from the player's per-vehicle Skirmish records, since a skirmish is fought with vehicles of its own tier; it adds up to the account's Skirmish total. Battles on vehicles of any other tier, from the years when a skirmish capped the tier instead of fixing it, land in one entry with a null tier. Each tier carries its lifetime totals and what it gained over the last 24 hours, 7 days and 30 days. 404 when the nickname is unknown in this region.
         */
        get: operations["get-{region}-players-{nickname}-skirmish"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/tanks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player tanks
         * @description Per-tank rows for a player: the tank-by-tank breakdown with per-battle averages and WN7/WN8/WNX ratings. This is the heavy list on the player page, so it lives on its own endpoint and is loaded on demand (a deep link to `?section=tanks` server-renders it; otherwise the client fetches it when the Tanks section is first opened). Pass `mode` to get the same rows for one battle mode instead of the vehicle's whole record, narrowed to the vehicles the player actually took into it. Pass `days` or `battles` to read every Random Battles row over that window instead of the career: only the vehicles played inside it are listed, each with its career figures beside it under `tanks.career`. A window cannot be combined with another mode (there is no per-mode history to diff) and is then ignored; giving both, or an out-of-range value, is a 400. 404 when the player is unknown.
         */
        get: operations["get-{region}-players-{nickname}-tanks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/tanks/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player vehicle record
         * @description One player's record on one vehicle, in the shape of the game's own Service Record: the general parameters (win rate, survival, hit rate, damage and destruction ratios, armour use) and the per-battle averages, plus the WN7/WN8/WNX the player earned on that tank and their marks. Reads the newest stored snapshot for the pair, so every number carries the same `updated_at`. 404 when we do not track the player, the slug is not a vehicle, or the player has never played it.
         */
        get: operations["get-{region}-players-{nickname}-tanks-{slug}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/tanks/{slug}/loadout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player vehicle loadout
         * @description How one player has set one vehicle up: its modules, its crew's skills, its field modifications, and what it carries into battle, ammunition counts and secondary setups included. Wargaming publishes none of this about anyone, so a loadout exists only because that player runs the unicum.gg mod, which reads it from their own client and sends it up. `loadout` is null when we hold nothing for the pair, which is also the answer for a player who asked for their loadouts not to be shown.
         */
        get: operations["get-{region}-players-{nickname}-tanks-{slug}-loadout"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/enqueue": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Enqueue player refresh
         * @description Signals that a real browser is viewing this player's page. Schedules a background refresh of the player's stats from the Wargaming API. Idempotent: calling it multiple times only raises the existing queue entry's priority, never duplicates work.
         */
        post: operations["post-{region}-players-{nickname}-enqueue"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/sse": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player live stream
         * @description Server-sent events (SSE) for live player profile updates.
         */
        get: operations["get-{region}-players-{nickname}-sse"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search clans
         * @description Search clans by name or tag prefix (minimum 3 characters). Returns the combined result set in a single JSON response: our database hits first, then Wargaming API hits (deduped). Waits for the (rate-limited) Wargaming call, so it can be slower than the streamed variant. For progressive results, use `/search/ndjson`.
         */
        get: operations["get-{region}-clans-search"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/search/ndjson": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search clans (streamed)
         * @description Search clans by name or tag prefix (minimum 3 characters). Streams NDJSON (one JSON object per line): a `local` chunk from our database first (instant), then a `remote` chunk from the Wargaming API (deduped against local) as it arrives. For a single combined JSON response, use `/search`.
         */
        get: operations["get-{region}-clans-search-ndjson"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/stronghold/top": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Stronghold clan leaderboard
         * @description The region's best stronghold clans for one mode/tier (Advances, tier XI/X/VIII/VI skirmishes), ranked by SR (skirmish rating), Elo, battles, or win rate, over the last 24 hours, 7 days, 30 days, or all-time. Top 100; cached ~10 min server-side.
         */
        get: operations["get-{region}-clans-stronghold-top"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/top": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Top clans
         * @description Clan leaderboard for a region.
         */
        get: operations["get-{region}-clans-top"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/compare": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Compare clans
         * @description Inputs for a side-by-side comparison of up to 4 clans (`?tags=a,b,c`): each clan's profile, rated members and per-tank aggregates, plus the vehicle catalogue and the WN8/WNX expected-value tables. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-clans-compare"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/finder": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan finder
         * @description Clans with room for one more, described by their active members and ranked by their median rating. The ranking by fit for one player is `/me`, for the signed-in account only.
         */
        get: operations["get-{region}-clans-finder"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/finder/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clans for me
         * @description The clans with room for one more, ranked by how well each fits the signed-in player (rating, rhythm and language), their own clan left out. Signed out, or signed in on another server, is not an error: it answers with no ranking and says which, so the page can offer the sign-in or the right server.
         */
        get: operations["get-{region}-clans-finder-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/languages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan languages
         * @description Languages the region's clans declare, with total and strict (single-language) counts, over the pool of the requested leaderboard period. Backs the by-language leaderboards.
         */
        get: operations["get-{region}-clans-languages"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/onslaught": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Onslaught clan leaderboard
         * @description The Onslaught (Competitive 7) board read by clan. Wargaming ranks players only, so this folds one season's standings by the clan each player wore on the board: how many of its players reached Champion or Legend, how many of those are Legends, their average rating points and battles, and its best placed player. Every clan with a ranked player, in the board's own order.
         */
        get: operations["get-{region}-clans-onslaught"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/onslaught/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My clan's place on the Onslaught clan board
         * @description The signed-in player's clan as a row of a season's Onslaught clan board (the current season unless `season` names another), at the board's own place. The subject is the session. Signed out, on another server or clanless answers with no position rather than an error.
         */
        get: operations["get-{region}-clans-onslaught-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/stronghold/top/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My clan's place on a Stronghold board
         * @description The signed-in player's clan as a row of a Stronghold board (one mode/tier, window and column, as the board takes them), with its rank however deep it is. The subject is the session. Signed out, on another server or clanless answers with no position rather than an error.
         */
        get: operations["get-{region}-clans-stronghold-top-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/top/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My clan's place on the clan leaderboard
         * @description The signed-in player's clan as a row of the region's clan leaderboard, with its rank under the same metric, window and language as the board, however deep it is. The subject is the session. Signed out, on another server or clanless answers with no position rather than an error.
         */
        get: operations["get-{region}-clans-top-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Competitive rating clan leaderboard
         * @description Clans ranked by the mean competitive rating of their seven best ranked players, each player counted for the clan they entered the most 7v7 Onslaught tournament matches under. Rebuilt nightly.
         */
        get: operations["get-{region}-clans-tournaments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maneuvers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Maneuvers event boards
         * @description A Maneuvers edition for the region (the current one unless `edition` names another), the recurring Stronghold clan event: its dates and reward cutoffs, the player and clan boards ranked by Fame Points (paged, searchable and sortable across the whole board), and what it currently costs to hold a rewarded place. Both boards describe the same instant. Cached ~1 min server-side.
         */
        get: operations["get-{region}-maneuvers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maneuvers/clans/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My clan's place on the Maneuvers clan board
         * @description The signed-in player's clan as a row of a Maneuvers clan board (the current edition unless `edition` names another), at the edition's own place. The subject is the session. Signed out, on another server or clanless answers with no position rather than an error.
         */
        get: operations["get-{region}-maneuvers-clans-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maneuvers/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Maneuvers edition history
         * @description How a Maneuvers edition's boards moved while it ran: what it cost to hold a vehicle place on the player board and a gold place on the clan board, and how many held a place, capture by capture. The game serves only the current instant and keeps no history, so this series exists because we recorded it.
         */
        get: operations["get-{region}-maneuvers-history"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maneuvers/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My place on the Maneuvers player board
         * @description The signed-in player's row and the edition's own place for it on a Maneuvers player board (the current edition unless `edition` names another). The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error.
         */
        get: operations["get-{region}-maneuvers-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan overview
         * @description The clan's profile and its battle-weighted aggregate ratings (lifetime and 30-day WN7/WN8/WNX plus the average win rate). The heavy per-category data lives on the dedicated sub-endpoints: `/members`, `/previous-clans`, `/activity`, `/stronghold`, `/clan-wars` and `/vehicles`. 404 if the region's clan with this tag doesn't exist.
         */
        get: operations["get-{region}-clans-{tag}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/maneuvers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan Maneuvers record
         * @description This clan's record in Maneuvers, the recurring Stronghold clan event: its place and Fame Points on the edition being played with the day's move, its climb through it, every edition it held a place on, and which of its players sit on the player board. The game keeps no history of its boards, so all of it comes from our own captures. 404 when the tag is unknown in this region.
         */
        get: operations["get-{region}-clans-{tag}-maneuvers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/onslaught": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan Onslaught record
         * @description This clan's record in Onslaught (Competitive 7): where it placed on each season's clan board (our own fold of the player board, by the clan each player wore on it), and which of its players held a place on the selected season, the newest unless `season` names another. 404 when the tag is unknown in this region.
         */
        get: operations["get-{region}-clans-{tag}-onslaught"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/period": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan stats over a custom window
         * @description The Stronghold and Clan Wars tables' period column for any number of days (1 to 365): the same figures as the 24h/7d/30d entries of `/stronghold` and `/clan-wars`, each one the difference between the clan's newest snapshot and the newest one at or before the window's start. A change that cannot honestly be attributed to the window (the snapshot before it is over twice as old) is null, while a figure that did not move reads 0. When we hold no snapshot that old the column covers everything since we started tracking the clan, and says so in `truncated`. Days only: a clan plays several tiers at once, so its last N battles name no single stretch of time. 400 on a missing or out-of-range `days`, 404 when the tag doesn't exist.
         */
        get: operations["get-{region}-clans-{tag}-period"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/supporters": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan supporters
         * @description How many of this clan's current members hold an active monthly pledge to unicum.gg and count it for the clan. A member only ever counts for the clan they are in, and stops counting the day they leave it. 404 when the tag is unknown in this region.
         */
        get: operations["get-{region}-clans-{tag}-supporters"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/videos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan videos
         * @description Every published battle this clan is credited on, newest approved first: the tactics it called and the maps it called them on. A submitter names the clan when suggesting a competitive battle, and it is stored as an id rather than a tag, so a rename never strands the credit. Empty for a clan nobody has credited yet.
         */
        get: operations["get-{region}-clans-{tag}-videos"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/members": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan members
         * @description The clan's members with cached WN7/WN8/WNX ratings (overall and 30-day) and per-period aggregate stats. 404 if the region's clan with this tag doesn't exist.
         */
        get: operations["get-{region}-clans-{tag}-members"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/previous-clans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan previous clans
         * @description The clans the current members previously belonged to, with how many came from each. 404 if the region's clan with this tag doesn't exist.
         */
        get: operations["get-{region}-clans-{tag}-previous-clans"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/activity": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan activity
         * @description Recent join / leave / role-change events for the clan. 404 if the region's clan with this tag doesn't exist.
         */
        get: operations["get-{region}-clans-{tag}-activity"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/stronghold": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan stronghold stats
         * @description The clan's Stronghold Elo and skirmish/advances stats per tier: `latest` is the current snapshot; each entry in `periods` is the change vs the snapshot 24h/7d/30d ago (null when there's no comparison point). 404 if the region's clan with this tag doesn't exist.
         */
        get: operations["get-{region}-clans-{tag}-stronghold"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/clan-wars": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan wars stats
         * @description The clan's Global Map (Clan Wars) Elo, battles, wins and provinces per tier: `latest` is the current snapshot; each entry in `periods` is the change vs the snapshot 24h/7d/30d ago (null when there's no comparison point). 404 if the region's clan with this tag doesn't exist.
         */
        get: operations["get-{region}-clans-{tag}-clan-wars"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/vehicles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan vehicles
         * @description Per-tank stats for a clan, aggregated across all members from their most recent tank snapshots: member count, total battles, battle-weighted average damage and XP, win rate, and WN7/WN8/WNX ratings. This is the heavy aggregation on the clan page, so it lives on its own endpoint and is loaded on demand.
         */
        get: operations["get-{region}-clans-{tag}-vehicles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/enqueue": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Enqueue clan refresh
         * @description Signals that a real browser is viewing this clan's page. Schedules a background refresh of the clan's data from the Wargaming API. Idempotent: calling it multiple times only raises the existing queue entry's priority, never duplicates work.
         */
        post: operations["post-{region}-clans-{tag}-enqueue"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/sse": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan live stream
         * @description Server-sent events (SSE) for live clan profile updates.
         */
        get: operations["get-{region}-clans-{tag}-sse"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search tanks
         * @description Search the vehicle catalogue by name, short name or tag (minimum 3 characters), served from our in-memory catalogue. Returns the results in a single JSON response. For the streamed variant (a single `local` chunk), use `/search/ndjson`.
         */
        get: operations["get-{region}-tanks-search"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/search/ndjson": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search tanks (streamed)
         * @description Search the vehicle catalogue by name, short name or tag (minimum 3 characters). Streams NDJSON with a single `local` chunk served from our in-memory catalogue. For a plain JSON response, use `/search`.
         */
        get: operations["get-{region}-tanks-search-ndjson"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/ratings/mine": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My ratings
         * @description Every vehicle the caller has rated, newest first. Its job is to let a page know what is already done: a signed-in player's own garage uses it to suggest the tanks they play most and have not judged yet, which is where most votes come from. Region-independent like the votes themselves, so the same list is served whichever region the page was opened on. The map twin is `GET /{region}/maps/ratings/mine`. Signed out answers an empty list rather than a 401: the caller is asking what they have rated, and "nothing" is the true answer.
         */
        get: operations["get-{region}-ratings-mine"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tanks performance
         * @description Server-wide performance for every tank on a region, averaged over tracked players: win rate, average damage, WN7/WN8/WNX, kills-per-death, assistance, spots, hit and penetration rate, blocked damage and survival, plus Marks of Excellence / Mastery holder counts. One row per vehicle in the region's catalogue; `stats` is null until the by-tank cron has coverage.
         */
        get: operations["get-{region}-tanks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/changes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank changes feed
         * @description The global tank-rebalance feed for a region: recent characteristic changes across every tank, grouped by game version (newest first) and then by tank (heaviest-hit first). Firepower, gun handling, mobility, survivability and concealment buffs and nerfs, as Wargaming ships them. Identity comes from the region's own catalogue, so a tank absent from a server is left out of that server's feed. Values are raw stored values; apply each field's scale to display.
         */
        get: operations["get-{region}-tanks-changes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/compare": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Compare tanks
         * @description Everything a side-by-side comparison of 2 to 4 columns renders (`?slugs=is-7,e-100`): each vehicle's specifications, module combinations, equipment slots, crew and progression, plus its server-average performance. The mountable catalogues (equipment, directives, consumables, crew skills) are hoisted out of the vehicles and described once under `catalog`, referenced by key, and `ranges` carries the catalogue-wide spread of every characteristic so a client can score a vehicle per category. A slug may suffix the game client to read the vehicle on (`?slugs=amx-13-90,amx-13-90@ct`), which is how a vehicle is compared against what the running Common Test makes of it, and every column carries back the `client` it was read on. It may also suffix a position (`?slugs=is-7,is-7~2`), which is how the same vehicle is compared under two setups: both columns carry the vehicle's data, told apart by `occurrence`. A repeat spelled the same way twice still collapses, and a slug the catalogue doesn't know is dropped rather than failing the request, as long as two columns remain.
         */
        get: operations["get-{region}-tanks-compare"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/ratings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Community ratings board
         * @description Every vehicle players have rated, with what they think of it and how far that is from what it actually does. `overallBayes` is the mean shrunk towards the site-wide average and is what the board sorts on, so a tank three people liked cannot sit above one four hundred have judged. `hype` is the community's rank inside the tier minus the tank's measured win-rate rank inside the same tier: sort it descending for the most overrated vehicles in the game, ascending for the most underrated. Vehicles nobody has rated are absent rather than returned with nulls, so an unrated tank is never read as a badly rated one. The votes are global, the identities are the region's catalogue.
         */
        get: operations["get-{region}-tanks-ratings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/spotlight": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * New and upcoming tanks
         * @description The eight newest vehicles: the ones only the Common Test client carries first, then the releases of each update, newest update first and best tier first within one, topped up from the previous update when the latest added fewer than eight. Event vehicles, event bots and mode reissues (the Onslaught 7x7 editions, Frontline and cybercafe copies) are left out, since they are another tank handed out again rather than a new one.
         */
        get: operations["get-{region}-tanks-spotlight"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/videos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Community videos
         * @description Every published battle the community has suggested, newest approved first, whatever the tank. Each entry is a battle rather than a whole video, carrying the second it starts at, so one recording appears once per battle marked in it. The per-tank endpoint returns the same rows filtered to one tank; this one is what shows a video whole, with every tank it covers. Region-independent, the same list is served on every region.
         */
        get: operations["get-{region}-videos"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/videos/edit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Correct a suggestion
         * @description Rewrite a battle that was already suggested. The author may correct their own whatever became of it, a turned-down one included: a rejection carries the moderator's reason, and the answer to it is usually a correction rather than a second submission. A moderator may correct anyone's while holding the signed link the moderation channel hands out. The body is the submission's, so the same checks apply: the map and mode are validated against the catalogue, a random battle names its vehicle, and the one-row-per-battle rule still holds. The vehicle is the field this exists for, since the form never asks for it on the way in. A correction always goes back to the queue, so a video that was live comes down until it is approved again. A correction always goes back to the queue, so a video that was live comes down until it is approved again. 401 when signed out and no token is given, 403 on someone else's, 404 when submissions are unconfigured or the row is unknown, 409 when the correction lands on a battle we already hold.
         */
        post: operations["post-{region}-videos-edit"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/videos/editable": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * A suggestion, as its form
         * @description One suggested battle in the shape the form that corrects it needs: the link rather than the video id, the team number rather than the direction derived from it, the tank and clan as the slug and tag the form searches by. Readable by its author, and by a moderator holding the signed link the moderation channel hands out. A row the caller may not edit is answered 403 rather than shown, since an unreviewed suggestion is visible to the person waiting on it and to nobody else. 401 when signed out and no token is given.
         */
        get: operations["get-{region}-videos-editable"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/videos/mine": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My queued videos
         * @description The signed-in user's own suggestions that are still waiting on a moderator, wherever they were filed. Their own only: an unreviewed row is shown to the person waiting on it and to nobody else, which is also why this answers with an empty list rather than an error when signed out. Uncached for the same reason, unlike the published lists beside it. Not scoped to one tank or map: the page that renders it keeps the rows it is about.
         */
        get: operations["get-{region}-videos-mine"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/videos/suggest": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Suggest a video
         * @description Queue a YouTube link for moderation. Requires a signed-in Wargaming account, so a suggestion always carries who made it. The link must be a YouTube video we can embed, and its timestamp is what marks the battle. A submission is filed under the map it was fought on, which is checked against the catalogue along with the mode, so a battle cannot be filed under a map that never runs it. A random battle also names the vehicle and the damage; a competitive battle names neither, since a tactic belongs to the ground and the side rather than to one player's game. Nothing is published here: a moderator approves it first. 401 when signed out, 404 when submissions are unconfigured, 409 when that exact battle was already submitted.
         */
        post: operations["post-{region}-videos-suggest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/specifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tanks specifications
         * @description Combat specifications for every tank on a region: firepower (damage, DPM, penetration, accuracy, aim time), gun handling and dispersion, mobility (speed, traverse, terrain resistance, power-to-weight), survivability (hit points, armor, module health) and concealment / view range. One row per vehicle in the region's catalogue. Values are region-agnostic (WG balances vehicles identically across servers); only the catalogue differs per region.
         */
        get: operations["get-{region}-tanks-specifications"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/economics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tanks economics
         * @description Economics for every tank on a region: purchase price in credits and gold, shell and ammunition cost, the research XP to unlock it from its direct parent, and the total free XP to reach it from a tier 1. One row per vehicle in the region's catalogue. Values are region-agnostic; only the catalogue differs per region.
         */
        get: operations["get-{region}-tanks-economics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/marks-of-excellence": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tanks Marks of Excellence
         * @description The combined-damage thresholds for the 1st, 2nd and 3rd Marks of Excellence on every tank of a region, mirrored per region (marks differ per server). One row per vehicle in the region's catalogue; `moe` is null until the MoE cron has data for the vehicle.
         */
        get: operations["get-{region}-tanks-marks-of-excellence"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/marks-of-mastery": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tanks Marks of Mastery
         * @description The XP thresholds for the 3rd Class, 2nd Class, 1st Class and Ace Tanker Mastery badges on every tank of a region, mirrored per region (thresholds differ per server). One row per vehicle in the region's catalogue; `mastery` is null until the mastery cron has data for the vehicle.
         */
        get: operations["get-{region}-tanks-marks-of-mastery"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank performance
         * @description Server-wide performance for one tank on a region, averaged over tracked players (win rate, average damage, WN7/WN8/WNX, and more), plus Marks of Excellence / Mastery holder counts. 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/detail": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank detail
         * @description Everything the tank page renders in one payload: identity, top players per rating metric (WN7/WN8/WNX), server-average performance, WN8/WNX expected values, combat specifications, current Marks of Excellence/Mastery with their daily history, and the cheapest research path. `slug` in the response is the canonical slug; callers that reached the tank through a legacy numeric id should redirect to it. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-tanks-{slug}-detail"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank changes history
         * @description The characteristic changes a tank has gone through across game versions (buffs and nerfs to firepower, gun handling, mobility, survivability and concealment), grouped by version, newest first. Built forward from the moment tracking started, since Wargaming publishes no archive of past client versions. Values are raw stored values; apply each field's scale to display. 404 when the slug maps to no tank on the region.
         */
        get: operations["get-{region}-tanks-{slug}-history"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/loadouts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank loadouts
         * @description What a vehicle's players actually fit to it in battle: equipment, consumables, directives, field modifications, crew skills, the complete setups players run, how much of the rack costs gold, and the best battles with exactly what was fitted for each. Counted from the battles recorded through the unicum.gg mod, one battle mode at a time (random by default, never pooled), over the last 90 days, never from what sits in a garage today: equipment changes with the game, and a setup belongs beside the battle it was fitted for. Wargaming publishes what a tank does and never what anyone put on it, so this is the only source for any of it. Every share is counted in players and comes with the sample it was counted over, and the performance beside a setup is the result of the battles it was fitted in, next to the same players' result in the vehicle over all their counted battles.
         */
        get: operations["get-{region}-tanks-{slug}-loadouts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/mark-holders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank mark holders
         * @description The players holding Marks of Excellence on one vehicle. The three-mark holders running the unicum.gg mod lead, by their exact mark percentage. Then up to 500 per vehicle, the three-mark holders who took the fewest battles to earn it first and the two-mark and one-mark holders only where there are not enough of them to fill the list, ties broken on combined damage per battle (damage plus spotting and tracking assistance, what the marks are measured on), with their record on the vehicle. The battles are an upper bound read from the first snapshot already carrying the mark, and say whether we saw the mark land or found it already there. Every holder counts whatever their number of battles, and a mark is listed as soon as it is read; marks are read from the Wargaming portal, so a player whose marks we have not read yet is absent rather than unmarked. 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}-mark-holders"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/mark-holders/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My place among a tank's mark holders
         * @description The signed-in player's row among the holders of Marks of Excellence on one vehicle, at their place however deep, ties sharing a place: inside the listed 500 it is the list's own place, past it the holders with more marks or the same marks in fewer battles, plus one. A player holding no mark we have read on it gets their battles on the vehicle instead. The subject is the session. Signed out, or signed in on another server, answers with no position rather than an error. 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}-mark-holders-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/rate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Rate a tank
         * @description Cast or revise this account's opinion of a vehicle. Requires a signed-in Wargaming account that has actually played the tank: the endpoint reads the caller's own record on it and refuses with 403 below the battle threshold, which is what makes this average worth more than a poll of whoever showed up. One opinion per account per tank, so sending again replaces the previous one rather than adding to it. The evidence the vote rests on (battles, win rate, damage, the account's rating) is copied onto it at the moment it is cast, and the client version is stamped, so an opinion stays attached to the tank it was formed on. A written opinion is queued for moderation and never published here; the stars count immediately. The vote is recorded under the caller's own region, whatever region the page was opened on. 401 when signed out, 403 when the record is too thin, 404 for an unknown tank.
         */
        post: operations["post-{region}-tanks-{slug}-rate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/rate/withdraw": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Withdraw my rating
         * @description Take back this account's opinion of a vehicle, stars and written text together: what is being withdrawn is the whole verdict, not the sentence explaining it. A POST rather than a DELETE so it is reachable from the generated client, which speaks the two verbs the public API documents. Answering `removed: false` means there was nothing to take back, which is the outcome the caller asked for either way. 401 when signed out, 404 for an unknown tank.
         */
        post: operations["post-{region}-tanks-{slug}-rate-withdraw"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/ratings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank community rating
         * @description What players think of one vehicle, and what that opinion is worth. Unlike every other community average, a vote here can only be cast by an account that has actually taken the tank into battle, and each vote carries the voter's own record on it, so the response splits the verdict by how well the voters play and by which server they play on, alongside the star histograms and the optional per-axis radar. `hype` is the gap between where the community ranks the tank in its tier and where its measured win rate ranks it: positive means overrated, negative underrated. Region-independent, the same verdict is served everywhere; the region in the path only resolves the slug.
         */
        get: operations["get-{region}-tanks-{slug}-ratings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/ratings/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My rating of this tank
         * @description Whether the caller may rate this vehicle, on what evidence, and what they already said about it. The gate is the point: an account has to have taken the tank into battle before its opinion counts, so this answers with their own record on it, how many battles are still missing when they are short, and their existing vote if there is one (including a written opinion still waiting on a moderator, which only its author is shown). Signed out is not an error: it answers `signedIn: false` so the page can offer the sign-in rather than break. The rating is made under the caller's own Wargaming region, whatever region the page was opened on.
         */
        get: operations["get-{region}-tanks-{slug}-ratings-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/similar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Similar tanks
         * @description The vehicles that play most like this one, best match first. Similarity is the distance between where each vehicle stands among the vehicles of its own tier, read on six aspects (firepower, gun handling, mobility, survivability, concealment, and how the server actually plays it), so a tier VIII and a tier X can be compared. Answers come from within one tier of this vehicle, and from the live game only. 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}-similar"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/top-players/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My record on a tank
         * @description The signed-in player's career on one vehicle, read live from their newest snapshot of it, and their place on its top players board under each rating when they are in it. The board keeps its top 30 per rating and is recomputed nightly, so a place further down is reported as null rather than estimated. The subject is the session. Signed out, or signed in on another server, answers with no record rather than an error. 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}-top-players-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/videos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank videos
         * @description Community-suggested gameplay videos for one tank, newest approved first. Each entry is a battle rather than a whole video: it carries the second it starts at, so a three-hour stream VOD can be linked at the minute this tank is played. The map, mode and result are declared by the submitter and checked in moderation; the spawn direction is derived from the map's own geometry. Region-independent, the same list is served on every region. Suggesting one is a write, and lives on `/videos/suggest`.
         */
        get: operations["get-{region}-tanks-{slug}-videos"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/specifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank specifications
         * @description Combat specifications for one tank on a region: firepower, gun handling, mobility, survivability, concealment and recon. 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}-specifications"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/economics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank economics
         * @description Economics for one tank on a region: purchase price (credits / gold), shell and ammo cost, research XP from its direct parent, and total free XP to reach it from a tier 1. 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}-economics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/marks-of-excellence": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank Marks of Excellence
         * @description The combined-damage thresholds for the 1st, 2nd and 3rd Marks of Excellence on one tank of a region (mirrored per region). 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}-marks-of-excellence"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tanks/{slug}/marks-of-mastery": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank Marks of Mastery
         * @description The XP thresholds for the 3rd/2nd/1st Class and Ace Tanker Mastery badges on one tank of a region (mirrored per region). 404 if the region's catalogue has no vehicle with this slug.
         */
        get: operations["get-{region}-tanks-{slug}-marks-of-mastery"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/streamers/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Live streamers
         * @description Tracked players currently live on Twitch, across all regions, with their WN7/WN8/WNX ratings. Snapshot form of the `/streamers/live/sse` stream; cached ~30s server-side.
         */
        get: operations["get-streamers-live"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/streamers/live/sse": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Live streamers stream
         * @description Server-sent events (SSE) of the tracked players currently live on Twitch in the World of Tanks category across all regions, ranked by WNX and pushed every few seconds. Each event's `data` is the same JSON array as `GET /api/streamers/live`.
         */
        get: operations["get-streamers-live-sse"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/twitch/{login}/badges": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Twitch chat badges
         * @description Every badge a chat message in this Twitch channel can carry, with its images: Twitch's global badges, with the channel's own subscriber and bits images in place of the global ones they replace. A chat client receives only `set/version` pairs with each message (the IRC `badges` tag), which this resolves. 404 when the login is not a Twitch channel. Cached one hour.
         */
        get: operations["get-twitch-{login}-badges"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/modes/economy": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Credits and experience by battle mode
         * @description What each battle mode pays at each tier over the last 90 days: credits and experience per battle and per minute of battle, battle length, and, for the mod's own players, what landed in the account once repairs, ammunition and consumables were paid. Wargaming publishes no credits per mode for anyone, so every figure is counted from the battles uploaded through the unicum.gg mod, each of which carries the battle's own credits for all thirty participants. Rebuilt hourly. 404 until the first run. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-modes-economy"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/server/stats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Server population
         * @description The region's recorded cluster population over the requested range, with each cluster's own peak and mean, the region's records, and the average population per weekday and hour (UTC) over the trailing four weeks. Wargaming publishes population as an instant and keeps no history, so this series only goes back to when the sampling started. Cached for 60s server-side. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-server-stats"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/servers/compare": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Compare regions
         * @description Every region's total population on one timeline, for the requested range. Region-less by nature: comparing EU, NA and Asia is the point, and asking one region for the other two would be a strange shape. Cached for 60s server-side. Dates are ISO 8601 strings.
         */
        get: operations["get-servers-compare"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/server/online/sse": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Players online stream
         * @description Server-sent events (SSE) of the region's live player count. Each event's data is a JSON object with the region total and the per-server breakdown, pushed whenever the count refreshes (about every 3 seconds).
         */
        get: operations["get-{region}-server-online-sse"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/coverage": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Coverage
         * @description How much of the region the tracker covers: player/clan/snapshot counts, refresh-policy health (per activity bucket), 30-day discovery and snapshot trends, and infrastructure size/cost. Cached for 60s server-side. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-coverage"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/resolve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Resolve a roster
         * @description Everything about a set of players and clans in one call: language flags, lifetime and 30-day ratings, win rates, and the clan a player wears. Addressed by the ids a game client hands over, plus clan tags and nicknames for the rosters that carry no id. Each list is optional, comma separated and capped at 100; a longer list is refused rather than truncated. An id we hold nothing for is absent from the response, while an entity we hold but have no language for is present with an empty `languages`. `vehicles` adds what each account has done on one vehicle, over the `mode` asked for: that is the question a battle asks, since a career rating says nothing about the vehicle a player just brought. Reads cached data only, with no live Wargaming call.
         */
        get: operations["get-{region}-resolve"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/search/resolve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Resolve saved search entries
         * @description Current rows for a set of entries the caller has saved by id (the search dialog's favorites and recents), in the same shapes the four search endpoints return. Each list is optional and comma separated. Entries that no longer resolve are absent from the response rather than reported, so a caller can keep its own copy for those. Reads cached data only, with no live Wargaming call.
         */
        get: operations["get-{region}-search-resolve"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/feedback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Send feedback
         * @description Forward a message to the team's private Discord channel. Open to everyone, no key and no account: the sender's Wargaming identity is attached from the session when signed in, otherwise the feedback is anonymous. Rate limited per client. 404 when the feature is unconfigured, 400 on a bad body, 429 when rate limited, 502 when it could not be delivered.
         */
        post: operations["post-feedback"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Health check
         * @description Liveness probe. Referenced as the `status` link relation in the
         */
        get: operations["get-health"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/mods": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Mods
         * @description The World of Tanks mods unicum.gg ships: what each one does, its screenshots, its archive in the newest release and what Wargaming's hub serves. Only the mods offered today are listed, the same ones the site's catalogue shows.
         */
        get: operations["get-mods"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/rates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Exchange rates
         * @description Live EUR-based exchange rates for the currencies the site displays. Our own money figures (funding progress, infrastructure cost) are held in euros and converted at read time, so this is what a client needs to render them in a regional currency. Refreshed once a day; `updatedAt` is null when no live rate is available, in which case amounts should be shown in euros.
         */
        get: operations["get-rates"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/ratings/scales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Rating colour scales
         * @description Every colour scale the site paints a number with: the three rating metrics, random and Rampage and Stronghold win rates, the mode rating (MR), the two Stronghold ratings and the community star rating. Each is a list of half-open bands with the colour's name and its hex. Region-less, because a threshold is the same on every server, and static, because it only moves when the site's own scale does. Fetch it once and paint from it rather than re-implementing the ladder, which is what makes a client drift the day a threshold changes.
         */
        get: operations["get-ratings-scales"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/sources": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Data sources
         * @description When each externally sourced table the site depends on was last read successfully. The WN8 and WNX expected values come from third parties we do not run and are read while rendering any player page, so a failed refresh serves the last table we hold instead of failing the page. This endpoint is what says how far behind that table is, and `fetchedAt` is null when one has never been read at all.
         */
        get: operations["get-sources"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/support/funding": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Funding progress
         * @description Compact cumulative funding progress: how much of the total spend since launch supporters have covered. Returns the percentage plus the raised and goal amounts in EUR (aggregate only). Powers the top-bar mini funding bar.
         */
        get: operations["get-support-funding"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/support/podium": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Supporters board
         * @description Everyone who has contributed, ranked by the net total they have given since launch, highest first, so a monthly pledge and a one-off donation are counted alike. Individual amounts are never exposed, only the ranking; anonymous supporters appear as "Anonymous". Beside it, the clans board ranks clans by what their current members have given and counted for them. The aggregate monthly pledge is returned beside it for the funding run-rate.
         */
        get: operations["get-support-podium"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/support/tiers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Supporter seniority
         * @description Every public supporter with the start of their current monthly pledge. The supporter crest turns bronze after 3 months, silver after 6 and gold after 12; this is what it is read from, along with the style each one draws their nickname in. Anonymous supporters are not listed.
         */
        get: operations["get-support-tiers"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/usage/bot": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Bot usage
         * @description How much the unicum.gg Discord bot is used: the servers it is in, sampled hourly since Discord keeps no history, and the slash commands it answered.
         */
        get: operations["get-usage-bot"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/usage/mod": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Mod usage
         * @description How many players run the unicum.gg mod and how many battles it has sent, in total, over the last 30 days and server by server.
         */
        get: operations["get-usage-mod"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/usage/site": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Site usage
         * @description How many people use unicum.gg, read from our own records rather than from an analytics tool: accounts created, signed-in readers seen today, this week and this month, linked services and active supporters. Only signed-in readers can be counted, so anonymous traffic is not in these figures.
         */
        get: operations["get-usage-site"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/mcp": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * MCP endpoint
         * @description Model Context Protocol (MCP) server over a stateless Streamable HTTP transport. Point an MCP client at this URL to use unicum.gg's read API as MCP tools (the same player, clan and tank data as the REST endpoints). The POST body is a JSON-RPC 2.0 message (`initialize`, `tools/list`, `tools/call`, ...); the server replies with a JSON-RPC response or, when streaming, an SSE stream. `GET` opens the SSE stream and `DELETE` ends a session (transport-level, not documented separately).
         */
        post: operations["post-mcp"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search maps
         * @description Search the battle-map catalogue by name (minimum 3 characters), served from our in-memory catalogue. Returns the results in a single JSON response. For the streamed variant (a single `local` chunk), use `/search/ndjson`.
         */
        get: operations["get-{region}-maps-search"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/glossary/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search the glossary
         * @description Search every term the site defines (minimum 3 characters), by name, by any other spelling it is known by, and failing both by its definition, so a reader who only remembers what a thing does still finds it. Ranks exact names first, then prefixes, then the rest. Region-less: a definition reads the same on every server.
         */
        get: operations["get-glossary-search"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/search/ndjson": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Search maps (streamed)
         * @description Search the battle-map catalogue by name (minimum 3 characters). Streams NDJSON with a single `local` chunk served from our in-memory catalogue. For a plain JSON response, use `/search`.
         */
        get: operations["get-{region}-maps-search-ndjson"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/calendar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Official calendar
         * @description Every entry of the region's official World of Tanks calendar, or of one month of it with `month`: events, tournaments, livestreams, Battle Pass seasons, updates and specials, from the portal home page's calendar (captured hourly, since Wargaming shows the current week only) and the monthly "WoT Monthly" articles (since March 2025). An entry both carry is returned once. Dates are ISO 8601 strings.
         */
        get: operations["get-{region}-calendar"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Maps
         * @description Every World of Tanks battle map on a region: display name, minimap image, camouflage kind (summer/winter/desert), square size in metres, the random-battle modes it supports (Standard/Encounter/Assault), and whether random events might fire on it mid-battle. Derived from the game client scripts, so removed or event-reskin maps are included. One entry per distinct map, name-sorted.
         */
        get: operations["get-{region}-maps"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/changes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map changes feed
         * @description The global map-change feed: what every game version changed about the game's maps, newest version first and most-changed map first, plus what the running Common Test build is about to change. Play areas resized, game modes and battle types gained or lost, random events added to or dropped from a map, bases, spawns, control points and Onslaught points of interest moved, and maps added to or pulled from the client. Reconstructed from the client's own arena definitions, which Wargaming publishes no archive of. Limited to the maps the region's catalogue currently lists.
         */
        get: operations["get-{region}-maps-changes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/ratings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map community ratings board
         * @description Every map players have rated, with what they think of it. `overallBayes` is the mean shrunk towards the average of every map vote and is what the board sorts on, so a map three people liked cannot sit above one four hundred have judged. The prior is taken over the map votes alone rather than over every community vote on the site, because the two populations sit at different heights: people are far harder on the ground they are sent to than on the vehicles they chose to buy. Maps nobody has rated are absent rather than returned with nulls, so an unrated map is never read as a badly rated one. There is no over/underrated column here, unlike the vehicle board: it compares a reputation to a measured win rate, and no per-arena win rate exists anywhere. The votes are global, the identities are the region's catalogue.
         */
        get: operations["get-{region}-maps-ratings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/ratings/mine": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My map ratings
         * @description Every map the caller has rated, newest first. Its job is to let a page know what is already done, so the gallery can point a signed-in player at the maps they have not judged yet, which is where most votes come from. The vehicle twin is `GET /{region}/ratings/mine`. Region-independent like the votes themselves, so the same list is served whichever region the page was opened on. Signed out answers an empty list rather than a 401: the caller is asking what they have rated, and "nothing" is the true answer.
         */
        get: operations["get-{region}-maps-ratings-mine"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tournaments
         * @description Wargaming's own tournaments on a region, newest first: the nightly gold ladders, the seasonal clan championships, and the whole settled archive back to 2018. Filter by slice, battle type, team size, tier, title or team count, sort by any column, and page through all of it. Mirrored from the tournament system, which publishes none of this through the public game API.
         */
        get: operations["get-{region}-tournaments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/glossary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Glossary
         * @description Every World of Tanks term the site defines: game mechanics, vehicle statistics, battle formats, rating systems and community slang. Each entry carries a one-sentence definition, the other spellings it is searched by, and the section it belongs to. Alphabetical by term. Pass `category` to read one section.
         */
        get: operations["get-glossary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/glossary/anchors": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Glossary anchors
         * @description Where each glossary term attaches to the interface: the tank specification columns and the on-screen labels it defines, with the one-sentence definition to show for them. Small by construction (only anchored terms, listed once each), so a client can hold the whole thing and explain a table without another request.
         */
        get: operations["get-glossary-anchors"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Generic OG card
         * @description A generic 1200×630 PNG social card with a customizable title and subtitle, used as the link-unfurl image for pages without a dedicated per-entity card.
         */
        get: operations["get-og"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/clans/compare": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clans comparison OG card
         * @description A side-by-side comparison card (up to 4 clans, WNX each) as a 1200×630 PNG.
         */
        get: operations["get-og-{region}-clans-compare"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/players/compare": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Players comparison OG card
         * @description A side-by-side comparison card (up to 4 players, WNX each) as a 1200×630 PNG.
         */
        get: operations["get-og-{region}-players-compare"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/tanks/compare": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tanks comparison OG card
         * @description A side-by-side comparison card (up to 4 vehicles) as a 1200×630 PNG: each vehicle's render over the hangar floor, its tier and class, and its overall catalogue score.
         */
        get: operations["get-og-{region}-tanks-compare"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/clans/{tag}/tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan tournaments
         * @description Every Wargaming tournament this clan has entered, newest first. The link does not exist upstream: the tournament system knows teams and account ids but never clans, so a team is tied to a clan by matching its roster against clan membership on the day it was played. 404 when the tag is unknown in this region; an empty list means the clan has simply never entered one.
         */
        get: operations["get-{region}-clans-{tag}-tournaments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map detail
         * @description A single battle map with its full geometry: display name, description, minimap image, camouflage kind, size in metres, battle timer, team size, and per-mode base flags, team spawns and control point projected onto the minimap as percentage coordinates. `randomEvents` carries the events that might fire on the map mid-battle, each with the minimap art of its danger area and of the ground it leaves behind. `rating` is the community verdict in three numbers, for a caller that needs a score and a count rather than the whole thing. `slug` in the response is the canonical slug.
         */
        get: operations["get-{region}-maps-{slug}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}/history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map changes history
         * @description Everything a map has been through across game versions, grouped by version, newest first: play area resized, game modes and battle types gained or lost, random events added or dropped, bases, spawns, control points and Onslaught points of interest moved, and the map entering or leaving the client. Reconstructed from the client's own arena definitions back to update 1.13.0, plus what the running Common Test is about to change. 404 when the slug maps to no map on the region.
         */
        get: operations["get-{region}-maps-{slug}-history"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}/positions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map positions
         * @description Where players set up on a map and where they deal their damage from, over the last 90 days, read out of the replays archived through the unicum.gg mod, in every counted battle mode and grouped by the layout each battle was played on (Standard, Encounter, Assault, Onslaught's reduced area). Spots: the first place each vehicle held for twenty seconds in the first four minutes, with how its battle went (damage, kills, survived, won). Damage: every shot that landed, summed where it was fired from. Kills: each killing shot, placed where it was fired from. Only the recording player's team is placed, since a replay knows an enemy's position only while it is spotted and an enemy firing unseen is exactly the position worth knowing. 404 when the slug maps to no map on the region.
         */
        get: operations["get-{region}-maps-{slug}-positions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}/rate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Rate a map
         * @description Cast or revise this account's opinion of a map. Requires a signed-in Wargaming account that has played enough of the game: unlike the vehicle ratings, the gate cannot read a record on the subject, because Wargaming publishes no per-arena record for anybody, so it reads the account's lifetime battle count instead and refuses with 403 below the threshold. The rotation is what makes that fair rather than arbitrary: nobody chooses where they are sent, so exposure follows from playing at all. One opinion per account per map, so sending again replaces the previous one rather than adding to it. The evidence the vote rests on (the account's battles, its trailing 30 days, its win rate and rating) is copied onto it at the moment it is cast, and the client version is stamped, so an opinion stays attached to the layout it was formed on. A written opinion is queued for moderation and never published here; the stars count immediately. The vote is recorded under the caller's own region, whatever region the page was opened on. 401 when signed out, 403 when the record is too thin, 404 for an unknown map, 409 for a map the game no longer ships.
         */
        post: operations["post-{region}-maps-{slug}-rate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}/rate/withdraw": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Withdraw my map rating
         * @description Take back this account's opinion of a map, stars and written text together: what is being withdrawn is the whole verdict, not the sentence explaining it. A POST rather than a DELETE so it is reachable from the generated client, which speaks the two verbs the public API documents. Answering `removed: false` means there was nothing to take back, which is the outcome the caller asked for either way. 401 when signed out, 404 for an unknown map.
         */
        post: operations["post-{region}-maps-{slug}-rate-withdraw"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}/ratings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map community rating
         * @description What players make of one map, and what that verdict is built on. The same machinery as the vehicle ratings, with one honest difference: Wargaming publishes no per-arena record, so a vote cannot be gated on having played this map and is gated on the account's own battle count instead, which the rotation makes a fair proxy since nobody chooses where they are sent. What the response does carry is who is saying it, split by how well the voters play and by which server they play on, alongside the star histograms and the optional per-axis radar. There is no `hype` here and there cannot be: that column compares a reputation to a measured win rate, and no per-arena win rate exists anywhere. Region-independent, the same verdict is served everywhere; the region in the path only resolves the slug.
         */
        get: operations["get-{region}-maps-{slug}-ratings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}/ratings/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * My rating of this map
         * @description Whether the caller may rate this map, on what evidence, and what they already said about it. The gate is the honest part: the vehicle ratings read the caller's record on that exact tank, and nothing can do the same for an arena, because Wargaming publishes no per-arena record for anybody. So this answers with the caller's own account record, how many battles are still missing when they are short, and their existing vote if there is one (including a written opinion still waiting on a moderator, which only its author is shown). Signed out is not an error: it answers `signedIn: false` so the page can offer the sign-in rather than break. The rating is made under the caller's own Wargaming region, whatever region the page was opened on.
         */
        get: operations["get-{region}-maps-{slug}-ratings-me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}/statistics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map statistics
         * @description What the battles recorded on a map say about it, one battle mode at a time (random by default, never pooled), over the last 90 days: how long a battle lasts, how it ends, which spawn wins, how each vehicle class, each tier and each vehicle does there against the same vehicles on every other map, and the best battles fought on it. Counted from the battles uploaded through the unicum.gg mod, each of which carries all thirty vehicles in it, bots excluded. Wargaming publishes no per-map record for anyone, so this is the only source for any of it. Battles and vehicle records are two different units and each block states its own sample: the spawn balance needs far more battles before it says anything than the class rows do. 404 when the slug maps to no map on the region.
         */
        get: operations["get-{region}-maps-{slug}-statistics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/maps/{slug}/videos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map videos
         * @description Every published battle the community has linked on this map, newest approved first, whatever format it was played in and whatever it was played in. This is the read behind a tactic library: a Clan Wars or Advances battle is filed under the ground it was fought on and the side it was fought from, not under a vehicle, so the map is the only page it can be looked up from. Random battles come back alongside them, carrying the tank they were played in, and the page filters by format.
         */
        get: operations["get-{region}-maps-{slug}-videos"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/players/{nickname}/tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player tournaments
         * @description Every Wargaming tournament this player has entered, newest first, with the team they played for and how far it got. Wargaming publishes tournaments from the tournament's side only, never the player's, so this record exists nowhere else. 404 when the nickname is unknown in this region; an empty list means the player has simply never entered one.
         */
        get: operations["get-{region}-players-{nickname}-tournaments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tournaments/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tournament
         * @description One tournament in full: its rules and prize breakdown, its map pool with each map's per-side spawns, every registered team with its roster of account ids, and the whole bracket with per-match scores, maps and placements. On a 7v7 Onslaught tournament still to be decided, also who the tournament rating favours: each team against its field and each tie still to be played. On every 7v7 Onslaught tournament, how often that forecast is right: this tournament's decided ties as it called them before play, and the trailing year's record with its calibration. 404 when the id is unknown on this region.
         */
        get: operations["get-{region}-tournaments-{id}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/{region}/tournaments/{id}/team/{teamId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tournament team
         * @description One team's roster, joined onto the accounts behind it: lifetime battles, win rate and ratings per player, plus the clan each one is in now. This is what turns a tournament roster from a list of names into something you can scout. 404 when the team is unknown on this tournament.
         */
        get: operations["get-{region}-tournaments-{id}-team-{teamId}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/glossary/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Glossary term
         * @description One glossary term in full: its definition, the body of the entry with every mention of another term already resolved to that term's slug, the terms it relates to, and the pages of the site it points at.
         */
        get: operations["get-glossary-{slug}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/battles/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Battle OG card
         * @description A battle's card as a stable, hash-free 1200×630 PNG: its map, mode and minimap, and either one player's side of it (result, vehicle, damage, assistance, kills, experience and WNX) or, without `player`, the battle as a whole (score, length, who recorded it, the top damage). Mirrors the battle pages' link-unfurl image for embedding directly (Discord, social share).
         */
        get: operations["get-og-{region}-battles-{id}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/clans/{tag}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Clan OG card
         * @description The clan's stats card as a stable, hash-free 1200×630 PNG (members, average WNX, 30-day WNX, win rate). Mirrors the page's link-unfurl image for embedding directly (Discord bot, social share), without the route-group hash Next appends to the file convention's URL.
         */
        get: operations["get-og-{region}-clans-{tag}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/maps/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Map OG card
         * @description The battle map's card as a stable, hash-free 1200×630 PNG (minimap, size, battle time, team size, modes). Mirrors the page's link-unfurl image for embedding directly (Discord, social share), without the route-group hash Next appends to the file convention's URL.
         */
        get: operations["get-og-{region}-maps-{slug}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/players/{nickname}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Player OG card
         * @description The player's stats card as a stable, hash-free 1200×630 PNG (battles, WNX, 30-day WNX, win rate). Mirrors the page's link-unfurl image for embedding directly (Discord bot, social share), without the route-group hash Next appends to the file convention's URL.
         */
        get: operations["get-og-{region}-players-{nickname}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/tanks/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tank OG card
         * @description The tank's stats card as a stable, hash-free 1200×630 PNG (tier, class, best player, top WNX, with the vehicle render). Mirrors the page's link-unfurl image for embedding directly (Discord bot, social share), without the route-group hash Next appends to the file convention's URL.
         */
        get: operations["get-og-{region}-tanks-{slug}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/tournaments/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tournament OG card
         * @description The tournament's card as a stable, hash-free 1200×630 PNG (organiser logo, title, status, field size, format, tier and prize). Mirrors the page's link-unfurl image for embedding directly (Discord, social share), without the route-group hash Next appends to the file convention's URL.
         */
        get: operations["get-og-{region}-tournaments-{id}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/og/{region}/tournaments/{id}/team/{teamId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Tournament team OG card
         * @description One team's card as a stable, hash-free 1200×630 PNG (team name, the clan it fielded, where it finished, roster size and average rating). Mirrors the page's link-unfurl image for embedding directly (Discord, social share), without the route-group hash Next appends to the file convention's URL.
         */
        get: operations["get-og-{region}-tournaments-{id}-team-{teamId}"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        achievement: {
            id: string;
            name: string;
            description: string;
            condition: string;
            image: string;
            section: string;
            sectionName: string;
            sectionOrder: number;
            order: number;
            type: string;
            outdated: boolean;
            tiers: components["schemas"]["tier"][];
            count: number;
        };
        /** @description One band, its latest reading and its history. */
        ActivityBand: {
            /**
             * @description The rating band, as the site colours it.
             * @enum {string}
             */
            band: "veryBad" | "bad" | "belowAvg" | "average" | "good" | "veryGood" | "super" | "excellent" | "top";
            /** @description The band's lower edge as it stood when the rows were written, null at the scale's open end. Carried rather than recomputed, so a threshold that moves later cannot relabel rows it never measured. */
            from: number | null;
            /** @description The band's upper edge, excluded. Null at the open end. */
            to: number | null;
            /** @description The most recent day held, which is the day in progress and still refining until midnight UTC. */
            latest: components["schemas"]["ActivityPoint"] | null;
            /** @description Ascending by day, oldest first, at most one year. The series starts when recording started and cannot be backfilled: both counters are measured relative to the instant they were read, so a day nobody recorded is a day no later run can fill. */
            series: components["schemas"]["ActivityPoint"][];
        };
        /** @description One day of one band's series. */
        ActivityPoint: {
            /** @description The UTC day the counters were read on, `YYYY-MM-DD`. Not a day the battles fell in: every window looks backwards from the read. */
            day: string;
            /** @description Accounts in the band, whatever is known about them. */
            players: number;
            /** @description Accounts read inside the window, and the denominator any activity rate should use. An account nobody read inside the window is not known to be idle, so scoring against every account in the band would measure our refresh cadence rather than the players. */
            observed: number;
            /** @description Observed accounts whose last battle falls inside the window. */
            active: number;
            /** @description Active accounts whose battle count for the window is known, which is 96 to 99 of every hundred. The window's battles are a diff between two stored snapshots, so an account can be known to have played while no pair exists to measure it with. */
            measured: number;
            /** @description Battles the measured accounts played inside the window. */
            battles: number;
        };
        /**
         * @description Language to write the answer in (an interface locale, e.g. `fr`). Falls back to English for a language this catalogue has not been translated into; the response's `Content-Language` names the one actually served.
         * @example fr
         */
        answerLanguageField: string;
        axisAnswer: {
            axis: components["schemas"]["tankRatingAxisField"];
            value: number;
        };
        axisVerdict: {
            axis: components["schemas"]["tankRatingAxisField"];
            value: number | null;
            votes: number;
        };
        BattleComment: {
            id: number;
            /** @description The author's name when they wrote it. */
            nickname: string;
            accountId: number;
            authorRegion: string;
            body: string;
            /** Format: date-time */
            createdAt: Date;
            /**
             * @description `approved` for every comment shown to everybody. A signed-in reader is also shown their own `pending` and `rejected` ones, which nobody else sees.
             * @enum {string}
             */
            status: "pending" | "approved" | "rejected" | "removed";
            /** @description Whether the author fought in this battle. */
            inBattle: boolean;
        };
        BattleCommentBody: {
            /** @description What to say, plain text. */
            body: string;
        };
        BattleCommentDeleteBody: {
            /** @description The comment, which must be the caller's own. */
            id: number;
        };
        BattleCommentDeleteResponse: {
            ok: boolean;
        };
        BattleCommentResponse: {
            id: number;
            /**
             * @description Always `pending`: a comment is shown once a moderator has read it.
             * @enum {string}
             */
            status: "pending" | "approved" | "rejected" | "removed";
        };
        BattleCommentsResponse: {
            /** @description Oldest first, like a conversation. */
            comments: components["schemas"]["BattleComment"][];
            /** @description Whether comments can be written at all: they wait on a moderator, and a deployment without a moderation channel takes none. */
            open: boolean;
        };
        /** @description A whole battle, as the clients that played it reported it. */
        BattleDetailResponse: {
            /** @description The minimap this battle was played on, resolved for its own mode: a mode that redraws the map into a smaller play area ships its own picture, and this is that one. */
            mapImage: string | null;
            /** @description The arena's extent in metres, which places a replay's coordinates on that image. */
            mapBounds: {
                bottomLeft: {
                    x: number;
                    z: number;
                };
                upperRight: {
                    x: number;
                    z: number;
                };
            } | null;
            /** @description What this battle's mode puts on the minimap, already projected into `mapBounds`. Null when the arena declares nothing for it. */
            mapOverlay: components["schemas"]["mapOverlay"] | null;
            id: string;
            /** Format: date-time */
            startedAt: Date;
            map: string;
            gameplay: string | null;
            battleType: number;
            duration: number | null;
            winnerTeam: number | null;
            finishReason: number | null;
            clientVersion: string | null;
            /** @description The cluster it ran on, when the results carried one. */
            server: string | null;
            /** @description How many clients reported this battle. */
            reporters: number;
            /** @description Whether the archive holds this battle's replay file, and so whether the 2D viewer has anything to draw. False for most battles: a replay only exists when a player who was there had recording on. */
            hasReplay: boolean;
            /** @description Where one player's mark of excellence stood when this battle ended, and where it stood at the end of their previous battle in the same tank, with `account` naming whose gun it is. The figure comes from that client's own results and belongs to them alone, so a reader showing another participant must not show it. The game gives no 'before' of its own, so the movement is only knowable by looking at the battle before. Null when the reporting client is too old to send it, when the mode does not count towards marks, or when no earlier battle in that tank is held. */
            mark: {
                percent: number;
                previous: number | null;
                account: number;
            } | null;
            /** @description Every archived recording of the battle, one per recorder: each is that player's own point of view, with what their own results say. Players who keep their battle list private and accounts we do not track are left out. */
            recorders: {
                accountId: number;
                nickname: string;
                clanTag: string | null;
                /** @description Their economy, from their own results in the file. */
                personal: components["schemas"]["BattleEconomy"] | null;
                /** @description What they did to each vehicle they interacted with: the game's own 'battle performance', from their results. */
                details: {
                    /** @description The enemy's battle-scoped vehicle id. */
                    vehicle: number;
                    spotted: boolean;
                    /** @description Assisted damage on it: spotting, tracking and stunning. */
                    assisted: number;
                    /** @description Whether they damaged a module or crew member of it. */
                    crits: boolean;
                    damageDealt: number;
                    directHits: number;
                    piercings: number;
                    killed: boolean;
                }[];
                /** @description The mastery badge the battle earned them: 0 none, 1 to 3 third to first class, 4 Ace Tanker. */
                markOfMastery: number;
                views: number;
                downloads: number;
            }[];
            /** @description Every client that reported the battle and may be named, in the order they reported it. Players who keep their battle list private and accounts we do not track are left out, so this can be shorter than `reporters`. */
            reportedBy: {
                accountId: number;
                nickname: string;
            }[];
            /** @description The economy of the first reporter, whose results are the ones kept, with `accountId` naming whose it is. Null when they keep their battle list private. */
            personal: {
                accountId: number;
                economy: components["schemas"]["BattleEconomy"];
            } | null;
            /** @description The medals awarded in this battle, keyed by the record id a participant's `medals` lists, named in the requested language and pictured. An id that is no medal is absent. */
            medals: {
                [key: string]: {
                    /** @description The game's own name for the medal. */
                    key: string;
                    /** @description Its title in the requested language. */
                    name: string;
                    image: string;
                };
            };
            /** @description Every vehicle, both teams, by team then by damage. */
            participants: components["schemas"]["BattleParticipant"][];
        };
        /** @description Credits, experience and bonds as the game's own Detailed Report breaks them down. Every field is absent when it is zero. */
        BattleEconomy: {
            creditsBase?: number;
            creditsBooster?: number;
            creditsEvent?: number;
            creditsOrder?: number;
            creditsPenalty?: number;
            creditsCompensation?: number;
            creditsSubtotal?: number;
            repairCost?: number;
            ammoCost?: number;
            suppliesCost?: number;
            credits?: number;
            xpBase?: number;
            xpBooster?: number;
            xpEvent?: number;
            xpPremiumVehicle?: number;
            xpPenalty?: number;
            xp?: number;
            freeXp?: number;
            freeXpBase?: number;
            freeXpBooster?: number;
            freeXpEvent?: number;
            freeXpOrder?: number;
            freeXpWotPlus?: number;
            freeXpSubtotal?: number;
            creditsWotPlus?: number;
            xpWotPlus?: number;
            piggyBank?: number;
            /** @description The daily first-victory multiplier, times ten: 20 is the x2. */
            xpDailyFactor?: number;
            crewXp?: number;
            bonds?: number;
            bondsBase?: number;
            premium?: boolean;
        };
        /**
         * @description Format the battle was played in.
         * @enum {string}
         */
        battleFormatField: "random" | "clan_wars" | "advances" | "skirmish" | "maneuvers" | "onslaught" | "tournament";
        /** @description One tank of a vehicle that fought in several. Frontline lets a player respawn in another tank, and the results carry one record per tank. */
        BattleLineupTank: {
            /** @description The tank, named. Null for one the catalogue does not carry, or one the client did not report. */
            tank: components["schemas"]["BattleTank"] | null;
            /** @description `typeCompDescr`, kept when the catalogue cannot name it. */
            tankId: number | null;
            damage: number;
            radio: number;
            track: number;
            stun: number;
            blocked: number;
            spotted: number;
            kills: number;
            xp: number;
            /** @description Seconds this tank was on the field. */
            lifeTime: number;
            /** @description `-1` when it survived, otherwise the game's own reason code. */
            deathReason: number;
        };
        BattleLoadoutAmmoSetups: {
            /** @description Index into `layouts` of the setup the battle was played with. */
            active: number;
            layouts: {
                consumables: components["schemas"]["BattleLoadoutSlot"][];
                shells: components["schemas"]["BattleLoadoutShell"][];
            }[];
        };
        BattleLoadoutCrew: {
            /** @description The seat, in the reader's language: commander, gunner, driver… */
            role: string;
            /** @description The seat's badge. */
            roleImage: string | null;
            /** @description The skills this seat carries, taught or granted by its role, in the order they were learned. */
            skills: {
                name: string;
                image: string;
            }[];
        };
        BattleLoadoutDeviceSetups: {
            /** @description Index into `layouts` of the setup the battle was played with. */
            active: number;
            layouts: {
                optDevices: components["schemas"]["BattleLoadoutSlot"][];
                boosters: components["schemas"]["BattleLoadoutSlot"][];
            }[];
        };
        BattleLoadoutShell: {
            /** @description AP, APCR, HEAT or HE, in the reader's language. */
            kind: string;
            /** @description How many were loaded. */
            count: number;
            /** @description Whether the round costs gold. */
            premium: boolean;
            /** @description The round's icon, or null for a round no catalogue holds. */
            image: string | null;
        };
        BattleLoadoutSlot: {
            /** @description The item's name in the reader's language, or null for a free slot. Position is kept, so a free slot is an entry rather than a gap: a device's grade and category depend on the slot it sits in. */
            name: string | null;
            /** @description The item's picture, or null where Wargaming publishes none. A named slot with no picture is drawn as its name, not as a hole. */
            image: string | null;
            /** @description The grade mark drawn in the corner, for a device that has one, or null. */
            overlay: string | null;
        };
        /**
         * @description Wargaming's own key for the battle mode. `random` is derived from the overall figures and the two other parts of them (`all` is `random` + `clan` + `company`, exactly); the rest are stored as reported.
         * @enum {string}
         */
        battleMode: "random" | "clan" | "company" | "globalmap" | "stronghold_skirmish" | "stronghold_defense" | "epic" | "ranked_10x10" | "team" | "regular_team" | "fallout";
        /** @description One vehicle in a battle, named and rated. */
        BattleParticipant: {
            /** @description Battle-scoped vehicle id, unique within the battle. */
            id: number;
            /** @description Wargaming account id, absent for a bot. */
            account?: number;
            /** @description How the site names this player: the nickname, the clan they wear and the crests they have earned. Null for a bot, or for an account nobody has ever looked up here. */
            player: components["schemas"]["BattlePlayer"] | null;
            team: number;
            /** @description Their platoon's number within their team, from 1, as the game's own results screen numbers it. Absent when they went in alone, in a mode with no platoons (a training room among them), and on battles recorded before platoons were reported. */
            squad?: number;
            tank: {
                id: number;
                name: string;
                shortName: string;
                tier: number;
                type: string;
                nation: string;
                tag: string;
                slug: string | null;
                /** @description Exists only inside an event mode, so no player has a published record on it. */
                isEvent: boolean;
                /** @description The vehicle's view range in metres, in its top configuration and before crew, equipment or directives. Null when the catalogue holds no specs for it. */
                viewRange?: number | null;
            } | null;
            /** @description The view range this vehicle had in the battle, in metres, with its crew, devices, directives, consumables and field modifications, moving and stationary (the binoculars only work once it stands still). Uncapped: the game spots no farther than 445 m whatever this says. Only for a vehicle whose whole loadout the recording holds, which is its recorder's; null for everybody else. */
            vision?: {
                moving: number;
                still: number;
            } | null;
            /** @description Every tank this vehicle fought in, when it was more than one (Frontline respawns). `tank` is then only the first, and `own` and `rating` cover all of them. */
            lineup?: components["schemas"]["BattleLineupTank"][];
            /** @description Their whole line, exactly as the client's results reported it: damage, radio, track, stun, blocked, received, shots, hits, piercings, spotted, kills, lifeTime, deathReason, capturePoints, xp, credits, health, maxHealth. */
            own: {
                [key: string]: number;
            };
            /** @description The medals this battle awarded them, by the game's own ids. Absent when there are none, which is the usual case. */
            medals?: number[];
            /** @description What this battle scored them, keyed by metric (`wn7`, `wn8`, `wnx`), against their own vehicle's expected values. */
            rating: {
                [key: string]: number | null;
            };
            /** @description What this vehicle had fitted, one entry per life, named in the requested language and pictured. Absent for almost every participant, and that is the designed state: a loadout exists only where a recording of the battle carried it, which means the player who recorded it and any team mate they followed after dying. Nothing is ever known this way about the other team, because the server strips the devices out of every other vehicle's public information before it is broadcast. */
            loadouts?: components["schemas"]["BattleParticipantLoadout"][];
        };
        /** @description One vehicle's loadout for one life, named and pictured. */
        BattleParticipantLoadout: {
            /** @description Counted from zero, in the order the lives were played. Always zero outside a mode with respawns. */
            life: number;
            optDevices: components["schemas"]["BattleLoadoutSlot"][];
            boosters: components["schemas"]["BattleLoadoutSlot"][];
            consumables: components["schemas"]["BattleLoadoutSlot"][];
            shells: components["schemas"]["BattleLoadoutShell"][];
            /** @description The field modifications this vehicle carried, in the tree's own order. Present far more often than the rest: a recording carries these for everyone who has any. */
            fieldMods: components["schemas"]["BattleLoadoutSlot"][];
            /** @description Both equipment-and-directives setups, in the client's order, and which one was played. Present only when the player had a second one; `optDevices` and `boosters` are always the one played. */
            deviceSetups?: components["schemas"]["BattleLoadoutDeviceSetups"];
            /** @description Both rounds-and-consumables setups, in the client's order, and which one was played. Independent of the equipment group, as in the game. Present only when the player had a second one. */
            ammoSetups?: components["schemas"]["BattleLoadoutAmmoSetups"];
            crew: components["schemas"]["BattleLoadoutCrew"][];
        };
        /** @description A participant's public identity. */
        BattlePlayer: {
            accountId: number;
            nickname: string;
            clanTag: string | null;
            clanColor: string | null;
            /** @description The owner signed in here with this Wargaming account. */
            isVerified: boolean;
            /** @description An active, non-anonymous support subscription. */
            isSupporter: boolean;
            /** @description Their Twitch channel, when the account has linked one. */
            twitchLogin: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            onslaughtBestTier: string | null;
            onslaughtBestRank: number | null;
            onslaughtSeasons: number;
        };
        BattleReplayCapture: {
            /** @description `[tick, team, base, points, invaders, stopped]`, one entry per update the server sent (about two a second while a base is contested). `team` OWNS the base being taken, `points` runs 0 to 100, `stopped` is 1 while the capture is held by a defender or reset by damage. */
            updates: number[][];
            /** @description `[tick, team, base]` for each base that fell, `team` being its owner. */
            captured: number[][];
        };
        BattleReplayChatLine: {
            /** @description The clock tick the line was sent, in the same clock the tracks use. */
            at: number;
            /** @description Who typed it, with their clan tag when they had one, exactly as the game wrote it into the recording. */
            from: string;
            /** @description The vehicle they were in, or null when the line carries none. */
            vehicle: string | null;
            /** @description What they typed, as plain text. The game stores the line as markup; it is taken apart on the way out, so this is never HTML and must never be rendered as any. */
            text: string;
            /** @description Whether the sender was on the recording client's own side, read off the colour the game painted the line, which is the only side information the line carries. Always false for a quick command, which carries no colour. */
            ally: boolean;
            /** @description The quick command this line is, as the game names it internally (`RELOADINGGUN`, `SOS`, `ATTACK_BASE`), or null for a line somebody typed. The reload callouts, the map pings and the radial menu all travel as an action id on a different packet from the chat, and arrive resolved into the client's own words; repeats inside the game's own five-second cooldown are folded, since a held marker re-sends itself twice a second. */
            command: string | null;
            /** @description Where on the map the command pinged, in the arena's own metres, the same frame the tracks use. Null for a command that pings nothing, which is most of them. */
            where: {
                x: number;
                z: number;
            } | null;
            /** @description The vehicle a command is about, to match against this battle's own vehicle ids, and null when it is about nobody. The game's messages name it: `Requesting fire at %(target)s!`. */
            target: number | null;
            /** @description Seconds left on a reload, for the callouts whose text says so, rounded. */
            reloadTime: number | null;
            /** @description A base or objective label the message names, when it names one. */
            label: string | null;
            /** @description Who sent a quick command, as an id to match against this battle's own vehicle ids, and null for a typed line. On a real recording it is the sender's vehicle id, the same one the tracks are keyed by; it is not that for every command, a waypoint's being plainly something else, so it is worth showing only where it names a vehicle that was in this battle. */
            sender: number | null;
        };
        BattleReplayDeath: {
            /** @description The clock tick the vehicle was destroyed, in the recording's clock. */
            at: number;
            /** @description The vehicle that died. */
            victim: number;
            /** @description The vehicle that finished it, or null: either nobody did (fire, drowning, a fall) or the recording client never saw the shot, since damage only reaches a client for a vehicle it can see. */
            by: number | null;
            /** @description What the killing blow took, in hit points, when the recording heard it. */
            damage: number | null;
            /** @description How it died, as the game's own `deathReason`: 0 and 30 a shot, 1 fire, 2 ramming, 3 a crash, 5 drowning, 7 overturning, 12 self-destruction, and so on. The game names each one under `common/vehicleState/dead<reason>`, which is what turns a row of this timeline into the sentence the battle results would print. */
            reason: number | null;
        };
        BattleReplayLoadout: {
            /** @description The vehicle entity this life belongs to. Lives in a respawn mode share a battle but not a tank, so this is what tells them apart. */
            vehicle: number;
            /** @description The clock tick the loadout was sent, in the same clock the tracks use, which places the life within the battle. */
            at: number;
            /** @description The optional devices fitted, by slot. A free slot is a null in place, because a device's category and grade depend on which slot it sits in. A name this site does not know is also null. */
            optDevices: (string | null)[];
            /** @description Directives fitted, by slot, a free one being null. */
            boosters: (string | null)[];
            /** @description Consumables carried, by slot, a free one being null. */
            consumables: (string | null)[];
            /** @description The rounds loaded, in the client's own order. */
            shells: components["schemas"]["BattleReplayLoadoutShell"][];
            /** @description The crew, one entry per seat, each with its own skills. Kept per seat rather than flattened: for the five skills every seat can learn, how many of the crew trained it is the whole effect, and a deduplicated list cannot say. */
            crew: components["schemas"]["BattleReplayLoadoutCrew"][];
        };
        BattleReplayLoadoutCrew: {
            /** @description commander, gunner, driver, radioman or loader. */
            role: string;
            /** @description Skills trained, in the order they were learned. */
            skills: string[];
        };
        BattleReplayLoadoutShell: {
            /** @description The client's own name for the round, scoped to its nation, the same name the garage loadouts are stored under. */
            name: string;
            /** @description ARMOR_PIERCING, ARMOR_PIERCING_CR, HOLLOW_CHARGE or HIGH_EXPLOSIVE, which is what picks the round's icon. */
            type: string;
            /** @description Whether the round costs gold. */
            premium: boolean;
            /** @description How many of them were loaded. */
            count: number;
        };
        BattleReplayResponse: {
            /** @description How long the recording runs, in seconds. */
            duration: number;
            /** @description Clock ticks a second in each point's first value. Hundredths, so a point's instant in seconds is its tick divided by this. */
            ticksPerSecond: number;
            /** @description The clock tick the countdown ends and the battle begins. Zero when it cannot be worked out. Before it every vehicle sits on its spawn without moving, and since positions are only recorded when they change, a reader must treat that stretch as everybody being visible rather than nobody. */
            startsAt: number;
            /** @description Every line typed in the battle, in order. Empty for a battle nobody spoke in, which is the commoner case: two of four real recordings carried none at all. */
            chat: components["schemas"]["BattleReplayChatLine"][];
            /** @description Base captures as the recording client was told about them, which is what explains a battle won or lost on the base rather than on the last tank. Absent on an answer decoded before it was read. */
            capture?: components["schemas"]["BattleReplayCapture"];
            /** @description Every vehicle destroyed, in order. The timing is the battle's own, so a tank nobody watched die is still here; the killer is the recording's, so it is null wherever the client could not see the shot. */
            deaths: components["schemas"]["BattleReplayDeath"][];
            /** @description The minimap this battle was played on, resolved for its own mode. Here as well as on the battle itself so a caller holding only this answer can draw the positions on something. */
            mapImage: string | null;
            /** @description The arena's extent in metres, which is what turns a position in these tracks into a place on `mapImage`. Same shape as on the battle itself. */
            mapBounds: {
                bottomLeft: {
                    x: number;
                    z: number;
                };
                upperRight: {
                    x: number;
                    z: number;
                };
            } | null;
            mapOverlay: unknown | null;
            /** @description Every shell the recording client saw fired: the muzzle, and where it burst or the vehicle it struck. From the game's own tracer and explosion events, matched by shot. A shell fired out of the client's sight is not here at all; one whose end it never saw keeps only its heading. */
            shots: components["schemas"]["BattleReplayShot"][];
            /** @description The recording player's own view range over time, `[clock ticks, metres]`, exactly as the server sent it to their client: crew, equipment, directives and binoculars included, one entry per change. Uncapped: nothing is spotted past 445 m whatever it says. Empty when the recording does not carry it. */
            vision: [
                number,
                number
            ][];
            /** @description The recording player's rounds left, as [clock tick, place in the rack, rounds], one entry per change. The place is the order the client lists them in, which is the loadout's own. */
            ammo: number[][];
            /** @description The recording player's own modules and crew, as [clock tick, extra, code]: the extra is the client's vehicle extra (61 engine, 62 ammo rack, 63 fuel tank, 64 radio, 65 and 66 the tracks, 67 gun, 68 turret ring, 69 vision, 70 to 77 the crew), the code the index into the client's DAMAGE_INFO_CODES saying whether it was damaged, destroyed, injured or repaired. */
            ownDamage: number[][];
            /** @description The recording player's battle feed, as [clock tick, type, other vehicle, amount]: 7 damage dealt, 10 damage received, 1 radio assist, 2 track assist, 11 stun assist, 5 damage blocked (amount in hit points), 6 critical hits dealt and 9 received (amount in hits). The other vehicle is the target, or whoever did it for what was received or blocked. Never sent for a target the client could not see, so the damage dealt can fall short of the results. */
            events: number[][];
            /** @description What the recording player's commander could see of the vehicle under their crosshair: its damaged and destroyed extras (as in ownDamage), each time it changed. Only with the commander skill that shows them, and only for the vehicle aimed at; a vehicle of 0 is no target any more. */
            targetDamage: {
                at: number;
                vehicle: number;
                damaged: number[];
                destroyed: number[];
            }[];
            /** @description Every hit the recording client heard about, as [clock tick, attacker, victim, hit points taken]. Heard about: a vehicle out of the client's sight reports no health, so a hit on it is missing here while the battle's results still count it. */
            hits: number[][];
            /** @description When the recording player was spotted by the enemy, in clock ticks: one entry per time the server told their client, each of which lit the game's sixth sense for two seconds. There is no "no longer spotted" signal. Empty when the recording does not carry it. */
            observed: number[];
            /** @description One entry per vehicle this battle's recording client could see. A vehicle it never spotted has no track, which is honest fog of war rather than a gap. */
            tracks: components["schemas"]["BattleReplayTrack"][];
            /** @description What the player who recorded this had fitted, one entry per life: one for an ordinary battle, one per tank taken out in a mode with respawns. Only ever theirs, and empty for a recording whose client version this cannot be read from. */
            loadouts: components["schemas"]["BattleReplayLoadout"][];
        };
        BattleReplayShot: {
            /** @description The clock tick it was fired, in the recording's clock. */
            at: number;
            /** @description The vehicle that fired it. */
            by: number;
            /** @description The muzzle, as [x, z] in the arena's own metres. */
            from: number[];
            /** @description Where it ended, as [x, z]: the point it burst on the ground or the scenery, or the vehicle it struck. When the recording never saw it land, a point along its heading, and `landed` is false. */
            to: number[];
            /** @description The clock tick it ended, or null when the recording never saw it land. */
            endAt: number | null;
            /** @description Whether `to` is where it really ended rather than its heading. */
            landed: boolean;
            /** @description The vehicle it struck, when it struck one and did damage. */
            victim: number | null;
            /** @description A ricochet the game drew as its own tracer. */
            ricochet: boolean;
        };
        BattleReplayTrack: {
            /** @description The battle-scoped vehicle id, the same one the battle's participants are keyed by. */
            id: number;
            /** @description Which side the vehicle fought on, so the tracks can be coloured without loading the battle's own document. 0 when the results name no team for it. */
            team: number;
            /** @description The clock tick this vehicle was destroyed, or null if it survived or the recording cannot say. In the recording's clock, which runs about fifty seconds ahead of the battle's because it starts during the countdown. */
            diedAt: number | null;
            /** @description Hit points at full, zero when the battle's results do not name any. */
            maxHealth: number;
            /** @description Hit points over time, as [clock tick, hit points], one entry per change. Starts implicitly at maxHealth. A vehicle the recording client lost sight of keeps the last value it was told, so a track can end above the health the results record: the same fog of war the positions have. */
            health: number[][];
            /** @description Where the gun points over time, as [clock tick, radians from north towards east], the frame the positions use: the hull's heading plus the turret's angle on it, from the vehicle's own gun-angle property. One entry per change of about three degrees or more. Empty for a vehicle the recording client never saw aim, which is the same fog of war the positions have. */
            aim: number[][];
            /** @description The path, as [clock ticks since the battle started, x, z in the arena's own metres]. Every position the recording client was shown, which is about ten a second; only the moments the vehicle actually moved are kept, so between two points it stood still. */
            points: number[][];
            /** @description Where the vehicle was while more than 565 m from the recording player, as their minimap drew it: [clock tick, x, z], whole metres, checked every two seconds and sent only when it moved, so between two entries it stood still. Every ally, and every enemy the team had spotted. An entry at -32768, -32768 is the team losing it. Empty when it never left that range, or when the recording's far positions could not be matched to the battle's vehicles. */
            far: number[][];
        };
        /**
         * @description How the battle ended, as declared by the submitter.
         * @enum {string}
         */
        battleResultField: "victory" | "defeat" | "draw";
        /** @description One archived replay, drawn from the player who recorded it. */
        BattlesCatalogEntry: {
            /** @description Which server the recording came from. Carried on every row because the catalogue is read across all of them at once, and a battle is opened, drawn and linked through its own. */
            region: string;
            player: components["schemas"]["BattlesCatalogPlayer"];
            /** @description How often this recording's page was opened and its file downloaded, each counted at most once an hour per address. */
            stats: {
                views: number;
                downloads: number;
            };
            /** @description The battle from the recorder's side, exactly as their own Battles tab answers it, loadout included. */
            battle: components["schemas"]["PlayerBattle"];
        };
        BattlesCatalogPlayer: {
            nickname: string;
            accountId: number;
            clanTag: string | null;
            clanColor: string | null;
            isVerified: boolean;
            isSupporter: boolean;
            twitchLogin: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            onslaughtBestTier: string | null;
            onslaughtBestRank: number | null;
            onslaughtSeasons: number;
        };
        battlesCatalogQueryOutput: {
            language?: Record<string, never>;
            /** @description Which page of `limit` battles, counted from one. The first by default; `total` in the answer says how many there are. */
            page?: number;
            /** @description Battles per page, 20 by default, 100 at most. */
            limit?: number;
            /**
             * @description What the replays are ranked by: the damage their recorder dealt (`damage`, the default), their assisted damage, experience or kills, the newest first (`recent`), or the most opened (`views`) or downloaded (`downloads`).
             * @enum {string}
             */
            sort?: "recent" | "damage" | "assist" | "xp" | "kills" | "views" | "downloads";
            /** @description Only battles of this mode, by the game's own `bonusType` (1 is random battles). `facets.modes` lists the ones the catalogue has. */
            mode?: number;
            /** @description Only replays recorded in this vehicle, by its tank id. `facets.tanks` lists the ones the catalogue has. */
            tank?: number;
            /** @description Only battles on this arena, by the game's own map id (`05_prohorovka`). `facets.maps` lists the ones the catalogue has. */
            map?: string;
            /**
             * @description Only replays whose recorder won, lost or drew.
             * @enum {string}
             */
            result?: "win" | "loss" | "draw";
            /** @description Only battles of this game update, as `2.4.1` (any hotfix of it), or `latest` for the newest update the catalogue holds. `versions` lists the ones it has. */
            version?: string;
            /** @description Only recordings from this server. Read on `/battles` alone, where the list spans all of them; `/{region}/battles` already names one in its path. */
            region?: string;
            /**
             * @description `true` to also answer what each filter can take, counted.
             * @enum {string}
             */
            facets?: "true" | "false";
        };
        /** @description Every battle whose replay file was archived, from the mod or from a replay uploaded on the site. */
        BattlesCatalogResponse: {
            battles: components["schemas"]["BattlesCatalogEntry"][];
            /** @description How many battles match the filters across every page. */
            total: number;
            /** @description Present when `facets=true` was asked for, counted over the whole catalogue. */
            facets?: components["schemas"]["PlayerBattleFacets"];
            /** @description The game update the list is narrowed to, `latest` resolved, or null for every update. */
            version: string | null;
            /** @description The server the list is narrowed to, or null for every server it holds. Always null on `/{region}/battles`, whose path already names one. */
            region: string | null;
            /** @description How many recordings each server holds under the other filters, for a server chip row. Counted without the server filter applied, so picking one does not make the rest read as empty. */
            regions: {
                value: string;
                count: number;
            }[];
            /** @description The game updates the catalogue holds battles from, newest first, counted. Present with `facets=true`. */
            versions?: {
                value: string;
                count: number;
            }[];
        };
        /** @description A vehicle as a battle row names it. */
        BattleTank: {
            /** @description `typeCompDescr`, which is the catalogue's own tank id. */
            id: number;
            name: string;
            shortName: string;
            tier: number;
            /** @description `mediumTank`, `heavyTank`, … */
            type: string;
            nation: string;
            /** @description The client's own tag, which the icon is addressed by. */
            tag: string;
            /** @description Our slug for the vehicle page, null when it has none. */
            slug: string | null;
            /** @description Exists only inside an event mode, so no player has a published record on it. */
            isEvent: boolean;
        };
        /** @description One vehicle's whole battle. */
        BattleVehicle: {
            /** @description Battle-scoped vehicle id, the key the results are mapped by. */
            id: number;
            /** @description Wargaming account id, absent for a bot. */
            account?: number;
            team: number;
            /** @description `typeCompDescr` of the vehicle the account brought, null when the client did not report it. The vehicle is still a real participant, with its account, team and counters; only the tank is unnamed, and `tank` on the battle row is then null too. */
            tank: number | null;
            damage: number;
            /** @description Damage assisted by spotting. */
            radio: number;
            /** @description Damage assisted by tracking. */
            track: number;
            /** @description Damage assisted by stunning. */
            stun: number;
            /** @description Damage blocked by armour. */
            blocked: number;
            received: number;
            shots: number;
            hits: number;
            piercings: number;
            spotted: number;
            kills: number;
            /** @description Seconds alive; the battle's duration when they survived it. */
            lifeTime: number;
            /** @description `-1` when they survived, otherwise the game's own reason code, of which 0 is one. */
            deathReason: number;
            capturePoints: number;
            xp: number;
            credits: number;
            /** @description Hit points left, negative on the shot that overkills. */
            health: number;
            maxHealth: number;
        };
        BattleViewBody: {
            /** @description The account whose recording was opened, one of the battle's `recorders`. */
            recorder: number;
        };
        BattleViewResponse: {
            ok: boolean;
        };
        /** @description How much the unicum.gg Discord bot is used: the servers it is in and the commands it answers. */
        BotUsage: {
            /** @description Discord servers the bot is in, at the latest reading. Null when it has never been read. */
            guilds: number | null;
            /** @description The server count on each of the last 30 UTC days, from the first day it was recorded. Discord only ever answers the present, so the history is what we sampled. */
            guildsDaily: components["schemas"]["botUsageDay"][];
            /** @description Slash commands answered on each of the last 30 UTC days, from the first day they were counted. */
            commandsDaily: components["schemas"]["botUsageDay"][];
            /** @description Slash commands answered over the last 30 days. */
            commandsMonth: number;
            /** @description Slash commands answered since they started being counted. */
            commandsAllTime: number;
            /** @description Each command's share of the last 30 days, most used first. */
            commands: {
                /**
                 * @description The command's name, without the slash.
                 * @example player
                 */
                command: string;
                count: number;
            }[];
        };
        botUsageDay: {
            /** @description UTC day, YYYY-MM-DD. */
            day: string;
            count: number;
        };
        /** @description How much the unicum.gg Discord bot is used: the servers it is in and the commands it answers. */
        BotUsageResponse: {
            /** @description Discord servers the bot is in, at the latest reading. Null when it has never been read. */
            guilds: number | null;
            /** @description The server count on each of the last 30 UTC days, from the first day it was recorded. Discord only ever answers the present, so the history is what we sampled. */
            guildsDaily: components["schemas"]["botUsageDay"][];
            /** @description Slash commands answered on each of the last 30 UTC days, from the first day they were counted. */
            commandsDaily: components["schemas"]["botUsageDay"][];
            /** @description Slash commands answered over the last 30 days. */
            commandsMonth: number;
            /** @description Slash commands answered since they started being counted. */
            commandsAllTime: number;
            /** @description Each command's share of the last 30 days, most used first. */
            commands: {
                /**
                 * @description The command's name, without the slash.
                 * @example player
                 */
                command: string;
                count: number;
            }[];
        };
        bracketVerdict: {
            bracket: components["schemas"]["voterBracketField"];
            votes: number;
            overall: number | null;
            fun: number | null;
            /** @description Mean battles these voters have on the tank, which is what makes the slice credible or not. */
            avgBattles: number | null;
        };
        /** @description One entry of the official calendar. */
        CalendarEntry: {
            /** @description Stable identifier: the article path and the start. */
            id: string;
            /**
             * @description Where the entry was read: `widget` is the portal home page's calendar (dated to the minute), `monthly` the month's "WoT Monthly" article (dated by the day). An entry both carry is returned once, as `widget`, with the monthly article's text.
             * @enum {string}
             */
            source: "widget" | "monthly";
            /** @description The English title. */
            title: string;
            /** @description Every title read, keyed by the portal's own language code (`en`, `fr`, `pt-br`, `zh-tw`...). Only the languages the region's portal publishes the calendar in, or, with `language` named, the codes that can stand for it plus English. */
            titles: {
                [key: string]: string;
            };
            /** @description The entry's text, keyed like `titles`. Empty when the entry has none (the home page widget carries no text). */
            descriptions: {
                [key: string]: string;
            };
            /** @description The English category label, e.g. Specials, Battle Pass, Update, Event. */
            category: string;
            /** @description The portal widget's own colour token. */
            color: string;
            /** @description The portal widget's own icon token. */
            icon: string;
            /** Format: date-time */
            start: Date;
            /**
             * Format: date-time
             * @description Exclusive. An update is published as a one-minute entry marking the moment it goes live; an all-day entry ends at midnight UTC after its last day.
             */
            end: Date;
            /** @description Dated by the day rather than the minute (`monthly` entries). */
            allDay: boolean;
            /** @description The official page the entry leads to, when it has one. */
            link: string | null;
            /** @description The article's full-size banner, when it has one. */
            banner: string | null;
            /** @description The calendar widget's own small image. */
            thumbnail: string | null;
            /** @description The scheduled event this entry is published as on the unicum.gg community server, when it is. */
            discordEventId: string | null;
        };
        calendarQueryOutput: {
            language?: Record<string, never>;
        };
        CalendarResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /**
             * Format: date-time
             * @description The earliest date this region's calendar is known from: the first monthly article with a calendar (March 2025), or the first capture of the home page widget if earlier.
             */
            recordedSince: Date | null;
            /** @description Oldest first. */
            entries: components["schemas"]["CalendarEntry"][];
        };
        /** @description A map and the changes a game version made to it. */
        ChangedMap: {
            arenaId: string;
            slug: string;
            name: string;
            minimapUrl: string;
            /** @description Whether the live client ships no space for this map, so it can only be played on the Common Test and its minimap comes from the test branch of the mirror. */
            commonTest: boolean;
            /** @description Whether one of this map's variants is only on the Common Test, so a change to it is not playable on the live server yet. */
            variantCommonTest: boolean;
            changes: components["schemas"]["MapChange"][];
        };
        /** @description A tank's identity and the spec changes a game version made to it. */
        ChangedTank: {
            identity: components["schemas"]["TankIdentity"];
            changes: components["schemas"]["TankSpecChange"][];
        };
        ClanActivityResponse: {
            events: components["schemas"]["ClanEvent"][];
        };
        clanCompareSlot: {
            /** @description The clan tag as requested. */
            requested: string;
            /** @description The clan's profile (null when unknown). */
            clan: string | null;
            /** @description Members with cached WN7/WN8/WNX ratings. */
            members: string[];
            /** @description Per-tank aggregates across the clan's members. */
            tankAggregates: string[];
        };
        /** @description A recent join, leave or role-change event. */
        ClanEvent: {
            type: string;
            /** Format: date-time */
            createdAt: Date;
            accountId: number;
            accountName: string;
            oldRole: string | null;
            newRole: string | null;
            oldRank: number | null;
            newRank: number | null;
        };
        clanFinderLanguage: {
            code: string;
            total: number;
        };
        ClanFinderMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A ranking exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player the clans are ranked for, null when signed out or when the account is on another server. */
            player: components["schemas"]["clanFinderPlayer"] | null;
            results: components["schemas"]["clanFinderRow"][];
            total: number;
        };
        clanFinderPlayer: {
            account_id: number;
            nickname: string;
            clan_id: number | null;
            battles: number | null;
            battles_30d: number | null;
            winrate: number | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr: number | null;
            wtr: number | null;
            languages: string[];
        };
        ClanFinderResponse: {
            results: components["schemas"]["clanFinderRow"][];
            languages: components["schemas"]["clanFinderLanguage"][];
            /** @description Rows matching the filters before `limit` was applied. */
            total: number;
            computed_at: string | null;
        };
        clanFinderRow: {
            clan_id: number;
            tag: string;
            name: string;
            color: string;
            emblem: string | null;
            languages: string[];
            members_count: number;
            /** @description Members with at least 20 battles in the last 30 days. */
            active_members: number;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr: number | null;
            wtr: number | null;
            /** @description Median 30-day WN7 of the active members, counting only those whose last battle is inside the window. */
            wn7_30d: number | null;
            /** @description Median 30-day WN8 of the active members, counting only those whose last battle is inside the window. */
            wn8_30d: number | null;
            /** @description Median 30-day WNX of the active members, counting only those whose last battle is inside the window. */
            wnx_30d: number | null;
            /** @description Median lifetime win rate (0..1) of the active members. */
            winrate: number | null;
            /** @description Median 30-day battle count of the active members. */
            battles_30d: number | null;
            stronghold_battles_30d: number;
            /** @description How the clan takes members, as its portal page says: open (an application meeting the minimums gets in), restricted (officers decide) or closed (invitation only). Null until the clan is next refreshed. */
            recruiting_policy: string | null;
            /** @description The clan's minimum win rate (0..1), null when it sets none. */
            recruiting_min_winrate: number | null;
            /** @description The clan's minimum battle count, null when it sets none. */
            recruiting_min_battles: number | null;
            fit: components["schemas"]["RecruitmentFit"] | null;
        };
        /** @description A clan's Global Map (Clan Wars) Elo, battles and wins per tier (6/8/10) and its province count. */
        ClanGlobalMapStats: {
            gmEloT10: number | null;
            gmBattlesT10: number | null;
            gmWinsT10: number | null;
            gmEloT8: number | null;
            gmBattlesT8: number | null;
            gmWinsT8: number | null;
            gmEloT6: number | null;
            gmBattlesT6: number | null;
            gmWinsT6: number | null;
            gmProvinces: number | null;
        };
        /** @description Core clan profile. */
        ClanInfo: {
            id: number;
            tag: string;
            name: string;
            color: string;
            emblem: string;
            motto: string;
            descriptionHtml: string;
            /** Format: date-time */
            createdAt: Date;
            /** Format: date-time */
            updatedAt: Date | null;
            membersCount: number;
            leaderId: number;
            leaderName: string;
            creatorId: number;
            creatorName: string;
            isDisbanded: boolean;
            languages: string[];
        };
        ClanLanguagesResponse: {
            results: components["schemas"]["clanLanguageStat"][];
        };
        clanLanguageStat: {
            /** @description Two-letter language code. */
            code: string;
            total: number;
            strict: number;
        };
        clanlessClan: {
            clan_id: number;
            tag: string;
            name: string;
            color: string;
            emblem: string | null;
            languages: string[];
            members_count: number;
            active_members: number;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr: number | null;
            wtr: number | null;
            wn7_30d: number | null;
            wn8_30d: number | null;
            wnx_30d: number | null;
            winrate: number | null;
            battles_30d: number | null;
            stronghold_battles_30d: number;
        };
        clanlessLanguage: {
            code: string;
            total: number;
        };
        ClanlessMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A ranking exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's own clan the players are ranked for, null when signed out, clanless, or on another server. */
            clan: components["schemas"]["clanlessClan"] | null;
            results: components["schemas"]["clanlessRow"][];
            total: number;
        };
        ClanlessResponse: {
            results: components["schemas"]["clanlessRow"][];
            languages: components["schemas"]["clanlessLanguage"][];
            /** @description Rows matching the filters before `limit` was applied. */
            total: number;
            computed_at: string | null;
        };
        clanlessRow: {
            account_id: number;
            nickname: string;
            battles: number;
            battles_30d: number | null;
            winrate: number | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr: number | null;
            wtr: number | null;
            /** @description The player's WN7 over the last 30 days, null when their last battle is older than that. */
            wn7_30d: number | null;
            /** @description The player's WN8 over the last 30 days, null when their last battle is older than that. */
            wn8_30d: number | null;
            /** @description The player's WNX over the last 30 days, null when their last battle is older than that. */
            wnx_30d: number | null;
            last_battle_at: string | null;
            /** @description Languages inferred from the clans the player was in before; empty for a player never in one. */
            languages: string[];
            last_clan_tag: string | null;
            last_clan_color: string | null;
            /** @description When the player left their last clan, so how long they have been without one. Null for a player never in a clan. */
            last_clan_left_at: string | null;
            /** @description Career Skirmish (Stronghold) battles. */
            skirmish_battles: number;
            /** @description Career Advances battles. */
            advances_battles: number;
            /** @description Career Clan Wars (Global Map) battles, every tier. Career rather than recent: a player with no clan cannot play any clan mode. */
            clan_wars_battles: number;
            fit: components["schemas"]["RecruitmentFit"] | null;
        };
        /** @description The clan's row on the newest edition (fields as on `ClanManeuversEdition`), with the day's move. */
        ClanManeuversCurrent: {
            eventName: string;
            startDate: string | null;
            endDate: string | null;
            place: number;
            famePoints: number;
            ranked: number | null;
            rewardPositions: number | null;
            /** @description Fame Points gained over the last 24 hours. Null until the edition's captures reach back a day. */
            gain24h: number | null;
            /** @description Places climbed over the last 24 hours, negative when the clan fell. Null when it held no place a day ago. */
            placeChange24h: number | null;
        };
        /** @description Where the clan stood on one edition's board. */
        ClanManeuversEdition: {
            /** @description The edition's identifier, e.g. `stronghold_event_2026_autumn`. */
            eventName: string;
            startDate: string | null;
            endDate: string | null;
            /** @description The clan's place: the live one on the edition being played, the last recorded on one that ended. */
            place: number;
            famePoints: number;
            /** @description How many clans held a place on the board at its last capture. */
            ranked: number | null;
            /** @description How many places win gold on this edition and server, so `place <= rewardPositions` is gold. */
            rewardPositions: number | null;
        };
        /** @description The newest edition recorded on the server. */
        ClanManeuversLatest: {
            eventName: string;
            startDate: string | null;
            endDate: string | null;
        };
        /** @description One recorded move of the clan through the edition. */
        ClanManeuversPoint: {
            /** @description Capture instant, epoch seconds. */
            t: number;
            place: number;
            famePoints: number;
        };
        /** @description A clan's Maneuvers record, from our own capture of the event's boards. */
        ClanManeuversResponse: {
            clanId: number;
            tag: string | null;
            /** @description The newest edition on the server, whether or not the clan is on it. Null when none was ever recorded. */
            latest: components["schemas"]["ClanManeuversLatest"] | null;
            /** @description Null when the clan holds no place on the newest edition. */
            current: components["schemas"]["ClanManeuversCurrent"] | null;
            /** @description The clan's climb through the newest edition, oldest first: one point per capture that moved it. */
            history: components["schemas"]["ClanManeuversPoint"][];
            /** @description Every edition the clan held a place on, newest first. */
            editions: components["schemas"]["ClanManeuversEdition"][];
            /** @description The clan's players on the newest edition's player board, best place first, as the board shows them. */
            members: components["schemas"]["ManeuversPlayerEntry"][];
            /** @description How many players hold a place on the newest edition's player board. */
            playersRanked: number | null;
            /** @description How many places on that player board win the vehicle. */
            vehiclePositions: number | null;
            /** @description Share of the personal board, in percent, whose places earn bonds. */
            accountBondsPercent: number | null;
            /** @description Share of the clan board, in percent, whose members get a bond multiplier above one. */
            clanBondsPercent: number | null;
        };
        /** @description A clan member with cached WN7/WN8/WNX ratings and Wargaming's Personal Rating (`pr`) and WTR. */
        ClanMember: {
            accountId: number;
            name: string;
            role: string;
            roleLocalized: string;
            roleRank: number;
            daysInClan: number;
            /** Format: date-time */
            lastBattleTime: Date | null;
            personalRating: number | null;
            overall: components["schemas"]["ClanMemberPeriodStats"] | null;
            d28: components["schemas"]["ClanMemberPeriodStats"] | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr?: number | null;
            wtr?: number | null;
            wn730d: number | null;
            wn830d: number | null;
            wnx30d: number | null;
            battles30d: number | null;
            isVerified?: boolean;
            isSupporter?: boolean;
            twitchLogin?: string | null;
            tournamentWins?: number;
            tournamentFeaturedWins?: number;
            tournamentBestTitle?: string | null;
        };
        /** @description A member's aggregate stats over a period. */
        ClanMemberPeriodStats: {
            battles: number;
            winsPercentage: number;
            damagePerBattle: number;
            expPerBattle: number;
            fragsPerBattle: number;
            battlesPerDay: number;
        };
        ClanMembersResponse: {
            members: components["schemas"]["ClanMember"][];
        };
        /** @description One of the clan's players on the season's Onslaught board. */
        ClanOnslaughtMember: {
            /** @description Position on the season's player board. */
            rank: number;
            accountId: number;
            /** @description Current nickname, falling back to the one the board recorded. */
            nickname: string;
            /** @description Rating points. */
            rating: number;
            battles: number;
            isVerified: boolean;
            isSupporter: boolean;
            twitchLogin: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            onslaughtBestTier: string | null;
            onslaughtBestRank: number | null;
            onslaughtSeasons: number;
        };
        ClanOnslaughtResponse: {
            season: components["schemas"]["OnslaughtSeason"] | null;
            seasons: components["schemas"]["OnslaughtSeasonRef"][];
            /** @description Every season the clan placed in, newest first. The selected season is the entry whose eventId matches `season`; absent when none of its players ranked. */
            history: components["schemas"]["ClanOnslaughtSeason"][];
            /** @description The clan's players on the selected season's board, in rank order. */
            members: components["schemas"]["ClanOnslaughtMember"][];
        };
        /** @description Where the clan placed on one season's Onslaught clan board. */
        ClanOnslaughtSeason: {
            eventId: string;
            codename: string | null;
            seasonOrdinal: string | null;
            endDate: string | null;
            /** @description Clans with a ranked player that season, the field the place is out of. */
            clans: number;
            place: number;
            ranked: number;
            legends: number;
            champions: number;
            avg_rating: number;
            battles: number;
            /** @description Board position of the clan's best placed player that season. */
            best_rank: number;
            best_nickname: string;
        };
        ClanOverviewResponse: {
            clan: components["schemas"]["ClanInfo"];
            ratings: components["schemas"]["ClanRatings"];
            /** @description Previous tags + names of this clan, newest first. Empty until a rename is observed. */
            nameHistory: {
                tag: string;
                name: string;
                /** Format: date-time */
                recordedAt: Date;
            }[];
            /** @description Distinct battle-having vehicle count for the clan, materialized from the last /vehicles load. Null until the vehicles tab has been opened at least once. */
            vehiclesCount: number | null;
            /** @description Podium positions the clan currently holds, best rank first. Only the top three of each leaderboard qualify, so this is empty for almost every clan. */
            badges: components["schemas"]["ClanRankBadge"][];
            /** @description Tournaments won by a team attributed to this clan. The attribution is resolved from each roster as of the day it played, so an old title stays with the clan that actually fielded it. */
            tournamentWins: number;
            /** @description How many of those wins came at an event Wargaming flags as featured. */
            tournamentFeaturedWins: number;
            /** @description The win worth naming: a featured event when there is one, else the most recent. Null when the clan has never won. */
            tournamentBestTitle: string | null;
            /** @description Tournaments the clan has fielded a team in, on the same attribution as the wins above. Counted here so a caller knows how much the /tournaments endpoint holds without reading it. */
            tournamentCount: number;
            /** @description Maneuvers editions the clan held a place on, as the /maneuvers endpoint records them. Null when it could not be counted. */
            maneuversEditions: number | null;
            /** @description Onslaught seasons on which at least one player wearing the clan's tag reached the board, as the /onslaught endpoint folds them. Null when it could not be counted. */
            onslaughtSeasons: number | null;
        };
        /**
         * @description Clan leaderboard time window.
         * @example overall
         * @enum {string}
         */
        clanPeriodField: "overall" | "30d";
        ClanPreviousClansResponse: {
            previousClans: components["schemas"]["PreviousClan"][];
        };
        /** @description A top-ten position the clan currently holds on one leaderboard. */
        ClanRankBadge: {
            /**
             * @description The leaderboard this placing is on.
             * @enum {string}
             */
            board: "advances" | "t11" | "t10" | "t8" | "t6";
            rank: number;
        };
        /** @description The clan's battle-weighted aggregate ratings: lifetime WN7/WN8/WNX/PR/WTR weighted by lifetime battles, the 30-day WN7/WN8/WNX weighted by recent battles (PR and WTR have no window), plus the lifetime average win rate. */
        ClanRatings: {
            lifetime: components["schemas"]["lifetimeRatings"];
            recent: components["schemas"]["ratingTriplet"];
            avgWinrate: number | null;
        };
        clanRefreshPolicyBucket: {
            /** @enum {string} */
            bucket: "large" | "medium" | "small" | "solo" | "empty";
            /** @description Target refresh cadence for a clan of this size, in ms. */
            cadenceMs: number;
            /** @description Living clans of this size. Disbanded clans are excluded throughout, as the rotation itself excludes them. */
            total: number;
            /** @description Clans of this size that are NOT past their own due date. Under a tiered cadence this is the only honest health figure: a bare age says nothing, since a five-member clan is read every 96h by design. */
            onTime: number;
            /** @description Clans of this size we hold but have never read, queued by a roster or an id-space walk. They sort to the head of the rotation. */
            neverRead: number;
        };
        /** @description Inputs for a side-by-side clan comparison: each clan's profile, rated members and per-tank aggregates, plus the vehicle catalogue and WN8/WNX expected-value tables. */
        ClansCompare: {
            slots: components["schemas"]["clanCompareSlot"][];
            encyclopedia: {
                [key: string]: string;
            };
            wn8Expected: {
                [key: string]: string;
            };
            wnxExpected: {
                [key: string]: string;
            };
            /** @description Precomputed WN8 fallback (per tier+type average) for fielded tanks missing from the expected table, keyed by `tier-type`. */
            wn8Fallback: {
                [key: string]: string;
            };
        };
        /** @description Inputs for a side-by-side clan comparison: each clan's profile, rated members and per-tank aggregates, plus the vehicle catalogue and WN8/WNX expected-value tables. */
        ClansCompareResponse: {
            slots: components["schemas"]["clanCompareSlot"][];
            encyclopedia: {
                [key: string]: string;
            };
            wn8Expected: {
                [key: string]: string;
            };
            wnxExpected: {
                [key: string]: string;
            };
            /** @description Precomputed WN8 fallback (per tier+type average) for fielded tanks missing from the expected table, keyed by `tier-type`. */
            wn8Fallback: {
                [key: string]: string;
            };
        };
        ClanSearchChunk: unknown;
        ClanSearchResponse: {
            results: components["schemas"]["ClanSummary"][];
        };
        /** @description One period column of the clan's Stronghold and Clan Wars tables, over a window the caller chose. */
        ClanStatWindow: {
            days: number;
            /** @description The change in the clan's Stronghold figures over the window, null when it has no Stronghold data or no snapshot to diff from. */
            stronghold: components["schemas"]["ClanStrongholdStats"] | null;
            /** @description The change in the clan's Global Map figures over the window, null when there is no snapshot to diff from. */
            globalMap: components["schemas"]["ClanGlobalMapStats"] | null;
            /**
             * Format: date-time
             * @description The snapshot the window was diffed from.
             */
            from: Date | null;
            /** @description We hold no snapshot of the clan that old, so the column covers everything since `from` rather than the whole window. */
            truncated: boolean;
        };
        /** @description One period column of the clan's Stronghold and Clan Wars tables, over a window the caller chose. */
        ClanStatWindowResponse: {
            days: number;
            /** @description The change in the clan's Stronghold figures over the window, null when it has no Stronghold data or no snapshot to diff from. */
            stronghold: components["schemas"]["ClanStrongholdStats"] | null;
            /** @description The change in the clan's Global Map figures over the window, null when there is no snapshot to diff from. */
            globalMap: components["schemas"]["ClanGlobalMapStats"] | null;
            /**
             * Format: date-time
             * @description The snapshot the window was diffed from.
             */
            from: Date | null;
            /** @description We hold no snapshot of the clan that old, so the column covers everything since `from` rather than the whole window. */
            truncated: boolean;
        };
        /** @description A period of membership in one clan. */
        ClanStint: {
            clan: {
                id: number;
                tag: string;
                name: string;
                color: string;
                emblem: string;
                languages: string[];
                isDisbanded?: boolean;
            };
            /** Format: date-time */
            joinedAt: Date;
            /** Format: date-time */
            leftAt: Date | null;
            role: string;
            roleLocalized: string;
        };
        ClanStrongholdResponse: {
            latest: components["schemas"]["ClanStrongholdStats"] | null;
            periods: {
                h24: components["schemas"]["ClanStrongholdStats"] | null;
                d7: components["schemas"]["ClanStrongholdStats"] | null;
                d30: components["schemas"]["ClanStrongholdStats"] | null;
            };
            sr: {
                "24h": components["schemas"]["strongholdSr"];
                "7d": components["schemas"]["strongholdSr"];
                "30d": components["schemas"]["strongholdSr"];
                overall: components["schemas"]["strongholdSr"];
            };
        };
        /** @description A clan's Stronghold Elo and skirmish/advances battles and wins per tier (6/8/10/11). Wargaming publishes no Elo for tier 11. */
        ClanStrongholdStats: {
            eloT6: number | null;
            skirmishBattlesT6: number | null;
            skirmishWinsT6: number | null;
            eloT8: number | null;
            skirmishBattlesT8: number | null;
            skirmishWinsT8: number | null;
            eloT10: number | null;
            skirmishBattlesT10: number | null;
            skirmishWinsT10: number | null;
            skirmishBattlesT11: number | null;
            skirmishWinsT11: number | null;
            advancesBattlesT10: number | null;
            advancesWinsT10: number | null;
        };
        /** @description Clan row (additional fields may be present). */
        ClanSummary: {
            clan_id: number;
            tag: string;
            name: string;
            winrate?: number | null;
            wnx_30d?: number | null;
            battles_30d?: number | null;
            badges?: components["schemas"]["ClanRankBadge"][];
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
        };
        /** @description How many of a clan's current members fund unicum.gg in its name. Zero for nearly every clan. */
        ClanSupporters: {
            /** @description Current members holding an active monthly pledge to unicum.gg that they count for this clan. Anonymous supporters are counted, since a number names nobody. */
            supporters: number;
        };
        /** @description How many of a clan's current members fund unicum.gg in its name. Zero for nearly every clan. */
        ClanSupportersResponse: {
            /** @description Current members holding an active monthly pledge to unicum.gg that they count for this clan. Anonymous supporters are counted, since a number names nobody. */
            supporters: number;
        };
        /** @description One tournament a clan entered, and how its team finished. */
        ClanTournamentEntry: {
            tournamentId: number;
            title: string;
            status: components["schemas"]["tournamentStatusField"];
            gameModes: components["schemas"]["tournamentGameModeField"][];
            tierFrom: number | null;
            tierTo: number | null;
            /** @description Roster bounds, which is how the format reads (7v7, 1v1). */
            minPlayersInTeam: number;
            maxPlayersInTeam: number;
            /** Format: date-time */
            startAt: Date;
            prize: string | null;
            /** @description The organiser's logo. Not always a URL: some regions store a bare filename or a placeholder, so a caller should check the scheme before rendering it. */
            logoUrl: string | null;
            /** @description Wargaming's own editorial flag, which separates the branded championships from the automated dailies. */
            isFeatured: boolean;
            teamId: number;
            /** @description The name the team entered under, which is whatever its captain typed and often not the clan tag. */
            teamTitle: string;
            teamStatus: components["schemas"]["tournamentTeamStatusField"];
            /** @description How many of the roster were in this clan on the day. A team is attributed at a quarter of the format's team size, so a low count against a large format is a thin attribution. */
            clanMembers: number | null;
            /** @description Where the team finished in the tournament, by the same rule its bracket page draws, written as a ranking is written so a tie takes its best place. Null when the tournament placed nothing on it: a team knocked out before the deciding stage, a team that never got past registration, and every team in a double-elimination bracket, which records no placement at all. */
            finalPlace: number | null;
            /** @description The best place the team reached in any ONE group, for a team the tournament placed nowhere: a pool won, a qualifier topped. It is not a tournament result and must not be read as one. Null whenever finalPlace is set, and null for a settled tournament whose brackets have not been read yet. */
            groupPlace: number | null;
        };
        /** @description A member of the clan and their tournament record. Both counters are given rather than a single score: the ratio between them is the signal, and a member with 6 wins from 87 entries wins far more often than one with 13 from 1,359. */
        ClanTournamentPlayer: {
            accountId: number;
            nickname: string;
            /** @description Tournaments this member was on a roster for. */
            entered: number;
            wins: number;
            featuredWins: number;
            /** Format: date-time */
            lastAt: Date;
            isVerified?: boolean;
            isSupporter?: boolean;
            twitchLogin?: string | null;
            tournamentBestTitle?: string | null;
        };
        /** @description Where the clan stands on the tournament rating (7v7 Onslaught). Published for EU and NA only. */
        ClanTournamentRating: {
            /** @description The clan's row on the 7v7 Onslaught clan board, null while unranked. */
            board: {
                /** @description The mean of the lineup's ratings. */
                rating: number;
                rank: number;
                /** @description Clans on the board. */
                of: number;
                lineup: {
                    accountId: number;
                    nickname: string;
                    rating: number;
                    /** @description The player's rank on the player board. */
                    rank: number;
                }[];
                /**
                 * Format: date-time
                 * @description When the board was last rebuilt (nightly).
                 */
                computedAt: Date;
            } | null;
            /** @description The clan's players on the player board. A clan is ranked on its best seven, so it needs seven. */
            rankedPlayers: number;
        };
        ClanTournamentsResponse: {
            clanId: number;
            tag: string;
            entries: components["schemas"]["ClanTournamentEntry"][];
            /** @description The clan's own members who compete, most decorated first. The record is each player's whole record, not only what they won wearing this tag. */
            players: components["schemas"]["ClanTournamentPlayer"][];
            /** @description Entries whose team finished first in one of the brackets. */
            wins: number;
            /** @description The clan's tournament rating. Null in a region with no rating and for a clan with no ranked player. */
            rating?: components["schemas"]["ClanTournamentRating"] | null;
        };
        /** @description The tanks the clan has played, one array per field, with battle-weighted averages and WN7/WN8/WNX ratings across all members. */
        ClanVehicleColumns: {
            tankId: (number | null)[] | null;
            name: (string | null)[] | null;
            shortName: (string | null)[] | null;
            tier: (number | null)[] | null;
            nation: (string | null)[] | null;
            type: (string | null)[] | null;
            isPremium: (boolean | null)[] | null;
            role: (string | null)[] | null;
            isReward: (boolean | null)[] | null;
            memberCount: (number | null)[] | null;
            battles: (number | null)[] | null;
            avgDamage: (number | null)[] | null;
            avgXp: (number | null)[] | null;
            winrate: (number | null)[] | null;
            wn7: (number | null)[] | null;
            wn8: (number | null)[] | null;
            wnx: (number | null)[] | null;
        };
        ClanVehiclesResponse: {
            vehicles: components["schemas"]["ClanVehicleColumns"];
        };
        ClanVideosResponse: {
            videos: components["schemas"]["videoBattleWithTank"][];
        };
        ClanWarsResponse: {
            latest: components["schemas"]["ClanGlobalMapStats"] | null;
            periods: {
                h24: components["schemas"]["ClanGlobalMapStats"] | null;
                d7: components["schemas"]["ClanGlobalMapStats"] | null;
                d30: components["schemas"]["ClanGlobalMapStats"] | null;
            };
        };
        /** @description The client's class tag: heavyTank, mediumTank, lightTank, AT-SPG or SPG. */
        classField: string;
        CommunityVideosResponse: {
            videos: components["schemas"]["videoBattleWithTank"][];
        };
        compareSlot: {
            /** @description The nickname as requested. */
            requested: string;
            /** @description The tracked player row (null when unknown to the tracker). */
            player: string | null;
            /** @description The player's latest snapshot (null when never snapped). */
            latest: string | null;
            /** @description Raw per-tank stats (WN8/WNX inputs). */
            tanks: string[];
        };
        /** @description A player of a clan's ranked lineup. */
        CompetitiveClanLineupEntry: {
            account_id: number;
            nickname: string;
            rating: number;
            /** @description The player's place on the player board. */
            rank: number;
        };
        /** @description A clan of the competitive rating board. */
        CompetitiveClanRow: {
            rank: number;
            clan_id: number;
            tag: string;
            name: string;
            color: string;
            emblem: string;
            /** @description The mean rating of the clan's seven best ranked players. */
            rating: number;
            /** @description Ranked players the clan holds, the lineup being the best seven. */
            players: number;
            lineup: components["schemas"]["CompetitiveClanLineupEntry"][];
            badges?: components["schemas"]["ClanRankBadge"][];
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
        };
        CompetitiveClansResponse: {
            /** @description The tournament format rated, `onslaught` (7v7 Onslaught, tiers X and XI). */
            format: string;
            /** @description Whether a rating is published for this server. False on Asia. */
            published: boolean;
            /** @description ISO time of the nightly rebuild the board comes from. */
            computed_at: string | null;
            /** @description Ranked players a clan needs, and is rated on. */
            lineup_size: number;
            clans: components["schemas"]["CompetitiveClanRow"][];
        };
        /** @description A player of the competitive rating board. */
        CompetitivePlayerRow: {
            /** @description Board position (1-based). */
            rank: number;
            account_id: number;
            /** @description Current nickname when we track the account, else the one on their newest roster. */
            nickname: string;
            /** @description The clan the player entered the most rated matches under, not their clan today. */
            clan_id: number | null;
            clan_tag: string | null;
            clan_color: string | null;
            /** @description The conservative skill estimate, decayed to the board's computation for the days not played. */
            rating: number;
            /** @description The best rating the player has held since being ranked. */
            peak: number;
            /** @description Rated tournament matches played. */
            matches: number;
            wins: number;
            /** @description How far the rating can be trusted, from the match count: 1 under 30 matches, 2 under 100, 3 from 100. */
            reliability: number;
            /** @description ISO time of the player's last rated match. */
            last_match_at: string;
            last_tournament_id: number;
            /** @description The team name the player last played under. */
            last_team_title: string;
            is_verified?: boolean;
            is_supporter?: boolean;
            twitch_login?: string | null;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
        };
        CompetitivePlayersResponse: {
            /** @description The tournament format rated, `onslaught` (7v7 Onslaught, tiers X and XI). */
            format: string;
            /** @description Whether a rating is published for this server. False on Asia, whose archive is too thin to rank anybody honestly. */
            published: boolean;
            /** @description ISO time of the nightly rebuild the board comes from. */
            computed_at: string | null;
            /** @description Rated matches a player needs to be ranked. */
            min_matches: number;
            /** @description A player stays ranked while their last match is this many days old or less. */
            active_days: number;
            players: components["schemas"]["CompetitivePlayerRow"][];
            /** @description How often the rating's tournament forecast picks the winner: every decided tie scored against the forecast it had before its tournament began. Null where no rating is published or while fewer than 50 ties are scored. */
            forecast_record?: {
                /** @description ISO start of the trailing year the record covers. */
                since: string;
                /** @description Decided 7v7 Onslaught ties scored over that year. */
                matches: number;
                /** @description Of them, the ties the forecast's favourite won. */
                correct: number;
            } | null;
        };
        /** @description Tracker coverage for one region: row counts, refresh-policy health, 30-day discovery/snapshot trends and infrastructure size/cost. */
        Coverage: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /**
             * Format: date-time
             * @description When these figures were measured.
             * @example 2026-11-12T13:57:13.851Z
             */
            computedAt: Date;
            players: number;
            /** @description Accounts holding a career record (a battle count), as against merely discovered. Absent on a realm whose materialized row predates the field, which is why it is optional rather than zero: nothing measured is never published as a measurement of zero. */
            playersWithCareer?: number;
            clans: number;
            playerSnapshots: number;
            tankSnapshots: number;
            clanMembers: number;
            clanRecentEvents: number;
            clanRefreshQueue: number;
            playerRefreshQueue: number;
            snapshotBacklog: number;
            activity: {
                /** Format: date-time */
                lastPlayerSnapshotAt: Date | null;
                /** Format: date-time */
                lastClanRefreshAt: Date | null;
                playerSnapshotsLast24h: number;
                clansRefreshedLast24h: number;
                snapshotFreshness: {
                    onTime: number;
                    fetched: number;
                };
                awaitingFirstSnapshot: number;
                /** @description The clan rotation's own freshness: living clans not past their own due date, over the living clans we hold. */
                clanFreshness: {
                    onTime: number;
                    tracked: number;
                };
                clansNeverRead: number;
            };
            refreshPolicy: components["schemas"]["refreshPolicyBucket"][];
            clanRefreshPolicy: components["schemas"]["clanRefreshPolicyBucket"][];
            funFacts: {
                /** Format: date-time */
                oldestPlayerSnapshotAt: Date | null;
                /**
                 * @deprecated
                 * @description Accounts on this region that have run the unicum.gg mod: every account that sent a battle or a garage loadout. Deprecated: read `GET /usage/mod`, which carries the same figure per region with its history.
                 */
                modUsers: number;
                /**
                 * @deprecated
                 * @description Battles the mod has sent on this region. Deprecated: read `GET /usage/mod`.
                 */
                modBattles: number;
                totalBattlesTracked: number;
                /**
                 * @deprecated
                 * @description Discord servers our bot is in. Global, not per region. Null when Discord could not be reached. Deprecated: read `GET /usage/bot`, which also keeps the daily history.
                 */
                discordServers: number | null;
            };
            trends: {
                playersDiscoveredDaily: components["schemas"]["dailyPoint"][];
                clansDiscoveredDaily: components["schemas"]["dailyPoint"][];
                playerSnapshotsDaily: components["schemas"]["dailyPoint"][];
                firstSnapshotsDaily: components["schemas"]["dailyPoint"][];
            };
            infrastructure: {
                databaseBytes: number;
                tables: {
                    name: string;
                    bytes: number;
                }[];
                costs: {
                    recurring: components["schemas"]["expenseLine"][];
                    past: components["schemas"]["expenseLine"][];
                    oneOff: {
                        label: string;
                        eur: number;
                        incurredAt: string;
                        note?: string;
                    }[];
                    totalAnnualEur: number;
                    totalOneOffEur: number;
                };
            };
        };
        /** @description Tracker coverage for one region: row counts, refresh-policy health, 30-day discovery/snapshot trends and infrastructure size/cost. */
        CoverageResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /**
             * Format: date-time
             * @description When these figures were measured.
             * @example 2026-11-12T13:57:13.851Z
             */
            computedAt: Date;
            players: number;
            /** @description Accounts holding a career record (a battle count), as against merely discovered. Absent on a realm whose materialized row predates the field, which is why it is optional rather than zero: nothing measured is never published as a measurement of zero. */
            playersWithCareer?: number;
            clans: number;
            playerSnapshots: number;
            tankSnapshots: number;
            clanMembers: number;
            clanRecentEvents: number;
            clanRefreshQueue: number;
            playerRefreshQueue: number;
            snapshotBacklog: number;
            activity: {
                /** Format: date-time */
                lastPlayerSnapshotAt: Date | null;
                /** Format: date-time */
                lastClanRefreshAt: Date | null;
                playerSnapshotsLast24h: number;
                clansRefreshedLast24h: number;
                snapshotFreshness: {
                    onTime: number;
                    fetched: number;
                };
                awaitingFirstSnapshot: number;
                /** @description The clan rotation's own freshness: living clans not past their own due date, over the living clans we hold. */
                clanFreshness: {
                    onTime: number;
                    tracked: number;
                };
                clansNeverRead: number;
            };
            refreshPolicy: components["schemas"]["refreshPolicyBucket"][];
            clanRefreshPolicy: components["schemas"]["clanRefreshPolicyBucket"][];
            funFacts: {
                /** Format: date-time */
                oldestPlayerSnapshotAt: Date | null;
                /**
                 * @deprecated
                 * @description Accounts on this region that have run the unicum.gg mod: every account that sent a battle or a garage loadout. Deprecated: read `GET /usage/mod`, which carries the same figure per region with its history.
                 */
                modUsers: number;
                /**
                 * @deprecated
                 * @description Battles the mod has sent on this region. Deprecated: read `GET /usage/mod`.
                 */
                modBattles: number;
                totalBattlesTracked: number;
                /**
                 * @deprecated
                 * @description Discord servers our bot is in. Global, not per region. Null when Discord could not be reached. Deprecated: read `GET /usage/bot`, which also keeps the daily history.
                 */
                discordServers: number | null;
            };
            trends: {
                playersDiscoveredDaily: components["schemas"]["dailyPoint"][];
                clansDiscoveredDaily: components["schemas"]["dailyPoint"][];
                playerSnapshotsDaily: components["schemas"]["dailyPoint"][];
                firstSnapshotsDaily: components["schemas"]["dailyPoint"][];
            };
            infrastructure: {
                databaseBytes: number;
                tables: {
                    name: string;
                    bytes: number;
                }[];
                costs: {
                    recurring: components["schemas"]["expenseLine"][];
                    past: components["schemas"]["expenseLine"][];
                    oneOff: {
                        label: string;
                        eur: number;
                        incurredAt: string;
                        note?: string;
                    }[];
                    totalAnnualEur: number;
                    totalOneOffEur: number;
                };
            };
        };
        crewMember: {
            memberId: string;
            roles: string[];
            /** @description The member's WG tankopedia nation portrait, by slot position. */
            image: string | null;
            /** @description The role badge overlaid on the portrait (its primary role). */
            roleBadge: string | null;
            /** @description Skill keys this member can learn (its roles' + universal). */
            skills: string[];
        };
        crewSkill: {
            key: string;
            name: string;
            image: string | null;
            description: string;
            isPerk: boolean;
            /** @description Owning role (commander, gunner, ...) or 'common' (universal). */
            role: string;
            /** @description Passive per-skill-level effects on a displayed characteristic; empty for situational or non-spec skills (still shown, no delta). */
            effects: {
                attribute: string;
                value: number;
            }[];
            /** @description Crew-training-level bonus in level points (Brothers in Arms = 5), 0 for a normal skill; applied to every crew-affected stat, not a single one. */
            crewLevel: number;
            /** @description The Camouflage skill: scales the camo values by 0.57 + 0.43 * level, applied to camo rather than a single characteristic. */
            camouflage: boolean;
        };
        dailyPoint: {
            /** @description UTC day, YYYY-MM-DD. */
            day: string;
            count: number;
        };
        /** @description When each externally sourced table the site depends on was last read successfully. These come from parties we do not run, and a failed refresh serves the last table we hold rather than failing the page, so this is what says how far behind that table is. */
        DataSources: {
            /** @description Every table we read from a third party, listed whether or not it has ever been read, since an omitted row reads as nothing to report. */
            sources: {
                /**
                 * @description Stable key for the table, so a caller can match a row without parsing its label. One of `wn8`, `wnx`.
                 * @example wn8
                 */
                id: string;
                /**
                 * @description Host the table is read from, so a reader can tell whose outage they are looking at.
                 * @example static.modxvm.com
                 */
                origin: string;
                /**
                 * Format: date-time
                 * @description When the last successful read landed, or null when the table has never been read. Null is a different fact from an old date: it means nothing is stored and the rating this table feeds reads as absent rather than stale.
                 */
                fetchedAt: Date | null;
                /** @description How many vehicles that stored table carries, counted from the table itself. A table that grew is one that was really refreshed, which a timestamp on its own cannot show. */
                tanks: number | null;
            }[];
        };
        /** @description When each externally sourced table the site depends on was last read successfully. These come from parties we do not run, and a failed refresh serves the last table we hold rather than failing the page, so this is what says how far behind that table is. */
        DataSourcesResponse: {
            /** @description Every table we read from a third party, listed whether or not it has ever been read, since an omitted row reads as nothing to report. */
            sources: {
                /**
                 * @description Stable key for the table, so a caller can match a row without parsing its label. One of `wn8`, `wnx`.
                 * @example wn8
                 */
                id: string;
                /**
                 * @description Host the table is read from, so a reader can tell whose outage they are looking at.
                 * @example static.modxvm.com
                 */
                origin: string;
                /**
                 * Format: date-time
                 * @description When the last successful read landed, or null when the table has never been read. Null is a different fact from an old date: it means nothing is stored and the rating this table feeds reads as absent rather than stale.
                 */
                fetchedAt: Date | null;
                /** @description How many vehicles that stored table carries, counted from the table itself. A table that grew is one that was really refreshed, which a timestamp on its own cannot show. */
                tanks: number | null;
            }[];
        };
        /**
         * @deprecated
         * @description Deprecated alias of `lang`, accepted while callers move. `lang` wins when both are given. Renamed because `language` elsewhere in this API asks for the language the ANSWER is written in, and this one selects which rows are in it.
         */
        deprecatedLangField: string;
        /** @description One column of a histogram, half-open: `from` included, `to` excluded. The first and last of a series collect everything outside the plotted range, so they are wider than the rest. */
        DistributionBucket: {
            from: number;
            to: number;
            count: number;
        };
        equipmentEffect: {
            attribute: string;
            /** @enum {string} */
            type: "mul" | "add";
            base: number;
            /** @description Value applied when the slot's category matches (Equipment 2.0). */
            bonus: number;
        };
        equipmentSlot: {
            /** @description The slot's category (null for a legacy universal slot). */
            category: string | null;
            /** @description True for the swappable role slot. */
            role: boolean;
            roleOptions?: string[];
        };
        /** @description Live EUR exchange rates used to display the site's own money figures (funding, infrastructure cost) in a visitor's regional currency. */
        ExchangeRates: {
            /** @description ISO 4217 code the rates are quoted against. Always EUR: every amount this API reports money in is billed and collected in euros. */
            base: string;
            /** @description ISO 4217 code to how many units of it one euro buys. Limited to the currencies the site displays, and always includes the base at 1. */
            rates: {
                [key: string]: number;
            };
            /**
             * Format: date-time
             * @description When the rates were last read from the provider, or null when no live rate is available. A null means only the base is present and amounts should be shown in euros rather than converted at a guess.
             */
            updatedAt: Date | null;
        };
        /** @description Live EUR exchange rates used to display the site's own money figures (funding, infrastructure cost) in a visitor's regional currency. */
        ExchangeRatesResponse: {
            /** @description ISO 4217 code the rates are quoted against. Always EUR: every amount this API reports money in is billed and collected in euros. */
            base: string;
            /** @description ISO 4217 code to how many units of it one euro buys. Limited to the currencies the site displays, and always includes the base at 1. */
            rates: {
                [key: string]: number;
            };
            /**
             * Format: date-time
             * @description When the rates were last read from the provider, or null when no live rate is available. A null means only the base is present and amounts should be shown in euros rather than converted at a guess.
             */
            updatedAt: Date | null;
        };
        expenseLine: {
            label: string;
            /** @description What a single charge costs. Subscriptions are prepaid, so the cumulative spend counts whole charges, never fractions of them. */
            eurPerCharge: number;
            /** @description Charges in a year: 12 monthly, 1 yearly. */
            chargesPerYear: number;
            eurAnnual: number;
            eurMonthly: number;
            /** @description UTC day it started, YYYY-MM-DD. */
            from: string;
            /** @description UTC day it stopped, or null while still billed. */
            to: string | null;
            note?: string;
        };
        FeedbackBody: {
            /**
             * @description What the feedback is about.
             * @enum {string}
             */
            topic: "bug" | "idea" | "data" | "translation" | "other";
            /**
             * @description Optional one-tap sentiment.
             * @enum {string}
             */
            sentiment?: "awful" | "bad" | "good" | "great";
            /** @description The feedback itself. */
            message: string;
            /** @description Page it was sent from, for context. */
            page?: string;
            /** @description Analytics session id, when the sender's browser captured one. */
            umamiSessionId?: string;
            /** @description Set by the Discord bot instead of a web session. Shown as an unverified handle: the endpoint is public, so this is a self-reported label rather than a trusted identity. */
            discordAuthor?: {
                id: string;
                username: string;
            };
        };
        FeedbackResponse: {
            ok: boolean;
        };
        fieldModItem: {
            key: string;
            name: string;
            image: string | null;
            effects: {
                attribute: string;
                /** @enum {string} */
                type: "mul" | "add";
                value: number;
            }[];
        };
        fieldModStep: {
            level: number;
            /** @enum {string} */
            kind: "feature" | "modification" | "pair";
            feature: {
                key: string;
                name: string;
                description: string | null;
                image: string | null;
            } | null;
            modification: components["schemas"]["fieldModItem"] | null;
            pair: {
                key: string;
                first: components["schemas"]["fieldModItem"];
                second: components["schemas"]["fieldModItem"];
            } | null;
        };
        formulaBlock: {
            kind: string;
            expression: string;
            note?: string;
        };
        /** @description Compact funding progress for the top-bar bar: how much of what has been spent since launch the community has covered. Amounts are aggregate only, and in EUR (what we are billed and what supporters pay) — convert them for display with `GET /rates`. */
        FundingSummary: {
            /** @description Share of the cumulative infrastructure spend since launch that supporters have covered, 0-100. */
            pct: number;
            /** @description Total received from supporters since launch, in EUR. */
            receivedEur: number;
            /** @description Cumulative spend since launch, in EUR. */
            goalEur: number;
        };
        /** @description Compact funding progress for the top-bar bar: how much of what has been spent since launch the community has covered. Amounts are aggregate only, and in EUR (what we are billed and what supporters pay) — convert them for display with `GET /rates`. */
        FundingSummaryResponse: {
            /** @description Share of the cumulative infrastructure spend since launch that supporters have covered, 0-100. */
            pct: number;
            /** @description Total received from supporters since launch, in EUR. */
            receivedEur: number;
            /** @description Cumulative spend since launch, in EUR. */
            goalEur: number;
        };
        GlossaryAnchorsResponse: {
            terms: components["schemas"]["GlossaryAnchorTerm"][];
            /** @description Tank specification column to the slug that defines it. */
            bySpecKey: {
                [key: string]: string;
            };
            /** @description Lowercased interface label to the slug that defines it. */
            byLabel: {
                [key: string]: string;
            };
        };
        /** @description A term as a tooltip renders it. */
        GlossaryAnchorTerm: {
            slug: string;
            term: string;
            short: string;
        };
        /** @description One block of a definition: a paragraph, a list or a formula. */
        GlossaryBlock: components["schemas"]["paragraphBlock"] | components["schemas"]["listBlock"] | components["schemas"]["formulaBlock"];
        /**
         * @description Section of the glossary a term belongs to.
         * @enum {string}
         */
        glossaryCategoryField: "vehicles" | "gunnery" | "armor" | "mobility" | "vision" | "crew" | "progression" | "economy" | "ratings" | "statistics" | "modes" | "tactics" | "slang";
        glossaryLink: {
            /**
             * @description Which page of the site the link leads to.
             * @enum {string}
             */
            target: "top-players" | "top-clans" | "tanks" | "tank-economics" | "marks-of-excellence" | "marks-of-mastery" | "tank-changes" | "maps" | "stronghold" | "advances" | "onslaught" | "rampage" | "coverage" | "docs" | "tank" | "map";
            slug?: string;
            label?: string;
        };
        GlossaryListResponse: {
            results: components["schemas"]["GlossaryTermSummary"][];
        };
        glossaryQueryOutput: {
            category?: components["schemas"]["glossaryCategoryField"];
            language?: Record<string, never>;
        };
        glossarySearchQueryOutput: {
            /** @description Search prefix. */
            q: string;
            language?: Record<string, never>;
        };
        GlossarySearchResponse: {
            results: components["schemas"]["GlossaryTermSummary"][];
        };
        glossarySegment: {
            text: string;
            slug?: string;
        };
        glossaryTermQueryOutput: {
            language?: Record<string, never>;
        };
        GlossaryTermResponse: {
            slug: string;
            term: string;
            aliases: string[];
            category: components["schemas"]["glossaryCategoryField"];
            short: string;
            body: components["schemas"]["GlossaryBlock"][];
            related: components["schemas"]["GlossaryTermSummary"][];
            links: components["schemas"]["glossaryLink"][];
        };
        /** @description A glossary term without its body. */
        GlossaryTermSummary: {
            slug: string;
            term: string;
            /** @description Other spellings the term is known and searched by. */
            aliases: string[];
            category: components["schemas"]["glossaryCategoryField"];
            /** @description One-sentence definition, complete on its own. */
            short: string;
        };
        HealthResponse: {
            /** @example ok */
            status: string;
        };
        /** @description Two-letter language code. When set, the leaderboard is filtered to players/clans whose clan declares this language (period is ignored: language boards are lifetime WNX). */
        langField: string;
        /** @description One language's population. */
        LanguageStat: {
            /** @description Two-letter language code. */
            code: string;
            /** @description Players/clans with this language among their declared ones. */
            total: number;
            /** @description Players/clans whose clan declares only this language. */
            strict: number;
        };
        lifetimeRatings: {
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr: number | null;
            wtr: number | null;
        };
        liftDragByMetricEntry: {
            lift: components["schemas"]["LiftDragRow"][];
            drag: components["schemas"]["LiftDragRow"][];
        } | null;
        /** @description A tank whose removal would move the overall rating by removalDelta (negative = it lifts the rating, positive = it drags it). */
        LiftDragRow: {
            tankId: number;
            slug: string | null;
            name: string;
            tag: string;
            type: string;
            tier: number;
            isPremium: boolean;
            battles: number;
            rating: number;
            removalDelta: number;
        };
        listBlock: {
            kind: string;
            items: components["schemas"]["glossarySegment"][][];
        };
        /** @description A tracked player currently live on Twitch, with ratings. */
        LiveStreamer: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            accountId: number;
            nickname: string;
            clanTag: string | null;
            clanColor: string | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr?: number | null;
            wtr?: number | null;
            wn730d: number | null;
            wn830d: number | null;
            wnx30d: number | null;
            twitchLogin: string;
            twitchUserName: string;
            title: string;
            viewerCount: number;
            /** @description Stream start, ISO 8601. */
            startedAt: string;
            /** @description Stream language, ISO 639-1. */
            language: string;
            thumbnailUrl: string;
            /** @description Every WoT account linked to this channel. The fields above describe the one the card shows, which is the most active of them. Absent from a snapshot published before this field existed. */
            accounts?: {
                /**
                 * @description Game server region.
                 * @enum {string}
                 */
                region: "eu" | "na" | "asia" | "cn";
                accountId: number;
            }[];
        };
        LiveStreamersResponse: {
            results: components["schemas"]["LiveStreamer"][];
        };
        /** @description One shells-and-consumables setup. `consumables` is indexed by slot, so an empty slot is null rather than a shorter list. */
        LoadoutAmmoLayout: {
            shells: components["schemas"]["LoadoutShell"][];
            consumables: (string | null)[];
        };
        /** @description The shells-and-consumables group. `active` indexes `layouts`. A vehicle only has a second layout once its owner unlocked the switch through post progression. */
        LoadoutAmmoSetups: {
            active: number;
            layouts: components["schemas"]["LoadoutAmmoLayout"][];
        };
        loadoutConsumable: {
            key: string;
            name: string;
            /** @description The consumable's in-game description, from the client localization. */
            description: string;
            image: string | null;
            /** @description Passive multiplicative effects on a characteristic (fuel, extinguisher, ...); empty for repair/first-aid kits and crew rations. */
            effects: {
                attribute: string;
                value: number;
            }[];
        };
        /** @description One crew member: their role (commander, gunner, driver, radioman, loader) and the skills they have been taught, in the order they were learned. */
        LoadoutCrewMember: {
            role: string;
            skills: string[];
        };
        LoadoutCrewSkillUsage: {
            role: string;
            skill: string;
            /** @description Players whose crew had this seat trained in it. */
            count: number;
            /** @description Battles fought with it. */
            battles: number;
            /** @description Players whose crew has this seat at all, which share is over. */
            crews: number;
            /** @description count over crews rather than over the whole sample, since crews are not all the same size. */
            share: number;
            performance: components["schemas"]["LoadoutPerformance"];
        };
        /** @description One equipment-and-directives setup. Both lists are indexed by slot, so an empty slot is null. */
        LoadoutDevicesLayout: {
            optDevices: (string | null)[];
            boosters: (string | null)[];
        };
        /** @description The equipment-and-directives group, with its own active index. It moves independently of the ammunition group, so a vehicle can be on its second ammunition setup and its first equipment setup at once. */
        LoadoutDevicesSetups: {
            active: number;
            layouts: components["schemas"]["LoadoutDevicesLayout"][];
        };
        loadoutDirective: {
            key: string;
            /** @description The equipment family (its `icon`) an equipment directive enhances; empty for crew directives. Any mounted device of that family enables it. */
            equipmentIcon: string;
            name: string;
            /** @description The directive's in-game description, from the client localization. */
            description: string;
            image: string | null;
            attribute: string;
            /** @enum {string} */
            type: "mul" | "add";
            value: number;
            /** @description A crew directive (boosts a crew skill, always mountable) rather than an equipment directive. */
            crew: boolean;
            /**
             * @description Crew directives: scales the boosted skill's effective level or its efficiency.
             * @enum {string|null}
             */
            boostKind: "level" | "efficiency" | null;
            boostValue: number;
            /** @description The boosted skill's per-level spec effects. */
            effects: {
                attribute: string;
                value: number;
            }[];
            camouflage: boolean;
            commander: boolean;
        };
        loadoutEquipment: {
            key: string;
            name: string;
            /** @description The device's in-game description, from the client localization. */
            description: string;
            /** @description The client catalogue entry that description came from, which is not always the device's own key: a grade variant carries the base device's. A reader's language resolves the blurb through this. */
            descriptionKey: string;
            image: string | null;
            /**
             * @description Acquisition grade: standard (credits), bond (improved), bounty, bountyUpgraded or experimental.
             * @enum {string}
             */
            grade: "standard" | "bond" | "bounty" | "bountyUpgraded" | "experimental";
            /** @description wot-src family icon; the directive/equipment family key. */
            icon: string;
            /** @description Equipment 2.0 categories (firepower, mobility, survivability, stealth). */
            categories: string[];
            effects: components["schemas"]["equipmentEffect"][];
        };
        LoadoutItemUsage: {
            /**
             * @description Which family the fitted item belongs to.
             * @enum {string}
             */
            kind: "equipment" | "consumable" | "directive" | "fieldMod";
            /** @description The client's own key, e.g. improvedVentilation_tier1. A field modification is keyed by the catalogue key of the side of the pair taken. */
            key: string;
            /** @description Players who ran it in at least one counted battle. */
            count: number;
            /** @description Battles it was fitted in. */
            battles: number;
            /** @description count over the sample, 0 to 1. A player who ran two setups counts under both, so a family's shares need not add up to one. */
            share: number;
            performance: components["schemas"]["LoadoutPerformance"];
        };
        /** @description A fitted module. `id` is the game's compact descriptor, which is its identity; `name` is the client's own name for it and is scoped to a nation. */
        LoadoutModule: {
            id: number;
            name: string;
        };
        /** @description How the battles behind a row went, beside the same players' usual figures in the vehicle. Present at any size: below five players a row describes the people more than the setup, which a caller should say rather than hide. Each figure is the result of the battles the setup was actually fitted in, which still says who runs it as much as what it does. */
        LoadoutPerformance: {
            /** @description Different players among the battles behind this row. */
            players: number;
            /** @description Battles behind this row. */
            battles: number;
            /** @description Battles won over battles, 0 to 1. A draw is not a win. */
            winrate: number | null;
            /** @description The same players' overall account win rate, weighted by their battles under this row, over the players a win rate is held for. The difference with winrate says how the setup plays against how good its players are in general. */
            playerWinrate: number | null;
            /** @description Damage dealt per battle. */
            avgDamage: number | null;
            /** @description Damage dealt by others on this player's spotting or tracking, per battle. */
            avgAssist: number | null;
            /** @description WN7, WN8 and WNX over these battles, with the site's own formulas and expected values. */
            rating: components["schemas"]["ratings"];
            /** @description The same players' overall account ratings, weighted by their battles under this row, over the players a rating is held for. */
            playerRating: components["schemas"]["ratings"];
        };
        LoadoutPopularSetup: {
            /**
             * @description Which family this combines: equipment and consumables, filled as a set of three, or field mods, the whole tree of choices in the tree's own order.
             * @enum {string}
             */
            kind: "equipment" | "consumable" | "directive" | "fieldMod";
            /** @description What is fitted, in the slot order most of its battles used. The same three are one setup however the slots were arranged. */
            items: string[];
            /** @description Players who ran it in at least one counted battle. */
            count: number;
            battles: number;
            share: number;
            performance: components["schemas"]["LoadoutPerformance"];
        };
        /** @description Field modifications: the level reached and the side taken of each pair. A tier XI vehicle has a skill tree instead, and carries its received steps in `tree` with `level` null and `pairs` empty. */
        LoadoutProgression: {
            level: number | null;
            pairs: {
                name: string;
                side: string;
            }[];
            tree: number[];
        };
        /** @description One kind of round and how many of them are loaded. `type` is the game's own kind (ARMOR_PIERCING, ARMOR_PIERCING_CR, HOLLOW_CHARGE, HIGH_EXPLOSIVE) and `premium` means it is bought with gold. */
        LoadoutShell: {
            id: number;
            name: string;
            type: string;
            premium: boolean;
            count: number;
        };
        loadoutSlot: {
            /** @description The item's name in the reader's language, or null for a free slot. Here so a preview box can carry a tooltip: ten unlabelled pictures say very little. It is why this endpoint is privately cached rather than shared. */
            name: string | null;
            /** @description Whether the slot is occupied. Said outright because a row carries no names to infer it from, and because a slot filled with something no catalogue here can picture must not read as an empty one. */
            filled: boolean;
            /** @description The item's picture, or null where Wargaming publishes none. */
            image: string | null;
            /** @description The grade badge drawn in the corner, which is what tells a Bounty device from an ordinary one: the picture underneath is the same. */
            overlay: string | null;
            /** @description The Equipment 2.0 categories the game dots the box with. */
            categories?: string[];
        };
        loadoutsQueryOutput: {
            /**
             * @description Which battle mode to count, random by default. Modes are never pooled: each has its own economy and its own idea of a good result, so every figure in the response belongs to the one asked for. The modes field says which ones hold anything for this vehicle.
             * @enum {string}
             */
            mode?: "random" | "onslaught" | "skirmish" | "advance";
            language?: Record<string, never>;
            /**
             * @description Count this vehicle's twins with it, false by default: the vehicles that are this one under another name, listed in the tank detail's `twins` (the Dream Chaser is the SDP wz 66 Grom). Wargaming records each id apart, so their battles are otherwise counted on their own page only. Each best player's `tankId` says which of them their row is on.
             * @enum {string}
             */
            twins?: "true" | "false";
        };
        /** @description One Maneuvers edition for a region: its frame, both boards, and what a rewarded place costs right now. */
        ManeuversBoardResponse: {
            /** @description Every edition the event has run, newest first, flagged with whether we hold its standings. */
            editions: components["schemas"]["ManeuversEditionRef"][];
            /** @description The edition served. Null when the requested one was never recorded, or when the region holds none. */
            edition: components["schemas"]["ManeuversEdition"] | null;
            /** @description Null before the edition opens, when neither board carries anybody yet. */
            standing: components["schemas"]["ManeuversStanding"] | null;
            players: components["schemas"]["ManeuversPlayerEntry"][];
            clans: components["schemas"]["ManeuversClanEntry"][];
            /** @description Rows matching the query on each board before paging: the whole board without `q` or a range, the matches with them. */
            totals: {
                players: number;
                clans: number;
            };
        };
        /** @description One clan on the Maneuvers board. */
        ManeuversClanEntry: {
            place: number;
            clanId: number;
            tag: string | null;
            name: string | null;
            /** @description The clan's brand colour. Null for a clan we have never crawled. */
            color: string | null;
            /** @description The clan's emblem URL, or empty/null when we hold none. */
            emblem: string | null;
            famePoints: number;
            /** @description Fame Points gained over the last 24 hours. Null until the edition's captures reach back a day. */
            gain24h: number | null;
            /** @description Places climbed over the last 24 hours, negative when the clan fell. Null when it held no place a day ago, or the captures do not reach back that far. */
            placeChange24h: number | null;
            victories: number;
            defeats: number;
            /** @description Leaderboard placings the clan currently holds, best rank first. Omitted when it holds none. */
            badges?: components["schemas"]["ClanRankBadge"][];
        };
        ManeuversClansMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description Whether the signed-in player is in a clan, which is what has a place here. */
            in_clan: boolean;
            /** @description The signed-in player's clan as a clan-board row, null when signed out, on another server, clanless, or the clan holds no place in this edition. */
            clan: components["schemas"]["ManeuversClanEntry"] | null;
        };
        /** @description The edition being run, and what it rewards. */
        ManeuversEdition: {
            /** @description The edition's own identifier, e.g. the autumn 2026 one. Stable for the whole edition, and what every other row is keyed by. */
            eventName: string;
            startDate: string | null;
            endDate: string | null;
            /** @description Tiers the edition is played at. */
            vehicleLevels: number[];
            /** @description How many places on the player board are rewarded with a vehicle. Set per region and changed between editions. */
            tankRewardPositions: number | null;
            /** @description How many places on the clan board are rewarded with gold from the clan treasury. */
            clanGoldPositions: number | null;
            /** @description Share of the personal board, in percent, whose places earn bonds (75 on the autumn 2026 edition). */
            accountBondsPercent: number | null;
            /** @description Share of the clan board, in percent, whose members get a bond multiplier above one (50 on the autumn 2026 edition). */
            clanBondsPercent: number | null;
        };
        /** @description One edition of the event, recorded or not. */
        ManeuversEditionRef: {
            /** @description The edition's identifier, e.g. `stronghold_event_2026_autumn`: its year and season. */
            eventName: string;
            /** @description Whether its standings were recorded. The source keeps no history, so an edition nobody captured while it ran is listed but empty. */
            available: boolean;
        };
        /** @description Both boards at one recorded instant. */
        ManeuversHistoryPoint: {
            /** @description The source's recalculation instant, in epoch seconds. */
            t: number;
            playerCount: number;
            clanCount: number;
            /** @description Fame Points held at the last vehicle-rewarded place on the player board at that instant. */
            tankCutoffPoints: number | null;
            /** @description Fame Points held at the last gold-rewarded place on the clan board at that instant. */
            clanGoldCutoffPoints: number | null;
        };
        /** @description How a Maneuvers edition's boards moved while it ran: what a rewarded place cost and how many held one, capture by capture. */
        ManeuversHistoryResponse: {
            eventName: string;
            /** @description One point per capture, oldest first. */
            points: components["schemas"]["ManeuversHistoryPoint"][];
        };
        ManeuversMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description The signed-in player as a player-board row, null when signed out, on another server, or holding no place in this edition. */
            player: components["schemas"]["ManeuversPlayerEntry"] | null;
        };
        /** @description One player on the Maneuvers board. */
        ManeuversPlayerEntry: {
            place: number;
            accountId: number;
            nickname: string | null;
            clanId: number | null;
            clanTag: string | null;
            /** @description The clan's brand colour, so the tag reads in it. Null for a clan we have never crawled. */
            clanColor: string | null;
            /** @description The ranking metric, cumulative over the edition. */
            famePoints: number;
            /** @description Fame Points gained over the last 24 hours, measured between two captures a day apart. Null until the edition's captures reach back a day. */
            gain24h: number | null;
            /** @description Places climbed over the last 24 hours, negative when the player fell. Null when they held no place a day ago, or the captures do not reach back that far. */
            placeChange24h: number | null;
            victories: number;
            defeats: number;
            isVerified: boolean;
            isSupporter: boolean;
            twitchLogin: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            onslaughtBestTier: string | null;
            onslaughtBestRank: number | null;
            onslaughtSeasons: number;
        };
        /** @description Both boards as a whole at one instant: how many hold a place, and what a rewarded place costs. */
        ManeuversStanding: {
            /** @description When the source last recomputed both boards. Not when we read them: two reads between two recomputations describe the same instant. */
            capturedAt: string;
            playerCount: number;
            clanCount: number;
            /** @description Fame Points held by the player at the last rewarded place: what it currently costs to hold a vehicle place. Null before the board is deep enough to have one. */
            tankCutoffPoints: number | null;
            /** @description Fame Points held by the clan at the last gold-rewarded place. */
            clanGoldCutoffPoints: number | null;
            topPlayerPoints: number | null;
            topClanPoints: number | null;
        };
        mapAxisAnswer: {
            axis: components["schemas"]["mapRatingAxisField"];
            value: number;
        };
        mapAxisVerdict: {
            axis: components["schemas"]["mapRatingAxisField"];
            value: number | null;
            votes: number;
        };
        /**
         * @description Top-level battle type a map belongs to.
         * @enum {string}
         */
        mapBattleTypeField: "random" | "battle_royale" | "frontline" | "onslaught" | "onslaught_night" | "grand_battle" | "clan_wars" | "waffentrager" | "last_stand" | "mapbox" | "black_signal" | "arcade" | "story_mode" | "training";
        mapBracketVerdict: {
            bracket: components["schemas"]["voterBracketField"];
            votes: number;
            overall: number | null;
            fun: number | null;
            /** @description Mean trailing-30-day battles these voters had played. Not battles on the map: Wargaming publishes no per-arena record, so what makes the slice credible is that its voters are active. */
            avgBattles: number | null;
        };
        /**
         * @description Vehicle camouflage kind the map is skinned with.
         * @enum {string}
         */
        mapCamouflageField: "summer" | "winter" | "desert";
        /** @description A change to one map property between two game versions, with the before/after values. `field` is a tracked scalar (roundLength, widthMeters, heightMeters, maxPlayersInTeam, camouflage), a mode or battle type the map gained or lost (mode:standard, battleType:onslaught), a mode's play area (playArea:comp7), a marker group (geometry:ctf:bases:team1, whose value is a JSON array of [x, z] positions in metres from the play area's bottom-left corner), or the map entering or leaving the client (presence). Either side is null when the property did not exist then. */
        MapChange: {
            field: string;
            previous: string | null;
            next: string | null;
        };
        MapChangesResponse: {
            /** @description The Common Test build the pending changes were read from, null when no test is running. */
            testVersion: string | null;
            testMaps: components["schemas"]["ChangedMap"][];
            versions: components["schemas"]["MapChangesVersion"][];
        };
        /** @description Every map a game version changed, newest version first, most-changed map first. */
        MapChangesVersion: {
            gameVersion: string;
            /** Format: date-time */
            capturedAt: Date;
            maps: components["schemas"]["ChangedMap"][];
        };
        MapDamageSlice: {
            team: number;
            vehicleClass: components["schemas"]["classField"];
            /** @description 0 for the first three minutes of battle time, 1 for three to seven, 2 past seven. */
            phase: number;
            /** @description Cells of the damage grid as row * grid + column, row 0 at the top. */
            cells: number[];
            /** @description Damage dealt from each of the cells above, summed over the battles. */
            damage: number[];
        };
        /** @description A battle map's gallery summary. */
        MapDetailResponse: {
            arenaId: string;
            slug: string;
            name: string;
            camouflage: components["schemas"]["mapCamouflageField"];
            /** @description Square side length in metres. */
            sizeMeters: number;
            modes: components["schemas"]["mapModeField"][];
            battleTypes: components["schemas"]["mapBattleTypeField"][];
            minimapUrl: string;
            /** @description Standard-mode base positions, for the gallery thumbnail. */
            bases: components["schemas"]["teamMarkers"];
            /** @description Whether random events might fire on the map mid-battle. */
            hasRandomEvents: boolean;
            /** @description Whether only the Common Test client ships this map's space, so it cannot be played on the live server yet. */
            commonTest: boolean;
            /** @description The map's variants in full, each its own arena drawn as its own view. */
            variants: components["schemas"]["mapVariantLayout"][];
            /** @description Set on a map the current client no longer ships, read from the archived clients: when it was in the game. Null for a map that can be played today. */
            retired: components["schemas"]["MapRetirement"] | null;
            description: string;
            /** @description Battle timer in seconds. */
            roundLength: number;
            maxPlayersInTeam: number;
            widthMeters: number;
            heightMeters: number;
            geometry: components["schemas"]["MapModeGeometry"][];
            /** @description The Onslaught layout the map's own arena declares, null when it has none. A night version's layout is in `variants`. */
            onslaught: components["schemas"]["MapOnslaught"] | null;
            randomEvents: components["schemas"]["MapRandomEvent"][];
            /** @description The community verdict in three numbers, so a caller that only needs a score and a count does not have to ask for two histograms, two splits and thirty review bodies. The full verdict is `GET /{region}/maps/{slug}/ratings`. */
            rating?: {
                overall: number | null;
                votes: number;
                reviewCount: number;
            };
        };
        MapGroupStats: {
            /** @description The vehicle class (heavyTank, AT-SPG...) or the tier, as a string. */
            key: string;
            stats: components["schemas"]["MapRecordStats"];
            baseline: components["schemas"]["MapRecordBaseline"];
        };
        MapHistoryResponse: {
            arenaId: string;
            slug: string;
            name: string;
            versions: components["schemas"]["MapHistoryVersion"][];
            /** @description The game version the map entered the client in, or null when it predates our version tracking (in which case it was there before the first tracked update). */
            addedVersion: string | null;
            /** Format: date-time */
            addedAt: Date | null;
            /** @description The game version that pulled the map from the client, when it is currently gone. Seasonal maps come back, so this is a state rather than an end. */
            removedVersion: string | null;
            /** Format: date-time */
            removedAt: Date | null;
            /** @description Whether the client currently ships the map. */
            present: boolean;
            /** @description Whether the map has ever been recorded. False for the arenas the client names but does not define, which have no geometry to compare and no knowable introduction. */
            tracked: boolean;
            /** @description The Common Test build these pending changes were read from. */
            testVersion: string | null;
            testChanges: components["schemas"]["MapChange"][];
            /** @description The map's minimap as the archived full clients drew it (0.6.2 to 0.9.7, and 1.15.0), one image per version that redrew it, oldest first: the minimap of a version is the newest image at or below it, while the version is at or below that image's through. */
            minimaps?: {
                version: string;
                /** @description The last game version this image is known to hold for. */
                through: string;
                url: string;
            }[];
        };
        /** @description The changes a game version made to a map, with when they were recorded. */
        MapHistoryVersion: {
            gameVersion: string;
            /** Format: date-time */
            capturedAt: Date;
            changes: components["schemas"]["MapChange"][];
        };
        /** @description One killing shot, placed where it was fired from. */
        MapKill: {
            team: number;
            vehicleClass: components["schemas"]["classField"];
            left: number;
            top: number;
            /** @description Seconds of battle time. */
            at: number;
        };
        mapMarker: {
            left: number;
            top: number;
        };
        /**
         * @description Random-battle game mode a map supports.
         * @enum {string}
         */
        mapModeField: "standard" | "encounter" | "assault" | "attack-defense";
        /** @description Base flags, team spawns and control point for one game mode. */
        MapModeGeometry: {
            mode: components["schemas"]["mapModeField"];
            label: string;
            bases: components["schemas"]["teamMarkers"];
            spawns: components["schemas"]["teamMarkers"];
            controlPoint: components["schemas"]["mapMarker"] | null;
        };
        /** @description One Onslaught (comp7) layout: minimap, reduced play area and geometry. */
        MapOnslaught: {
            /** @description The arena this layout is defined by: the map itself, or the dedicated Onslaught arena the client ships beside it. */
            arenaId: string;
            minimapUrl: string;
            widthMeters: number;
            heightMeters: number;
            spawns: components["schemas"]["teamMarkers"];
            controlPoint: components["schemas"]["mapMarker"] | null;
            pointsOfInterest: {
                marker: components["schemas"]["mapMarker"];
                /** @description What taking the point gives the team: 1 artillery strike, 2 recon, 3 illumination flare. */
                type: number;
            }[];
        };
        mapOverlay: {
            bounds: {
                bottomLeft: {
                    x: number;
                    z: number;
                };
                upperRight: {
                    x: number;
                    z: number;
                };
            };
            widthMeters: number;
            heightMeters: number;
            bases: {
                team1: components["schemas"]["marker"][];
                team2: components["schemas"]["marker"][];
            };
            spawns: {
                team1: components["schemas"]["marker"][];
                team2: components["schemas"]["marker"][];
            };
            controlPoint: components["schemas"]["marker"] | null;
            pois: {
                marker: components["schemas"]["marker"];
                type: number;
            }[];
        };
        MapPositionLayout: {
            /** @description The arena: the map, or a variant folded into it. */
            arenaId: string;
            /** @description The layout: ctf (Standard), domination (Encounter), assault, comp7. Positions are on that layout's own minimap. */
            gameplayId: string;
            /** @enum {string} */
            mode: "random" | "onslaught" | "skirmish" | "advance";
            /** @description Battles counted. */
            battles: number;
            spots: components["schemas"]["MapSpot"][];
            damage: components["schemas"]["MapDamageSlice"][];
            kills: components["schemas"]["MapKill"][];
        };
        MapPositionsResponse: {
            arenaId: string;
            /** @description Cells per side of the damage grid. */
            grid: number;
            /** @description Most battles first. */
            layouts: components["schemas"]["MapPositionLayout"][];
        };
        /** @description An event that might fire on the map mid-battle, with the minimap art of its danger area and of its aftermath. */
        MapRandomEvent: {
            id: string;
            name: string;
            /** @description Minimap overlays marking where the event strikes, as the game marks it before it happens. */
            zoneUrls: string[];
            /** @description Minimap overlays redrawing the ground the event leaves behind. */
            afterUrls: string[];
        };
        MapRateBody: {
            /** @description How good the map is, all considered. */
            overall: components["schemas"]["stars"];
            /** @description How much the voter enjoys being sent here. */
            fun: components["schemas"]["stars"];
            /** @description Do both sides start with an equal chance? */
            balance?: components["schemas"]["stars"] | null;
            /** @description Is there more than one way to play it? */
            variety?: components["schemas"]["stars"] | null;
            /** @description Does the battle move, or stall into a standoff? */
            flow?: components["schemas"]["stars"] | null;
            /** @description Does every vehicle class have a job here? */
            classFairness?: components["schemas"]["stars"] | null;
            /** @description How forgiving is it if you are still learning? */
            beginnerFriendliness?: components["schemas"]["stars"] | null;
            /** @description A written opinion, queued for moderation rather than published. Send null to withdraw one previously written; leaving the field out entirely keeps whatever is already there. Measured after whitespace is collapsed. */
            review?: string | null;
        };
        MapRateRefusedResponse: {
            /** @enum {string} */
            error: "not_eligible";
            block: components["schemas"]["ratingBlockField"] | null;
            required: number;
            battles: number | null;
        };
        MapRateResponse: {
            ok: boolean;
            /** @description What became of the written opinion. Distinguishes text newly queued from text that was already published, still pending, previously rejected, or dropped because written opinions are closed. A boolean here would have claimed 'with a moderator' about prose that was rejected weeks ago. */
            review: components["schemas"]["reviewOutcomeField"];
        };
        MapRateReviewLengthResponse: {
            /** @enum {string} */
            error: "review_length";
            min: number;
            max: number;
        };
        MapRateWithdrawResponse: {
            ok: boolean;
            removed: boolean;
        };
        /**
         * @description An axis a map is rated on.
         * @enum {string}
         */
        mapRatingAxisField: "overall" | "fun" | "balance" | "variety" | "flow" | "classFairness" | "beginnerFriendliness";
        MapRatingBoardResponse: {
            results: components["schemas"]["MapRatingRow"][];
            /** @description Votes cast across every map, for the board's header. */
            totalVotes: number;
            ratedMaps: number;
            /**
             * Format: date-time
             * @description When the rollup behind the shrunk means was last recomputed. Null before it has ever run, which is also when every shrunk mean is null.
             */
            computedAt: Date | null;
        };
        /** @description The catalogue's half of a rated map. */
        MapRatingIdentity: {
            arenaId: string;
            slug: string;
            /** @description The catalogue's English name, which is what the slug is derived from. A reader is shown Wargaming's own name in their language, resolved client-side from the arena id. */
            name: string;
            camouflage: components["schemas"]["mapCamouflageField"];
            sizeMeters: number;
            minimapUrl: string;
            /** @description Whether only the Common Test client ships this map's space, so the board can say the verdict is about something nobody can play on a live server yet. */
            commonTest: boolean;
        };
        MapRatingMeResponse: {
            signedIn: boolean;
            /** @description The server the caller votes on, read from their own account rather than from the path. Null when signed out. */
            votingRegion: ("eu" | "na" | "asia" | "cn") | null;
            eligible: boolean;
            /** @description Why the caller may not rate a map yet. Only `no_record` and `too_few_battles` are reachable here: `never_played` would need a per-arena record nobody publishes. */
            block: components["schemas"]["ratingBlockField"] | null;
            /** @description Battles on the account before it may rate a map. A weaker claim than the vehicle gate's and deliberately so, since the rotation decides where a player is sent rather than the player. */
            required: number;
            player: components["schemas"]["mapVoterProfile"] | null;
            rating: components["schemas"]["ownMapRating"] | null;
            /** @description Whether written opinions are being accepted. False closes the text field and leaves the stars working, since they need no moderation. One answer for the whole site: there is one queue and one moderator. */
            reviewsOpen: boolean;
        };
        /** @description A map's community verdict. */
        MapRatingRow: {
            identity: components["schemas"]["MapRatingIdentity"];
            votes: number;
            /** @description Published written opinions on this map. */
            reviews: number;
            /** @description Plain mean of the Overall stars, 1 to 5. */
            overall: number | null;
            fun: number | null;
            /** @description The Overall mean shrunk towards the average of every map vote. Sort on this, not on the plain mean, or the top of the board is whichever map three people rated. */
            overallBayes: number | null;
            funBayes: number | null;
            /** @description How far apart the voters sit. High marks a divisive map. */
            overallStddev: number | null;
        };
        MapRatingsResponse: {
            /** @description The client's own arena id, which is what the votes are keyed on: a renamed map keeps it, a slug does not. */
            arenaId: string;
            votes: number;
            /** @description Plain mean of the Overall stars, 1 to 5. */
            overall: number | null;
            fun: number | null;
            /** @description The Overall mean shrunk towards the average of every map vote, which is what the board ranks on so a map three people rated cannot top it. Null until the rollup cron has run. */
            overallBayes: number | null;
            funBayes: number | null;
            overallStddev: number | null;
            /** @description How far apart the voters sit. Null under ten votes, where a spread is noise rather than a disagreement. */
            consensus: components["schemas"]["ratingConsensusField"] | null;
            overallDistribution: components["schemas"]["StarBar"][];
            funDistribution: components["schemas"]["StarBar"][];
            brackets: components["schemas"]["mapBracketVerdict"][];
            regions: components["schemas"]["RegionVerdict"][];
            axes: components["schemas"]["mapAxisVerdict"][];
            /** @description How many voters filled in the optional axes, always far fewer than the headline count. */
            axisVotes: number;
            /** @description Mean trailing-30-day battles across everyone who voted: whether this average was formed by people still playing. */
            avgVoterRecentBattles: number | null;
            reviews: components["schemas"]["mapReview"][];
            /** @description Published written opinions in total. Not the length of `reviews`, which is capped. */
            reviewCount: number;
        };
        /** @description The same vehicles over every map of the mode, each weighted by its records on this map, so the difference with the row says something about the map rather than about which vehicles were sent to it. */
        MapRecordBaseline: {
            /** @description Records on the winning side over records, 0 to 1. A draw is not a win. */
            winrate: number | null;
            /** @description Damage dealt per record. */
            avgDamage: number | null;
            /** @description Damage dealt by others on this vehicle's spotting or tracking, per record. */
            avgAssist: number | null;
            avgKills: number | null;
            avgSpotted: number | null;
            /** @description Records still alive when the battle ended, over records, 0 to 1. */
            survival: number | null;
            /** @description Experience earned per record, before any bonus. */
            avgXp: number | null;
        };
        /** @description How the vehicle records behind a row went. Bots are not counted. */
        MapRecordStats: {
            /** @description Different accounts among the records. */
            players: number;
            /** @description Vehicle records: one account's part in one battle. */
            records: number;
            /** @description Records on the winning side over records, 0 to 1. A draw is not a win. */
            winrate: number | null;
            /** @description Damage dealt per record. */
            avgDamage: number | null;
            /** @description Damage dealt by others on this vehicle's spotting or tracking, per record. */
            avgAssist: number | null;
            avgKills: number | null;
            avgSpotted: number | null;
            /** @description Records still alive when the battle ended, over records, 0 to 1. */
            survival: number | null;
            /** @description Experience earned per record, before any bonus. */
            avgXp: number | null;
        };
        /** @description Map row (additional fields may be present). */
        MapResolved: {
            arena_id: string;
            slug: string;
            name: string;
            camouflage: string;
            minimap_url: string;
        };
        /** @description When a map the game no longer ships was in it. */
        MapRetirement: {
            /** @description The first game version that shipped the map (three-part, e.g. `0.7.0`). */
            firstVersion: string;
            /** @description The last game version that shipped the map. */
            lastVersion: string;
            /** @description When that last version shipped, as an ISO date: the last month the map could be played. Null when that version could not be dated. */
            lastDate: string | null;
        };
        mapReview: {
            id: number;
            nickname: string;
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            overall: number;
            fun: number;
            /** @description Lifetime battles on the author's account. */
            battles: number | null;
            /** @description Battles in the author's trailing 30 days: whether this is an opinion about the map as it is now. */
            recentBattles: number | null;
            winrate: number | null;
            bracket: components["schemas"]["voterBracketField"];
            playerWn8: number | null;
            /** @description Client version the opinion was formed under, so a reader can see it predates a rework. */
            gameVersion: string | null;
            body: string;
            /** Format: date-time */
            createdAt: Date;
        };
        MapSearchChunk: unknown;
        MapSearchResponse: {
            results: components["schemas"]["MapSearchRow"][];
        };
        /** @description Map row (additional fields may be present). */
        MapSearchRow: {
            arena_id: string;
            slug: string;
            name: string;
            camouflage: string;
            minimap_url: string;
        };
        MapsListResponse: {
            results: components["schemas"]["MapSummary"][];
        };
        /** @description The first place one vehicle held for twenty seconds within the first four minutes, and how its battle went. */
        MapSpot: {
            /** @description The spawn the vehicle left, 1 or 2. */
            team: number;
            vehicleClass: components["schemas"]["classField"];
            /** @description Minimap position, percent from the left edge. */
            left: number;
            /** @description Minimap position, percent from the top edge. */
            top: number;
            /** @description When it settled there, in seconds of battle time. */
            settledAt: number;
            /** @description Its damage over the whole battle. */
            damage: number;
            kills: number;
            survived: boolean;
            won: boolean;
        };
        mapStatisticsQueryOutput: {
            /**
             * @description Which battle mode to count, random by default. Modes are never pooled: each has its own team size, length and idea of a good result, so every figure in the response belongs to the one asked for. The modes field says which ones hold battles on this map.
             * @enum {string}
             */
            mode?: "random" | "onslaught" | "skirmish" | "advance";
            language?: Record<string, never>;
        };
        MapStatisticsResponse: {
            arenaId: string;
            /**
             * @description The battle mode every figure below was counted in.
             * @enum {string}
             */
            mode: "random" | "onslaught" | "skirmish" | "advance";
            /** @description Every mode's own battles on this map, whichever mode was asked for, so a caller can pick one that holds something. */
            modes: {
                /**
                 * @description A battle mode the map can be counted in.
                 * @enum {string}
                 */
                mode: "random" | "onslaught" | "skirmish" | "advance";
                battles: number;
            }[];
            /** @description Battles counted. The unit of the duration, the endings and the spawn balance. */
            battles: number;
            players: number;
            /** @description Vehicle records across those battles, which every class, tier and vehicle row is counted over. */
            records: number;
            /** @description Seconds. */
            avgDuration: number | null;
            finish: {
                /**
                 * @description How the battle ended: a team destroyed, a base captured, the clock run out, or anything else.
                 * @enum {string}
                 */
                reason: "extermination" | "base" | "timeout" | "other";
                battles: number;
            }[];
            /** @description Battles each team won, the game's team 1 being the one that starts at base 1. Assignment is random, so a large and lasting gap is about the map. */
            spawns: {
                team1: number;
                team2: number;
                draws: number;
            };
            classes: components["schemas"]["MapGroupStats"][];
            tiers: components["schemas"]["MapGroupStats"][];
            tanks: components["schemas"]["MapTankStats"][];
            topBattles: components["schemas"]["MapTopBattle"][];
            /**
             * Format: date-time
             * @description Newest battle counted, so a reader can see how current this is.
             */
            updatedAt: Date | null;
        };
        mapStatsRatings: {
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
        };
        /** @description A battle map's gallery summary. */
        MapSummary: {
            arenaId: string;
            slug: string;
            name: string;
            camouflage: components["schemas"]["mapCamouflageField"];
            /** @description Square side length in metres. */
            sizeMeters: number;
            modes: components["schemas"]["mapModeField"][];
            battleTypes: components["schemas"]["mapBattleTypeField"][];
            minimapUrl: string;
            /** @description Standard-mode base positions, for the gallery thumbnail. */
            bases: components["schemas"]["teamMarkers"];
            /** @description Whether random events might fire on the map mid-battle. */
            hasRandomEvents: boolean;
            /** @description Whether only the Common Test client ships this map's space, so it cannot be played on the live server yet. */
            commonTest: boolean;
            /** @description The arenas the client ships under this map's name for a mode of their own (Waffenträger, Last Stand, Story Mode, Onslaught night), each a view of this map rather than a map. */
            variants: components["schemas"]["MapVariantSummary"][];
            /** @description Set on a map the current client no longer ships, read from the archived clients: when it was in the game. Null for a map that can be played today. */
            retired: components["schemas"]["MapRetirement"] | null;
        };
        MapTankStats: {
            tankId: number;
            /** @description Null for a vehicle the catalogue does not know yet. */
            vehicle: {
                slug: string | null;
                name: string;
                shortName: string;
                tag: string;
                type: string;
                tier: number;
                nation: string;
                role: string | null;
                isPremium: boolean;
                isReward: boolean;
            } | null;
            stats: components["schemas"]["MapRecordStats"];
            /** @description WN7, WN8 and WNX over its records on this map, with the site's own formulas. */
            rating: components["schemas"]["mapStatsRatings"];
            /** @description The same vehicle's ratings over every map of the mode. */
            baselineRating: components["schemas"]["mapStatsRatings"];
        };
        /** @description One player's best battle on this map by damage dealt. One battle per player. Players who asked not to be shown are absent here while still counting towards every figure above. */
        MapTopBattle: {
            player: components["schemas"]["MapTopBattlePlayer"];
            battle: Record<string, never>;
        };
        MapTopBattlePlayer: {
            nickname: string;
            accountId: number;
            clanTag: string | null;
            clanColor: string | null;
            isVerified: boolean;
            isSupporter: boolean;
            twitchLogin: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            onslaughtBestTier: string | null;
            onslaughtBestRank: number | null;
            onslaughtSeasons: number;
        };
        /** @description One variant of a map, as the gallery reads it. */
        mapVariantLayout: {
            arenaId: string;
            battleType: components["schemas"]["mapBattleTypeField"];
            minimapUrl: string;
            /** @description Whether only the Common Test client ships this variant's space, so it cannot be played on the live server yet. */
            commonTest: boolean;
            widthMeters: number;
            heightMeters: number;
            geometry: components["schemas"]["MapModeGeometry"][];
            onslaught: components["schemas"]["MapOnslaught"] | null;
        };
        /** @description One variant of a map, as the gallery reads it. */
        MapVariantSummary: {
            arenaId: string;
            battleType: components["schemas"]["mapBattleTypeField"];
            minimapUrl: string;
            /** @description Whether only the Common Test client ships this variant's space, so it cannot be played on the live server yet. */
            commonTest: boolean;
        };
        MapVideosResponse: {
            videos: components["schemas"]["videoBattleWithTank"][];
        };
        mapVoterProfile: {
            wn8: number | null;
            /** @description Lifetime battles, which is what the gate is decided on. */
            battles: number | null;
            /** @description Battles in the trailing 30 days, which is what a published review is dated by. */
            recentBattles: number | null;
            winrate: number | null;
            bracket: components["schemas"]["voterBracketField"];
        };
        marker: {
            left: number;
            top: number;
        };
        /** @description A vehicle measured against the mark it has not earned yet: the region's combined-damage bar for that mark, the player's own combined damage over the window, and their ratio. Above 1 means the average already clears the bar. */
        MarkReachEntry: {
            tankId: number;
            slug: string | null;
            name: string;
            tier: number;
            tag: string;
            type: string;
            isPremium: boolean;
            marks: number;
            playingAt: number;
            threshold: number;
            combined: number;
            ratio: number;
            battles: number;
            /**
             * @description Which average the ratio was computed over: the last 30 days when the vehicle saw enough battles, its lifetime otherwise.
             * @enum {string}
             */
            window: "recent" | "lifetime";
        };
        MarksCoverage: {
            /** @description Accounts holding at least one three-mark gun. */
            ranked: number;
            measured: number;
            tracked: number;
            /** @description Battles an account needs before it is ranked here. */
            min_battles: number;
            /** Format: date-time */
            newest: Date | null;
            /** Format: date-time */
            oldest: Date | null;
        };
        MarksLanguageStats: {
            code: string;
            total: number;
            /** @description Accounts whose inferred set is exactly this language, with no co-dominant second one. */
            strict: number;
        };
        /** @description Marks of Excellence leaderboard row. */
        MarksSummary: {
            account_id: number;
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            battles: number;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Personal Rating, Wargaming's own account figure. */
            pr: number | null;
            /** @description World of Tanks Rating, Wargaming's own account figure. */
            wtr: number | null;
            /** @description WN7 over the last 30 days. Null for an account with no battle inside that window. */
            wn7_30d: number | null;
            /** @description WN8 over the last 30 days. Null for an account with no battle inside that window. */
            wn8_30d: number | null;
            /** @description WNX over the last 30 days. Null for an account with no battle inside that window. */
            wnx_30d: number | null;
            /** @description Battles played over the last 30 days, behind the three ratings above. */
            battles_30d: number | null;
            /** @description Guns carrying three Marks of Excellence, every tier. */
            marks3: number;
            /** @description Three-mark guns per tier, index 0 holding tier 1. Every tier column the board draws is read out of this. Shorter than the tier count when the player holds none at the top tiers. */
            marks3_by_tier: number[];
            marks2: number;
            marks1: number;
            /** @description Vehicles a mark level was read for on this account, which is the row's own denominator: three marks mean more on a garage of forty than on one of nine hundred. */
            known: number;
            /**
             * Format: date-time
             * @description The newest observation these counts were taken from. Exact when the marks were read from the portal, and an upper bound for an account seeded from stored snapshots, since the bulk pipeline carries the last known marks forward without re-reading them.
             */
            measured_at: Date;
            /** @description Languages inferred from the account's clan history, dominant first. Empty for an account we hold no history for. */
            languages: string[];
            is_verified?: boolean;
            is_supporter?: boolean;
            twitch_login?: string | null;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
        };
        /** @description How many of the player's vehicles of one tier carry no mark, one, two or three Marks of Excellence. */
        MarksTierRow: {
            tier: number;
            none: number;
            mark1: number;
            mark2: number;
            mark3: number;
            total: number;
        };
        /** @description How many of the player's vehicles of one tier carry no Mark of Mastery, 3rd, 2nd, 1st class or Ace Tanker. */
        MasteryTierRow: {
            tier: number;
            none: number;
            class3: number;
            class2: number;
            class1: number;
            ace: number;
            total: number;
        };
        /** @description A JSON-RPC 2.0 response from the MCP endpoint (carries a method-specific `result` or a JSON-RPC `error`). */
        McpResponse: {
            jsonrpc: string;
            id: (string | number) | null;
        };
        /**
         * @description Recent periods only: count only the battles fought at this tier or above (10 includes XI), so a low-tier farm cannot carry the board. Ignored on the lifetime board.
         * @enum {string}
         */
        minTierField: "6" | "8" | "10";
        /** @description What each battle mode pays, tier by tier, read from the recorded battles. */
        ModeEconomy: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /** @description How far back the battles are counted. */
            windowDays: number;
            /** @description One row per (mode, tier) holding enough records to read, highest tier first. Compare modes within a tier: a vehicle earns by its tier and the modes do not share one. */
            rows: components["schemas"]["ModeEconomyRow"][];
            /**
             * Format: date-time
             * @description When the rows were last rebuilt (hourly).
             */
            computedAt: Date | null;
        };
        /** @description What each battle mode pays, tier by tier, read from the recorded battles. */
        ModeEconomyResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /** @description How far back the battles are counted. */
            windowDays: number;
            /** @description One row per (mode, tier) holding enough records to read, highest tier first. Compare modes within a tier: a vehicle earns by its tier and the modes do not share one. */
            rows: components["schemas"]["ModeEconomyRow"][];
            /**
             * Format: date-time
             * @description When the rows were last rebuilt (hourly).
             */
            computedAt: Date | null;
        };
        /** @description What one battle mode pays at one tier. */
        ModeEconomyRow: {
            /** @description The battle mode this row was counted in: random, onslaught, skirmish or advance, else the game's own English name for the mode (Frontline, Halloween...). Open-ended: every mode that paid credits in the window has rows. */
            mode: string;
            /** @description The vehicle's tier, or 0 for an event vehicle the vehicle catalogue does not hold. */
            tier: number;
            battles: number;
            /** @description Vehicle records: one account's part in one battle, every participant of each recorded battle, bots excluded. */
            records: number;
            players: number;
            /** @description Credits the battle itself paid, per record: before the premium account, reserves, missions and every cost, so nothing about a player's account leaks into it. */
            creditsPerBattle: number;
            /** @description The same credits per minute of battle (the battle's own length). */
            creditsPerMinute: number;
            xpPerBattle: number;
            xpPerMinute: number;
            /** @description Mean battle length, in seconds. */
            avgDuration: number;
            /** @description Share of records on the winning side, 0..1. */
            winrate: number;
            /** @description Battles behind the net figures: the uploader's own economy, which only the uploader's results carry. */
            netRecords: number;
            netPlayers: number;
            /** @description What an uploader earned per battle, premium and bonuses included, before repairs, ammunition and consumables. Null with no record. */
            grossPerBattle: number | null;
            /** @description Repairs, ammunition and consumables per battle. Null with no record. */
            costsPerBattle: number | null;
            /** @description Gross minus costs: what landed in the account. A small sample of the mod's own players, carrying their habits (premium account, gold shells), so read it with netPlayers. */
            netPerBattle: number | null;
        };
        modsEntry: {
            /** @description The mod's key, the one its archive and its page are named after (`statistics`, `twitch`...). */
            key: string;
            /** @description The mod's name as the hub lists it, after "unicum.gg". */
            title: string;
            /** @description Its page on unicum.gg. */
            url: string;
            /** @description One sentence saying what it does. */
            tagline: string;
            /** @description What it does, one line per feature. */
            features: string[];
            /** @description Absolute address of its 16:9 cover, or null for a mod that has none. */
            cover: string | null;
            screenshots: components["schemas"]["modsScreenshot"][];
            /** @description Its own archive in the newest release, or null when that release carries none. */
            archive: string | null;
            hub: components["schemas"]["modsHubPage"];
        };
        modsHubPage: {
            /** @description The page's id on wgmods.net. */
            id: number;
            /** @description The page on wgmods.net. */
            url: string;
            /** @description The newest version Wargaming has approved there, or null while none is (or the hub could not be read). Usually behind `latest`: a release reaches the hub only once it has been reviewed. */
            version: string | null;
        };
        modsQueryOutput: {
            language?: Record<string, never>;
        };
        ModsResponse: {
            /** @description The newest release, e.g. `0.16.1`, or null when GitHub could not be read. */
            latest: string | null;
            /** @description The catalogue on unicum.gg, where the pack is offered first. */
            url: string;
            /** @description The mods' source code. */
            source: string;
            pack: {
                /** @description What the pack is, in one sentence. */
                intro: string;
                /** @description The pack, every mod in one install, in the newest release. */
                archive: string | null;
                hub: components["schemas"]["modsHubPage"];
            };
            /** @description Every mod offered today, in the order the mod repository ships them. A mod appears once Wargaming has approved its hub page, or shortly before when its archive is already out. */
            mods: components["schemas"]["modsEntry"][];
        };
        modsScreenshot: {
            /** @description Absolute address of the picture. */
            url: string;
            caption: string;
            width: number;
            height: number;
        };
        moduleShell: {
            type: string;
            damage: number;
            penetration: number;
        };
        moduleStats: {
            /** @enum {string} */
            kind: "gun";
            reloadTime: number;
            fireRate: number;
            aimTime: number;
            dispersion: number;
            maxAmmo: number;
            moveDownArc: number;
            moveUpArc: number;
            traverseSpeed: number;
            shells: components["schemas"]["moduleShell"][];
        } | {
            /** @enum {string} */
            kind: "turret";
            armorFront: number;
            armorSides: number;
            armorRear: number;
            hp: number;
            viewRange: number;
            traverseSpeed: number;
        } | {
            /** @enum {string} */
            kind: "engine";
            power: number;
            fireChance: number;
        } | {
            /** @enum {string} */
            kind: "chassis";
            loadLimit: number;
            traverseSpeed: number;
        } | {
            /** @enum {string} */
            kind: "radio";
            signalRange: number;
        };
        moduleTankRef: {
            tankId: number;
            slug: string;
            name: string;
            tier: number;
            type: string;
            tag: string;
        };
        /** @description How many players run the unicum.gg mod and how much it sends, across the three servers. */
        ModUsage: {
            /** @description Accounts that have ever run the mod: every account that sent a battle or a garage. Both uploads are proven by the game client's own token. */
            users: number;
            /** @description Battles the mod has sent, each counted once however many players reported it. */
            battles: number;
            /** @description Distinct accounts that sent a battle over the last 7 days. */
            activeWeek: number;
            /** @description Distinct accounts that sent a battle over the last 30 days. */
            activeMonth: number;
            /** @description Battles played on each of the last 30 UTC days, as the mod reported them. */
            battlesDaily: components["schemas"]["modUsageDay"][];
            /** @description Distinct accounts that reported a battle played on each of the last 30 UTC days. */
            uploadersDaily: components["schemas"]["modUsageDay"][];
            /** @description The same figures, server by server. */
            regions: {
                /**
                 * @description Game server region.
                 * @enum {string}
                 */
                region: "eu" | "na" | "asia" | "cn";
                users: number;
                battles: number;
                activeMonth: number;
            }[];
        };
        modUsageDay: {
            /** @description UTC day, YYYY-MM-DD. */
            day: string;
            count: number;
        };
        /** @description How many players run the unicum.gg mod and how much it sends, across the three servers. */
        ModUsageResponse: {
            /** @description Accounts that have ever run the mod: every account that sent a battle or a garage. Both uploads are proven by the game client's own token. */
            users: number;
            /** @description Battles the mod has sent, each counted once however many players reported it. */
            battles: number;
            /** @description Distinct accounts that sent a battle over the last 7 days. */
            activeWeek: number;
            /** @description Distinct accounts that sent a battle over the last 30 days. */
            activeMonth: number;
            /** @description Battles played on each of the last 30 UTC days, as the mod reported them. */
            battlesDaily: components["schemas"]["modUsageDay"][];
            /** @description Distinct accounts that reported a battle played on each of the last 30 UTC days. */
            uploadersDaily: components["schemas"]["modUsageDay"][];
            /** @description The same figures, server by server. */
            regions: {
                /**
                 * @description Game server region.
                 * @enum {string}
                 */
                region: "eu" | "na" | "asia" | "cn";
                users: number;
                battles: number;
                activeMonth: number;
            }[];
        };
        MyVideosResponse: {
            videos: components["schemas"]["videoBattleWithTank"][];
            ownedIds: number[];
        };
        /** @description Rows to skip, for paging through a board. */
        offsetField: number;
        /** @description A 1200×630 PNG stats card. */
        ogImageResponse: string;
        /** @description What the Onslaught board says about itself as a whole. */
        OnslaughtAggregates: {
            /** @description Players holding a place, which is the board's own length. */
            ranked: number;
            /** @description The rating at the last Legend position: what Legend costs. */
            legendPoints: number | null;
            /** @description The board's floor, which is Champion's threshold, since the board reaches exactly that far. */
            championPoints: number | null;
            /** @description Unix seconds of the newest capture on the board, which is the clock every activity figure is read against. Zero for a season we hold no captures of. */
            reference: number;
            /** @description Ranked players per activity bucket. */
            activity: {
                today: number;
                week: number;
                idle: number;
            };
            /** @description Ranked players per rank. */
            tiers: {
                legend: number;
                champion: number;
            };
            profiles: components["schemas"]["OnslaughtTierProfile"][];
            /** @description The rating a player enters the board at, which is Champion's threshold. */
            entryBar: number;
            /** @description Median battles the board's own players had played when they first appeared on it. */
            entryBattles: number;
            /** @description Quartiles of the season battles of everyone ranked, raw. Divided by the days the season has run to read as a pace, which is why they are published undivided: that divisor comes from the season curve, which is fetched apart from this board. */
            battleQuantiles: number[];
            /** @description Every ranked rating, descending, so a reader's own standing is counted rather than interpolated. */
            ratings: number[];
            /** @description The rating of every ranked row whose points per battle we measured, parallel to ratePerBattle. It is what lets a reader's own figure be read against the neighbourhood they are in rather than against the whole board, where the rate rises with the standings. */
            rateRatings: number[];
            /** @description The measured points per battle of those same rows, in the same order, to three decimals. */
            ratePerBattle: number[];
        };
        /** @description An Onslaught clan board row. */
        OnslaughtClanRow: {
            /** @description Place on the board's own order: most ranked players, then most Legends, then the higher average rating. */
            place: number;
            /** @description The clan behind the tag, null when the tag matches no clan we track. */
            clan_id: number | null;
            tag: string;
            color: string | null;
            name: string | null;
            emblem: string | null;
            /** @description Players of the clan on the season's board, Legends and Champions together. */
            ranked: number;
            legends: number;
            champions: number;
            /** @description Mean rating points of those players, rounded. */
            avg_rating: number;
            /** @description Battles those players fought in the mode, summed. */
            battles: number;
            /** @description Board position of the clan's best placed player. */
            best_rank: number;
            best_account_id: number;
            best_nickname: string;
            badges?: components["schemas"]["ClanRankBadge"][];
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
        };
        OnslaughtClansMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description Whether the signed-in player is in a clan, which is what has a place here. */
            in_clan: boolean;
            /** @description The signed-in player's clan as a row of the season's Onslaught clan board, null when signed out, on another server, clanless, or the clan has no ranked player this season. */
            clan: components["schemas"]["OnslaughtClanRow"] | null;
        };
        OnslaughtClansResponse: {
            season: components["schemas"]["OnslaughtSeason"] | null;
            seasons: components["schemas"]["OnslaughtSeasonRef"][];
            clans: components["schemas"]["OnslaughtClanRow"][];
            totals: {
                /** @description Every ranked player of the season. */
                ranked: number;
                /** @description Those of them who played it in a clan. */
                in_clan: number;
            };
        };
        /** @description Median overall rating of a cohort, per metric. */
        OnslaughtCohortRatings: {
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr: number | null;
            wtr: number | null;
        };
        /** @description A player who lost their place on the board this season. */
        OnslaughtDropout: {
            account_id: number;
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            /** @description The best position they reached before losing the place. */
            bestRank: number;
            /** @description Where they stood the last time we saw them on the board. */
            lastRank: number;
            lastRating: number;
            /** @description Battles played in the mode when they were last seen. */
            battles: number;
            /** @description Unix seconds of the last capture that still had them on the board. */
            lastSeenAt: number;
            is_verified?: boolean;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
            is_supporter?: boolean;
            twitch_login?: string | null;
        };
        OnslaughtHistoryResponse: {
            /** @description The season these samples belong to. */
            eventId: string;
            series: components["schemas"]["OnslaughtSeasonSeries"];
        };
        OnslaughtMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description The signed-in player as a standings row, null when signed out, on another server, or holding no place this season. */
            player: components["schemas"]["OnslaughtSummary"] | null;
            /** @description The season the place is in. */
            season_id: string | null;
            /** @description A place the player held this season and has lost since, with the best and the last position it reached. Null otherwise. */
            lost: {
                best_rank: number;
                last_rank: number;
            } | null;
        };
        /** @description How the previous Onslaught season ended. */
        OnslaughtPreviousSeason: {
            eventId: string;
            /** @description That season's codename, for the reader's own language. */
            codename: string | null;
            seasonOrdinal: string | null;
            startDate: string | null;
            endDate: string | null;
            /** @description Players holding a place when it settled, which is what the running season's count is heading towards. */
            ranked: number;
            /** @description What Legend cost at the end: the rating at the last Legend position. */
            legendPoints: number | null;
            /** @description The board's floor at the end, which is Champion's threshold. */
            championPoints: number | null;
            /** @description Median battles its Legends had played over the WHOLE season. Comparable to a finished season, not to a running one, since the field nearly triples before it settles. */
            legendBattles: number | null;
            /** @description The same for the players who ended Champion. */
            championBattles: number | null;
        };
        OnslaughtResponse: {
            season: components["schemas"]["OnslaughtSeason"] | null;
            seasons: components["schemas"]["OnslaughtSeasonRef"][];
            /** @description One page of the standings, in rank order: `limit` rows from `offset`. The default is the whole board. */
            results: components["schemas"]["OnslaughtSummary"][];
            aggregates: components["schemas"]["OnslaughtAggregates"];
            /** @description How the season before the one being served ended. Null when it is the first season we hold standings for. */
            previous: components["schemas"]["OnslaughtPreviousSeason"] | null;
            /** @description Players who held a place this season and lost it, newest first, one page of them on the same `limit` and `offset` as the standings. Recovered from our own daily fold, since the standings only carry who is ranked now. Empty for a season we hold no captures of. */
            dropouts: components["schemas"]["OnslaughtDropout"][];
            /** @description How many lost their place in all, since `dropouts` is a page of them and the board names the count on its own tab. */
            lost: number;
        };
        /** @description Onslaught season metadata. */
        OnslaughtSeason: {
            eventId: string;
            name: string;
            /** @description Season codename ('Season of the Jade Dragon'), from the client; null if unavailable. */
            codename: string | null;
            /** @description Season ordinal word ('third' for Jade), selecting its themed rank art. */
            seasonOrdinal: string | null;
            /** @description Mirror commit to build rank-art URLs from (null = live branch); pins a past season's art to when it was live. */
            assetsRef: string | null;
            startDate: string | null;
            endDate: string | null;
            /** @description True once the season has ended (standings are final). */
            ended: boolean;
            /** @description Top N ranks that are Elite tier. */
            elitePosition: number | null;
            /** @description Top N ranks that are at least Master (as far as the board reaches). */
            masterPosition: number | null;
            /** @description Unix seconds of the source's last leaderboard recompute. */
            lastRecalculationTs: number | null;
        };
        /** @description A season selector entry. */
        OnslaughtSeasonRef: {
            /** @description Stable list key. */
            key: string;
            /** @description Display label ('Season of the Jade Dragon' or 'Year of the Griffin'). */
            label: string;
            /** @description Season ordinal word ('third'), which is how the client keys its own season names. Null for a year archive. */
            ordinal: string | null;
            /** @description True when we hold standings for this season (selectable). */
            available: boolean;
            /** @description Season id to navigate to (available seasons only). */
            eventId: string | null;
        };
        /** @description An Onslaught season's board over time, as parallel columns. */
        OnslaughtSeasonSeries: {
            /** @description Instant of each sample, unix seconds, chronological and oldest first. Its length is the length of the curve. */
            t: number[];
            /** @description Players holding a place on the board at each instant. */
            ranked: number[];
            /** @description Rating points needed for Legend, as published by the game. */
            legendPoints: (number | null)[];
            /** @description Rating points sitting at the Champion position, read off the board. */
            championPoints: (number | null)[];
            topRating: (number | null)[];
            /** @description The last ranked player's rating: the price of entry. */
            minRating: (number | null)[];
            /** @description Battles summed over every ranked player. */
            battles: (number | null)[];
        };
        /** @description Onslaught leaderboard row (ranked by score). */
        OnslaughtSummary: {
            /** @description Leaderboard position (1-based), from the game source. */
            rank: number;
            account_id: number;
            /** @description Current nickname, resolved by account_id. */
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            /** @description Nickname as recorded on the leaderboard when ranked. */
            recordedNickname: string;
            recordedClanTag: string | null;
            recordedClanColor: string | null;
            /** @description Season score / rating points (the ranking metric). */
            rating: number;
            /** @description Battles played in the mode over the season. */
            battles: number;
            /** @description Days this account was seen playing, from our own capture archive. Absent for a season we hold no captures of. */
            activeDays?: number;
            /** @description Battles per day PLAYED (not per day of the season): observed battles divided by activeDays. */
            battlesPerDay?: number;
            /** @description Rating points won or lost per day played. Negative for a player who is losing ground. */
            pointsPerDay?: number;
            /** @description Rating points per observed battle. Excludes the account's entry state, which belongs to no day. */
            pointsPerBattle?: number;
            /** @description Unix seconds of the last capture where this account's battle count moved. */
            lastActiveAt?: number;
            /** @description Battles played in the mode by the time the account first appeared on the board: what qualifying cost. Absent for a season we hold no captures of, and for the few already ranked when the capture began. */
            entryBattles?: number;
            /** @description The account's overall WN7, for the board's tier summary. */
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description The account's Personal Rating, Wargaming's own figure. */
            pr?: number | null;
            /** @description The account's World of Tanks Rating, Wargaming's own figure. */
            wtr?: number | null;
            is_verified?: boolean;
            /** @description Tournaments this account was on the winning roster of, for the winner's crest. */
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
            is_supporter?: boolean;
            twitch_login?: string | null;
        };
        /** @description Who the players of one Onslaught rank are. */
        OnslaughtTierProfile: {
            /**
             * @description The rank this cohort holds.
             * @enum {string}
             */
            tier: "legend" | "champion";
            players: number;
            ratings: components["schemas"]["OnslaughtCohortRatings"];
            /** @description Median battles they had played when they first appeared on the board: the price of qualifying. */
            entryBattles: number | null;
            /** @description Median battles played over the whole season: the price of staying, which is the larger of the two. */
            seasonBattles: number | null;
            /** @description Median days they were actually seen playing. */
            daysPlayed: number | null;
        };
        ownMapRating: {
            overall: number;
            fun: number;
            axes: components["schemas"]["mapAxisAnswer"][];
            review: string | null;
            reviewStatus: components["schemas"]["tankReviewStatusField"];
            gameVersion: string | null;
            /** Format: date-time */
            updatedAt: Date;
        };
        ownMapRatingRow: {
            /** @description The client's own arena id, which is what the vote is keyed on. Resolve it against `GET /{region}/maps` for a slug and a name. */
            arenaId: string;
            overall: number;
            fun: number;
            reviewStatus: components["schemas"]["tankReviewStatusField"];
            /** Format: date-time */
            updatedAt: Date;
        };
        OwnMapRatingsResponse: {
            ratings: components["schemas"]["ownMapRatingRow"][];
        };
        ownPosition: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
        };
        ownRating: {
            overall: number;
            fun: number;
            axes: components["schemas"]["axisAnswer"][];
            review: string | null;
            reviewStatus: components["schemas"]["tankReviewStatusField"];
            /** @description Whether they asked for their name to be left off the published review. */
            anonymous: boolean;
            /** @description Their battles on the tank when the vote was last saved. */
            battles: number;
            gameVersion: string | null;
            /** Format: date-time */
            updatedAt: Date;
        };
        ownRatingRow: {
            tankId: number;
            overall: number;
            fun: number;
            /** @description Their battles on the tank when the vote was last saved. */
            battles: number;
            reviewStatus: components["schemas"]["tankReviewStatusField"];
            /** Format: date-time */
            updatedAt: Date;
        };
        OwnRatingsResponse: {
            ratings: components["schemas"]["ownRatingRow"][];
        };
        /**
         * @description Why the game refuses to let a vehicle be dressed: `locked` for one whose customization is off entirely (a mode-locked machine, or a reward vehicle that is itself a style), `factory` for one wearing a livery of its own that cannot come off (the Skorpion G, the Tiger 131). The customization filters carry none of this, so a wardrobe built from them alone offers paint on every one of them.
         * @enum {string}
         */
        paintLockField: "locked" | "factory";
        paragraphBlock: {
            kind: string;
            segments: components["schemas"]["glossarySegment"][];
        };
        /** @description One derived value per column: lifetime, 24h, 7d, 30d. */
        PeriodValues: {
            total: number | null;
            h24: number | null;
            d7: number | null;
            d30: number | null;
        };
        PlayerAchievementsResponse: {
            achievements: components["schemas"]["achievement"][];
            sections: components["schemas"]["section"][];
            earned: number;
            total: number;
        };
        /** @description Whether each band of a region's players is still playing, and how much. */
        PlayerActivity: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /**
             * @description The window every count in the payload was measured over.
             * @enum {string}
             */
            window: "24h" | "7d" | "30d";
            /** @description Battles an account needs before it counts, the same floor the distribution histograms use so the two describe one population. */
            minBattles: number;
            /** @description One series per rating metric, ascending by band, so a reader's chosen metric is served rather than one being picked for them. A band nobody in the region falls into is absent rather than present and empty. */
            metrics: {
                wn7: components["schemas"]["ActivityBand"][];
                wn8: components["schemas"]["ActivityBand"][];
                wnx: components["schemas"]["ActivityBand"][];
                pr: components["schemas"]["ActivityBand"][];
                wtr: components["schemas"]["ActivityBand"][];
            };
            /**
             * Format: date-time
             * @description When the newest row was written.
             */
            computedAt: Date | null;
        };
        /** @description Whether each band of a region's players is still playing, and how much. */
        PlayerActivityResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /**
             * @description The window every count in the payload was measured over.
             * @enum {string}
             */
            window: "24h" | "7d" | "30d";
            /** @description Battles an account needs before it counts, the same floor the distribution histograms use so the two describe one population. */
            minBattles: number;
            /** @description One series per rating metric, ascending by band, so a reader's chosen metric is served rather than one being picked for them. A band nobody in the region falls into is absent rather than present and empty. */
            metrics: {
                wn7: components["schemas"]["ActivityBand"][];
                wn8: components["schemas"]["ActivityBand"][];
                wnx: components["schemas"]["ActivityBand"][];
                pr: components["schemas"]["ActivityBand"][];
                wtr: components["schemas"]["ActivityBand"][];
            };
            /**
             * Format: date-time
             * @description When the newest row was written.
             */
            computedAt: Date | null;
        };
        /** @description One battle, as a single player's line through it. */
        PlayerBattle: {
            /** @description The game's own battle id. A string, not a number: it runs to 19 digits, past what JSON carries. */
            id: string;
            /**
             * Format: date-time
             * @description When the battle started, from the game's own clock rather than our receipt.
             */
            startedAt: Date;
            /** @description The arena's name, `45_north_america`, not its display title. */
            map: string;
            /** @description The arena's extent in metres, which is what places a replay's coordinates on the minimap. */
            mapBounds: {
                bottomLeft: {
                    x: number;
                    z: number;
                };
                upperRight: {
                    x: number;
                    z: number;
                };
            } | null;
            /** @description The minimap this battle was actually played on, resolved against the maps catalogue for this battle's own mode. Onslaught redraws most maps into a smaller play area and ships that as its own `_comp7` image, so a `comp7` battle is given that picture rather than the full-size one shipped under the arena's name, whether the arena is an Onslaught-only one or a map that also runs random battles. */
            mapImage: string | null;
            /** @description What this battle's own mode puts on the minimap: base flags, spawn points, the control point and Onslaught's capturable points, already projected into `mapBounds` as percentages of the image. Null when the arena declares nothing for this mode. */
            mapOverlay: components["schemas"]["mapOverlay"] | null;
            /** @description `ctf`, `domination`, `assault`… null when none was named. */
            gameplay: string | null;
            /** @description The game's own `bonusType`: 1 random, 43 onslaught, 20/21 skirmishes. */
            battleType: number;
            /** @description Seconds. */
            duration: number | null;
            /** @description The player's own team. */
            team: number;
            /** @description Win, loss or draw for this player; unknown when no winner was named. */
            outcome: string;
            /** @description The vehicle they brought, named. Null for one the catalogue does not carry, which is what an unreleased or withdrawn vehicle looks like. */
            tank: components["schemas"]["BattleTank"] | null;
            /** @description Every tank they fought in, when it was more than one, in the order the results listed them. Only the respawn modes (Frontline) produce one. When present, `tank` is only the first of them and `own` and `rating` cover all of them. Absent on a Frontline battle recorded before the mod reported the other tanks. */
            lineup?: components["schemas"]["BattleLineupTank"][];
            /** @description This player's own line through the battle, summed over every tank in `lineup` when there is one. */
            own: components["schemas"]["BattleVehicle"];
            /** @description What this one battle scored, keyed by metric (`wn7`, `wn8`, `wnx`). The same accumulators the lifetime figures use, fed a single battle: the ratings are defined per battle and only ever averaged. Null for a metric whose expected values do not carry this vehicle. */
            rating: {
                [key: string]: number | null;
            };
            /** @description The optional devices this account had fitted, by slot, as pictures only. A free slot is a null in place; a slot that was filled with something no catalogue here can picture is an object with a null image, which is a different thing. Absent for almost every battle: a loadout exists only where a recording of it carried one. The first life's, in a mode with respawns. Names are not here on purpose, since naming them would make this list vary by language and cost it its shared cache; the battle's own panel names everything. */
            devices?: components["schemas"]["loadoutSlot"][];
            /** @description Directives fitted, by slot, as pictures. Absent when none were, which is the usual case. */
            boosters?: components["schemas"]["loadoutSlot"][];
            /** @description Consumables carried, by slot, as pictures. */
            consumables?: components["schemas"]["loadoutSlot"][];
            /** @description The rounds loaded, as pictures, in the client's own order, each with its count. */
            shells?: components["schemas"]["playerBattleShell"][];
            /** @description The field modifications this vehicle carried, as pictures, in the tree's own order so two players on one tank can be compared position by position. Present far more often than the fitted loadout: a recording carries these for everyone who has any, about twelve of the thirty. */
            fieldMods?: components["schemas"]["loadoutSlot"][];
            /** @description Both equipment-and-directives setups, in the client's order, and which one the battle was played with. Present only when the player had unlocked a second one; `devices` and `boosters` above are always the one played. */
            deviceSetups?: components["schemas"]["playerBattleDeviceSetups"];
            /** @description Both rounds-and-consumables setups, in the client's order, and which one the battle was played with. Independent of the equipment group, as in the game. Present only when the player had a second one; `consumables` and `shells` above are always the one played. */
            ammoSetups?: components["schemas"]["playerBattleAmmoSetups"];
            /** @description Accounts the battle named, bots excluded. */
            players: number;
            /** @description How many clients reported this battle. Two means two of our players were in it. */
            reporters: number;
            /** @description What the battle earned this player, present only when it was this account's own client that reported it. The results carry an economy for the reporting client alone, so a battle somebody else uploaded has none for them at any price. */
            personal: components["schemas"]["BattleEconomy"] | null;
        };
        playerBattleAmmoSetups: {
            /** @description Index into `layouts` of the setup the battle was played with. */
            active: number;
            layouts: {
                consumables: components["schemas"]["loadoutSlot"][];
                shells: components["schemas"]["playerBattleShell"][];
            }[];
        };
        playerBattleDeviceSetups: {
            /** @description Index into `layouts` of the setup the battle was played with. */
            active: number;
            layouts: {
                devices: components["schemas"]["loadoutSlot"][];
                boosters: components["schemas"]["loadoutSlot"][];
            }[];
        };
        /** @description Somebody this player keeps meeting in battle. */
        PlayerBattleEncounter: {
            accountId: number;
            nickname: string;
            clanTag: string | null;
            clanColor: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            isVerified?: boolean;
            isSupporter?: boolean;
            twitchLogin?: string | null;
            onslaughtBestTier?: string | null;
            onslaughtBestRank?: number | null;
            onslaughtSeasons?: number;
            /** @description Battles the two were in, on the side the list is about. */
            battles: number;
            /** @description Of those, the ones this player's team won: the record together beside an ally, the record against them across from an opponent. */
            wins: number;
            /** @description The wins this player would have taken from those same battles at their own win rate in each battle's mode, over the same filter. wins minus expected is the difference the other player made, net of which modes the two play together. */
            expected: number;
            /**
             * Format: date-time
             * @description The most recent of those battles.
             */
            lastAt: Date;
        };
        PlayerBattleEncountersResponse: {
            accountId: number;
            nickname: string;
            /** @description Who this player has been on the same team as most often, at least twice, most battles first. */
            allies: components["schemas"]["PlayerBattleEncounter"][];
            /** @description Who this player has faced most often, at least twice, most battles first. */
            opponents: components["schemas"]["PlayerBattleEncounter"][];
        };
        /** @description What the battles list can be filtered to, counted over every battle we hold for the account rather than over the filtered page. */
        PlayerBattleFacets: {
            /** @description Modes by the game's own `bonusType`, most played first. */
            modes: {
                value: number;
                count: number;
            }[];
            /** @description Vehicles this account brought, most played first. */
            tanks: {
                value: {
                    id: number;
                    name: string;
                    shortName: string;
                    tier: number;
                };
                count: number;
            }[];
            /** @description Arenas by the game's own id, most played first. */
            maps: {
                value: string;
                count: number;
            }[];
            /** @description Wins, losses and draws, in that order. */
            results: {
                value: string;
                count: number;
            }[];
        };
        playerBattleShell: {
            /** @description AP, APCR, HEAT or HE, in the reader's language. */
            name: string;
            image: string | null;
            /** @description Rounds of this kind loaded. A kind carried at zero is listed with 0. */
            count: number;
            /** @description Bought with gold. */
            premium: boolean;
        };
        /** @description A player's most recent battles, as the clients that played them reported. */
        PlayerBattlesResponse: {
            accountId: number;
            /** @description The nickname this account carries now, which may differ from the one asked for. */
            nickname: string;
            /** @description Newest first. */
            battles: components["schemas"]["PlayerBattle"][];
            /** @description How many battles match the filters across every page, which is what was shared rather than everything they played. */
            total: number;
            /** @description Present when `facets=true` was asked for. */
            facets?: components["schemas"]["PlayerBattleFacets"];
            /** @description The player keeps their battle list to themselves. Anyone else then gets an empty list and a zero total; the player, signed in, gets their own battles as usual. */
            hidden?: boolean;
        };
        PlayerBoardsResponse: {
            /** @description Null when the player is not within the tanks board's published top 1,000. */
            tanks: components["schemas"]["PlayerBoardsTanksRank"] | null;
            /** @description Null when the player streams no channel we track. */
            streamer: components["schemas"]["PlayerBoardsStreamerRank"] | null;
        };
        PlayerBoardsStreamerRank: {
            /** @description 1-based place by followers, ties sharing one. */
            rank: number;
            /** @description How many channels the region's streamers board holds. */
            ranked: number;
            followers: number;
        };
        PlayerBoardsTanksRank: {
            /** @description 1-based place, ties sharing one. */
            rank: number;
            /** @description How many accounts the board ranks. */
            ranked: number;
            /** @description Tanks the player has played. */
            tanks: number;
        };
        /** @description A player's current clan, from cached data only (no live Wargaming call). `clan` is null when the player is not in a clan or is not yet cached. */
        PlayerClan: {
            clan: components["schemas"]["PlayerClanTag"] | null;
        };
        /** @description Current and past clan memberships. */
        PlayerClanHistory: {
            currentStint: components["schemas"]["ClanStint"] | null;
            pastStints: components["schemas"]["ClanStint"][];
            totalClans: number;
            timeInClansSeconds: number;
        };
        /** @description A player's current clan, from cached data only (no live Wargaming call). `clan` is null when the player is not in a clan or is not yet cached. */
        PlayerClanResponse: {
            clan: components["schemas"]["PlayerClanTag"] | null;
        };
        /** @description A player's current clan: tag, name and display color. */
        PlayerClanTag: {
            tag: string;
            name: string;
            /** @description Clan display color as a hex string. */
            color: string;
        };
        /** @description How much of a realm's player base has actually been read. Taken off the materialized coverage row and never recomputed, so it is cheap enough to sit in the chrome of every page. */
        PlayerCoverageResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /** @description Accounts we hold on this realm. Null while nothing has been measured yet. */
            held: number | null;
            /** @description Of those, how many hold a career record (a battle count). Null while nothing has been measured yet, never zero: nothing measured is not a measurement of none. */
            withCareer: number | null;
            /** @description Whether this realm's player base is still on its first pass. Declared rather than inferred from the figures, since a realm reads at its own cadence and a thin share only means something beside that declaration. */
            firstPass: boolean;
        };
        /** @description Per-tank-breakdown derivations: average tier, assistance damages, WN7/WN8/WNX and the vehicles played per column. */
        PlayerDerivedStats: {
            tier: components["schemas"]["PeriodValues"];
            trackDamage: components["schemas"]["PeriodValues"];
            spottingDamage: components["schemas"]["PeriodValues"];
            assistingDamage: components["schemas"]["PeriodValues"];
            combinedDamage: components["schemas"]["PeriodValues"];
            wn7: components["schemas"]["PeriodValues"];
            wn8: components["schemas"]["PeriodValues"];
            wnx: components["schemas"]["PeriodValues"];
            vehicles?: components["schemas"]["PeriodValues"];
        };
        PlayerDetailResponse: {
            player: {
                accountId: number;
                nickname: string;
                /** Format: date-time */
                createdAt: Date;
                /** Format: date-time */
                lastBattleAt: Date | null;
                /**
                 * Format: date-time
                 * @description When the player last left the game, as Wargaming reports it (logout_at), as of our last read of the account. Null until a read has recorded it.
                 */
                logoutAt?: Date | null;
                /** Format: date-time */
                updatedAt: Date;
            };
            /** @description Previous nicknames of this account, newest first. Empty until a rename is observed (WG exposes no historical names). */
            nameHistory: {
                nickname: string;
                /** Format: date-time */
                recordedAt: Date;
            }[];
            isSupporter: boolean;
            /** @description Whether the account's owner boosts the unicum.gg Discord server, with their Discord account linked on the site. */
            isBooster?: boolean;
            /** @description Languages the player chose to add in their settings, beside the ones inferred from their clan history. */
            spokenLanguages?: string[];
            isVerified: boolean;
            twitchLogin: string | null;
            /** @description How many Wargaming tournaments this account was on the winning roster of. Counts only tournaments that decided an overall winner: a draw played as parallel groups crowns a winner per group and none overall. */
            tournamentWins: number;
            /** @description How many of those wins came at an event Wargaming flags as featured, which is what separates a branded championship from a nightly gold ladder. */
            tournamentFeaturedWins: number;
            /** @description The win worth naming: a featured event when there is one, else the most recent. Null when the account has never won. */
            tournamentBestTitle: string | null;
            /** @description The best Onslaught rank this account has ever held: legend, champion, or null for an account that has never been on the ranked board. A record rather than a current standing: a rating falling back under the entry bar takes the place, not the fact that it was held. */
            onslaughtBestTier: string | null;
            /** @description The best leaderboard position held, across every season captured. Null when the account has never been ranked. */
            onslaughtBestRank: number | null;
            /** @description How many distinct Onslaught seasons this account was ranked in. Zero for an account that never was. */
            onslaughtSeasons: number;
            current: components["schemas"]["PlayerStats"];
            periods: {
                h24: components["schemas"]["PlayerPeriodStats"] | null;
                d7: components["schemas"]["PlayerPeriodStats"] | null;
                d30: components["schemas"]["PlayerPeriodStats"] | null;
            };
            derived: components["schemas"]["PlayerDerivedStats"];
            tankCount: number;
            achievementCount: number;
            tournamentCount: number;
            /** @description Maneuvers editions this account held a place on. Absent from a payload cached before the field existed. */
            maneuversEditions?: number;
            /** @description Battles shared through the unicum.gg mod that this account fought. Absent from a payload cached before the field existed, and when the player keeps their battles private. */
            battleCount?: number;
            /** @description The player keeps their battle list to themselves: the battles endpoint answers them alone, and `battleCount` is withheld. */
            battlesHidden?: boolean;
            /** @description What this garage would cost to rebuild at the official store, in the region's store currency: every non-reward tank's gold price, or its research XP and credit price converted through gold. Reward tanks are excluded: the shop never prices them, since they are issued through Wargaming's own events (auctions and paid Battle Pass tiers among others) at whatever it asks each time rather than at a published price. Null for a region with no store pricing table. `breakdown` is how that total is reached, in three lines that sum to it exactly, each carrying the raw game currency behind it. `verifiedAt` is when the account's own owner last confirmed their garage by signing in with Wargaming.net ID, and it is what separates a figure from an estimate: null means this prices every vehicle the account has ever DRIVEN, because `in_garage` is null for any caller but the account itself, so vehicles sold years ago are still counted and vehicles bought and never driven are missing entirely. */
            valuation: {
                account: {
                    amount: number;
                    currency: string;
                    verifiedAt?: string | null;
                    breakdown?: {
                        gold: number;
                        research: components["schemas"]["rebuildLine"];
                        credits: components["schemas"]["rebuildLine"];
                        premiums: components["schemas"]["rebuildLine"];
                    };
                } | null;
            };
            liftDrag: {
                wn7: components["schemas"]["liftDragByMetricEntry"];
                wn8: components["schemas"]["liftDragByMetricEntry"];
                wnx: components["schemas"]["liftDragByMetricEntry"];
            };
            markProgress?: components["schemas"]["PlayerMarkProgress"];
            ratingHistory: components["schemas"]["RatingHistoryPoint"][];
            clanHistory: components["schemas"]["PlayerClanHistory"];
            /** @description Per-mode records. The first eight are live modes read from the snapshot series, so they carry 24h/7d/30d periods. The last five are modes nobody can play any more (Clan Battles, Tank Company, Team Battles, Permanent Teams and Historical Battles): their totals are finished, so their periods are always null, and the whole entry is null for an account that never played the mode. */
            strongholds: {
                skirmish: components["schemas"]["StrongholdMode"];
                fortified: components["schemas"]["StrongholdMode"];
                epic: components["schemas"]["StrongholdMode"];
                ranked: components["schemas"]["StrongholdMode"];
                fallout: components["schemas"]["StrongholdMode"];
                cwAbsolute: components["schemas"]["StrongholdMode"];
                cwChampion: components["schemas"]["StrongholdMode"];
                cwMiddle: components["schemas"]["StrongholdMode"];
                clan: components["schemas"]["StrongholdMode"] | null;
                company: components["schemas"]["StrongholdMode"] | null;
                team: components["schemas"]["StrongholdMode"] | null;
                regularTeam: components["schemas"]["StrongholdMode"] | null;
                historical: components["schemas"]["StrongholdMode"] | null;
            };
        };
        /** @description How a region's players and battles are distributed. */
        PlayerDistribution: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /** @description Battles an account needs before it counts towards the histograms. */
            minBattles: number;
            /** @description Accounts that met the threshold. */
            players: number;
            winrate: components["schemas"]["DistributionBucket"][];
            /** @description One histogram per rating metric, so a reader's chosen metric is served rather than one being picked for them. */
            ratings: {
                wn7: components["schemas"]["DistributionBucket"][];
                wn8: components["schemas"]["DistributionBucket"][];
                wnx: components["schemas"]["DistributionBucket"][];
                pr: components["schemas"]["DistributionBucket"][];
                wtr: components["schemas"]["DistributionBucket"][];
            };
            /** @description Null until the first pass that computes it. */
            recent: components["schemas"]["RecentDistribution"] | null;
            byTier: components["schemas"]["TierShare"][];
            byType: components["schemas"]["TypeShare"][];
            /**
             * Format: date-time
             * @description When the aggregate was last recomputed. It is materialised hourly rather than read live, since the histograms are a full scan of the region's players.
             */
            computedAt: Date | null;
        };
        /** @description How a region's players and battles are distributed. */
        PlayerDistributionResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /** @description Battles an account needs before it counts towards the histograms. */
            minBattles: number;
            /** @description Accounts that met the threshold. */
            players: number;
            winrate: components["schemas"]["DistributionBucket"][];
            /** @description One histogram per rating metric, so a reader's chosen metric is served rather than one being picked for them. */
            ratings: {
                wn7: components["schemas"]["DistributionBucket"][];
                wn8: components["schemas"]["DistributionBucket"][];
                wnx: components["schemas"]["DistributionBucket"][];
                pr: components["schemas"]["DistributionBucket"][];
                wtr: components["schemas"]["DistributionBucket"][];
            };
            /** @description Null until the first pass that computes it. */
            recent: components["schemas"]["RecentDistribution"] | null;
            byTier: components["schemas"]["TierShare"][];
            byType: components["schemas"]["TypeShare"][];
            /**
             * Format: date-time
             * @description When the aggregate was last recomputed. It is materialised hourly rather than read live, since the histograms are a full scan of the region's players.
             */
            computedAt: Date | null;
        };
        /** @description Two-letter language code. When set, the leaderboard is filtered to players whose clan history infers this language, over the requested period like the unfiltered board. */
        playerLangField: string;
        PlayerLanguagesResponse: {
            results: components["schemas"]["LanguageStat"][];
        };
        /** @description The player's row on the newest edition (fields as on `PlayerManeuversEdition`), with the day's move. */
        PlayerManeuversCurrent: {
            eventName: string;
            startDate: string | null;
            endDate: string | null;
            place: number;
            famePoints: number;
            ranked: number | null;
            rewardPositions: number | null;
            clanId: number | null;
            clanTag: string | null;
            /** @description Fame Points gained over the last 24 hours. Null until the edition's captures reach back a day. */
            gain24h: number | null;
            /** @description Places climbed over the last 24 hours, negative when the player fell. Null when they held no place a day ago. */
            placeChange24h: number | null;
            /** @description Their clan's place on the same edition's clan board, which sets their bond multiplier, badges and medal. Null when it holds none. */
            clanPlace: number | null;
            /** @description How many clans hold a place on that board. */
            clansRanked: number | null;
            /** @description Share of the personal board, in percent, whose places earn bonds. */
            accountBondsPercent: number | null;
            /** @description Share of the clan board, in percent, whose members get a bond multiplier above one. */
            clanBondsPercent: number | null;
        };
        /** @description Where the player stood on one edition's board. */
        PlayerManeuversEdition: {
            /** @description The edition's identifier, e.g. `stronghold_event_2026_autumn`. */
            eventName: string;
            startDate: string | null;
            endDate: string | null;
            /** @description The player's place: the live one on the edition being played, the last recorded on one that ended. */
            place: number;
            famePoints: number;
            /** @description How many players held a place on the board at its last capture. */
            ranked: number | null;
            /** @description How many places win the vehicle on this edition and server, so `place <= rewardPositions` is a vehicle. */
            rewardPositions: number | null;
            clanId: number | null;
            clanTag: string | null;
        };
        /** @description The newest edition recorded on the server. */
        PlayerManeuversLatest: {
            eventName: string;
            startDate: string | null;
            endDate: string | null;
        };
        /** @description One recorded move of the player through the edition. */
        PlayerManeuversPoint: {
            /** @description Capture instant, epoch seconds. */
            t: number;
            place: number;
            famePoints: number;
        };
        /** @description A player's Maneuvers record, from our own capture of the event's boards. */
        PlayerManeuversResponse: {
            accountId: number;
            nickname: string;
            /** @description The newest edition on the server, whether or not the player is on it. Null when none was ever recorded. */
            latest: components["schemas"]["PlayerManeuversLatest"] | null;
            /** @description Null when the player holds no place on the newest edition. */
            current: components["schemas"]["PlayerManeuversCurrent"] | null;
            /** @description The player's climb through the newest edition, oldest first: one point per capture that moved them, so a gap means they did not move. */
            history: components["schemas"]["PlayerManeuversPoint"][];
            /** @description Every edition the player held a place on, newest first. */
            editions: components["schemas"]["PlayerManeuversEdition"][];
        };
        /** @description Marks of Excellence and Marks of Mastery across the garage, by tier, plus the vehicles closest to their next mark. */
        PlayerMarkProgress: {
            garage: number;
            marks: {
                total: {
                    mark1: number;
                    mark2: number;
                    mark3: number;
                };
                byTier: components["schemas"]["MarksTierRow"][];
                known: number;
            };
            mastery: {
                total: {
                    class3: number;
                    class2: number;
                    class1: number;
                    ace: number;
                };
                byTier: components["schemas"]["MasteryTierRow"][];
            };
            reach: components["schemas"]["MarkReachEntry"][];
        };
        PlayerMarksMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description The signed-in player as a board row, null when signed out, on another server, or not on this board. */
            player: components["schemas"]["MarksSummary"] | null;
        };
        PlayerMarksResponse: {
            results: components["schemas"]["MarksSummary"][];
            tiers: number[];
            languages: components["schemas"]["MarksLanguageStats"][];
            coverage: components["schemas"]["MarksCoverage"];
        };
        /** @description What each battle mode paid one player, tier by tier. */
        PlayerModeEconomy: {
            accountId: number;
            nickname: string;
            /** @description How far back the battles are counted. */
            windowDays: number;
            /** @description One row per (mode, tier) the player has uploaded battles in, highest tier first. Empty when they have uploaded none. */
            rows: components["schemas"]["PlayerModeEconomyRow"][];
            /** @description The player keeps their battle list to themselves, and this with it. Anyone else then gets no rows; the player, signed in, gets their own as usual. */
            hidden?: boolean;
        };
        /** @description What each battle mode paid one player, tier by tier. */
        PlayerModeEconomyResponse: {
            accountId: number;
            nickname: string;
            /** @description How far back the battles are counted. */
            windowDays: number;
            /** @description One row per (mode, tier) the player has uploaded battles in, highest tier first. Empty when they have uploaded none. */
            rows: components["schemas"]["PlayerModeEconomyRow"][];
            /** @description The player keeps their battle list to themselves, and this with it. Anyone else then gets no rows; the player, signed in, gets their own as usual. */
            hidden?: boolean;
        };
        /** @description What one battle mode paid this player at one tier. */
        PlayerModeEconomyRow: {
            /** @description The game's bonusType this row is named after. Every mode the player was paid in counts, events included; variants the game names alike (the Random Battle economies) are folded into one row. */
            battleType: number;
            /** @description The vehicle's tier, or 0 for an event vehicle the vehicle catalogue does not hold. */
            tier: number;
            battles: number;
            /** @description Share of those battles won, 0..1. */
            winrate: number;
            /** @description Mean battle length, in seconds. */
            avgDuration: number;
            /** @description Mean time the player stayed alive, in seconds (the battle's length when they survived). */
            avgLifetime: number;
            /** @description Credits earned per battle, premium account and bonuses included, before repairs, ammunition and consumables. */
            grossPerBattle: number;
            repairPerBattle: number;
            /** @description The credits spent on ammunition per battle. Gold spent on shells is not in it. */
            ammoPerBattle: number;
            suppliesPerBattle: number;
            /** @description Gross less repairs, ammunition and consumables: what landed in the account. */
            netPerBattle: number;
            /** @description The same per minute of battle (the battle's own length): the pace for a player who sees every battle out. */
            netPerMinute: number;
            /** @description The same per minute alive: the pace for a player who leaves for the next battle once destroyed. */
            netPerMinuteAlive: number;
            /** @description Share of those battles played with a premium account, 0..1. */
            premiumShare: number;
        };
        /** @description One period column of a mode tab of the profile, over a window the caller chose. */
        PlayerModeStatWindow: {
            accountId: number;
            /**
             * @description The mode the column reads.
             * @enum {string}
             */
            mode: "skirmish" | "fortified" | "epic" | "ranked" | "fallout" | "cwAbsolute" | "cwChampion" | "cwMiddle";
            window: {
                /**
                 * @description What the window counts: days from now, or the player's last battles in the mode.
                 * @enum {string}
                 */
                unit: "days" | "battles";
                value: number;
            };
            /** @description Null when the player has no battle in the mode, or no snapshot carrying its counters. */
            stats: components["schemas"]["StrongholdStats"] | null;
            /**
             * Format: date-time
             * @description The instant the window was read back from. These modes are read off the account, which Wargaming refreshes when the player logs out, so a battle window starts on a session boundary and can hold more than asked: read `stats.battles` for the real count.
             */
            from: Date | null;
            /** @description The window reaches further back than our history of the mode on this account, so it covers everything since `from`. */
            truncated: boolean;
        };
        /** @description One period column of a mode tab of the profile, over a window the caller chose. */
        PlayerModeStatWindowResponse: {
            accountId: number;
            /**
             * @description The mode the column reads.
             * @enum {string}
             */
            mode: "skirmish" | "fortified" | "epic" | "ranked" | "fallout" | "cwAbsolute" | "cwChampion" | "cwMiddle";
            window: {
                /**
                 * @description What the window counts: days from now, or the player's last battles in the mode.
                 * @enum {string}
                 */
                unit: "days" | "battles";
                value: number;
            };
            /** @description Null when the player has no battle in the mode, or no snapshot carrying its counters. */
            stats: components["schemas"]["StrongholdStats"] | null;
            /**
             * Format: date-time
             * @description The instant the window was read back from. These modes are read off the account, which Wargaming refreshes when the player logs out, so a battle window starts on a session boundary and can hold more than asked: read `stats.battles` for the real count.
             */
            from: Date | null;
            /** @description The window reaches further back than our history of the mode on this account, so it covers everything since `from`. */
            truncated: boolean;
        };
        /** @description A player's standing at one instant. */
        PlayerOnslaughtPoint: {
            /** @description Instant of the sample, unix seconds. */
            t: number;
            rank: number;
            rating: number;
            battles: number;
        };
        PlayerOnslaughtResponse: {
            account_id: number;
            nickname: string;
            /** @description Every season this player ranked in, newest first. Empty when they have never reached Champion, which is the common case. */
            standings: components["schemas"]["PlayerOnslaughtStanding"][];
            /** @description Unix seconds of the source's last board recompute, so a reader can tell how fresh the standings are. */
            lastRecalculationTs: number | null;
            /** @description The player's climb through the most recent season they ranked in, oldest first. */
            history: components["schemas"]["PlayerOnslaughtPoint"][];
        };
        /** @description A player's placing in one Onslaught season. */
        PlayerOnslaughtStanding: {
            eventId: string;
            /** @description Season codename ('Season of the Azure Phoenix'). */
            codename: string | null;
            /** @description Season ordinal word, selecting its themed rank art. */
            seasonOrdinal: string | null;
            /** @description Mirror commit to build rank-art URLs from (null = live branch); pins a past season's art to when it was live. */
            assetsRef: string | null;
            /** @description True once the season is over (the placing is final). */
            ended: boolean;
            startDate: string | null;
            endDate: string | null;
            /** @description Leaderboard position (1-based). */
            rank: number;
            /** @description Season rating points. */
            rating: number;
            battles: number;
            /** @description Top N ranks that are Legend, for reading the rank off. */
            elitePosition: number | null;
            /** @description Top N ranks that are at least Champion. */
            masterPosition: number | null;
            /** @description True when the player held a place in this season and no longer does. The rank, rating and battles above are then the last state we saw, not a standing they still hold. */
            lost?: boolean;
            /** @description The best position they reached in the season, from our own capture archive. */
            bestRank?: number;
            /** @description Unix seconds of the last capture that still had them on the board. Only on a place they have lost. */
            lastSeenAt?: number;
        };
        /** @description Random-battles counters over a window, summed from the per-vehicle diffs, which Wargaming updates after every battle while the account totals wait for the player to log out. A counter is null when a vehicle played in the window has no stored value for it at the window's start. globalRating and wtr are the change in the account's own figures, null when no account snapshot is that old. */
        PlayerPeriodStats: {
            battles: number;
            wins: number;
            losses: number | null;
            draws: number | null;
            survivedBattles: number | null;
            frags: number;
            damageDealt: number;
            xp: number;
            spotted: number;
            capturePoints: number | null;
            droppedCapturePoints: number;
            hits: number | null;
            shots: number | null;
            globalRating: number | null;
            wtr: number | null;
        };
        /** @description Inputs for a side-by-side player comparison: each player's row, latest snapshot and raw per-tank stats, plus the vehicle catalogue and WN8/WNX expected-value tables. */
        PlayersCompare: {
            slots: components["schemas"]["compareSlot"][];
            /** @description Vehicle catalogue keyed by tank id. */
            encyclopedia: {
                [key: string]: string;
            };
            /** @description WN8 expected values keyed by tank id. */
            wn8Expected: {
                [key: string]: string;
            };
            /** @description WNX expected values keyed by tank id. */
            wnxExpected: {
                [key: string]: string;
            };
            /** @description Precomputed WN8 fallback (per tier+type average) for owned tanks missing from the expected table, keyed by `tier-type`. */
            wn8Fallback: {
                [key: string]: string;
            };
        };
        /** @description Inputs for a side-by-side player comparison: each player's row, latest snapshot and raw per-tank stats, plus the vehicle catalogue and WN8/WNX expected-value tables. */
        PlayersCompareResponse: {
            slots: components["schemas"]["compareSlot"][];
            /** @description Vehicle catalogue keyed by tank id. */
            encyclopedia: {
                [key: string]: string;
            };
            /** @description WN8 expected values keyed by tank id. */
            wn8Expected: {
                [key: string]: string;
            };
            /** @description WNX expected values keyed by tank id. */
            wnxExpected: {
                [key: string]: string;
            };
            /** @description Precomputed WN8 fallback (per tier+type average) for owned tanks missing from the expected table, keyed by `tier-type`. */
            wn8Fallback: {
                [key: string]: string;
            };
        };
        PlayerSearchChunk: unknown;
        /** @description A player search hit: account id, nickname and clan (if any). */
        PlayerSearchHit: {
            account_id: number;
            nickname: string;
            /** @description The player's clan tag and color, when tracked. */
            clan: {
                tag: string;
                color: string;
            } | null;
            is_verified?: boolean;
            /** @description Tournaments this account was on the winning roster of, for the winner's crest. */
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
            is_supporter?: boolean;
            twitch_login?: string | null;
        };
        PlayerSearchResponse: {
            results: components["schemas"]["PlayerSearchHit"][];
        };
        /** @description One bucket of play: what an account did over that day, week or month. */
        PlayerSession: {
            /** @description ISO date of the bucket's first day. */
            period: string;
            /** @description Distinct vehicles taken into battle. */
            tanks: number;
            avgTier: number | null;
            vehicles: components["schemas"]["SessionVehicle"][];
            battles: number;
            /** @description Ratio in 0..1, not a percentage. */
            winrate: number;
            avgDamage: number;
            avgFrags: number;
            avgSpotted: number;
            avgDefense: number;
            avgAssist: number;
            avgXp: number | null;
            survivalRate: number | null;
            /** @description Frags over deaths. Null when nothing died. */
            kd: number | null;
            /** @description Damage dealt over damage taken. Null on sessions whose snapshots predate that counter. */
            damageRatio: number | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
        };
        /** @description One player's play sessions, newest first. */
        PlayerSessions: {
            granularity: string;
            sessions: components["schemas"]["PlayerSession"][];
        };
        /** @description One player's play sessions, newest first. */
        PlayerSessionsResponse: {
            granularity: string;
            sessions: components["schemas"]["PlayerSession"][];
        };
        /** @description A player's Skirmishes split by tier, rebuilt from their per-vehicle records. */
        PlayerSkirmishResponse: {
            accountId: number;
            nickname: string;
            /** @description One entry per tier played, in tier order, the older formats last. Empty for a player who never fought a skirmish. */
            tiers: components["schemas"]["PlayerSkirmishTier"][];
        };
        /** @description The player's Skirmishes at one tier. */
        PlayerSkirmishTier: {
            /** @description The tier the skirmishes were fought at (6, 8, 10 or 11). Null for the battles on vehicles of any other tier, from the years when a skirmish capped the tier (I-VI, I-VIII, I-X) instead of fixing it. */
            tier: number | null;
            /** @description How many of the player's vehicles carry these battles. */
            vehicles: number;
            stats: components["schemas"]["PlayerSkirmishTierStats"];
            periods: components["schemas"]["PlayerSkirmishTierPeriods"];
        };
        /** @description What the tier gained over the last 24 hours, 7 days and 30 days. Null where our per-tier history does not reach back that far yet: it began in November 2026 and cannot be reconstructed before it. */
        PlayerSkirmishTierPeriods: {
            h24: components["schemas"]["PlayerSkirmishTierStats"] | null;
            d7: components["schemas"]["PlayerSkirmishTierStats"] | null;
            d30: components["schemas"]["PlayerSkirmishTierStats"] | null;
        };
        /** @description Skirmish totals at one tier, same fields as `StrongholdStats`. */
        PlayerSkirmishTierStats: {
            battles: number;
            wins: number;
            losses: number;
            draws: number;
            survivedBattles: number;
            frags: number;
            damageDealt: number;
            spotted: number;
            capturePoints: number;
            droppedCapturePoints: number;
            battleAvgXp: number;
        };
        /** @description Random-battles totals from the account's latest snapshot. */
        PlayerStats: {
            battles: number;
            wins: number;
            losses: number;
            draws: number;
            survivedBattles: number;
            frags: number;
            damageDealt: number;
            xp: number;
            spotted: number;
            capturePoints: number;
            droppedCapturePoints: number;
            hits: number;
            shots: number;
            globalRating: number;
            wtr: number | null;
        };
        /** @description One period column of the profile's stats table, over a window the caller chose. */
        PlayerStatWindow: {
            accountId: number;
            nickname: string;
            window: {
                /**
                 * @description What the window counts: days from now, or the player's last battles.
                 * @enum {string}
                 */
                unit: "days" | "battles";
                value: number;
            };
            /** @description Null when no snapshot of the account is held at all. */
            stats: components["schemas"]["PlayerPeriodStats"] | null;
            derived: components["schemas"]["PlayerStatWindowDerived"];
            /**
             * Format: date-time
             * @description The instant the window was read back from. A battle window starts at the latest snapshot that sat at least that many battles back, so it can hold a few more than asked: read `stats.battles` for the real count.
             */
            from: Date | null;
            /** @description The window reaches further back than our history of the account, so it covers everything since the account was first tracked (`from`). */
            truncated: boolean;
        };
        /** @description The figures computed from the per-vehicle breakdown over the window: average tier, assistance per battle, the three WN ratings of those battles alone, and how many vehicles they were played in. */
        PlayerStatWindowDerived: {
            tier: number | null;
            trackDamage: number | null;
            spottingDamage: number | null;
            assistingDamage: number | null;
            combinedDamage: number | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            vehicles?: number | null;
        };
        /** @description One period column of the profile's stats table, over a window the caller chose. */
        PlayerStatWindowResponse: {
            accountId: number;
            nickname: string;
            window: {
                /**
                 * @description What the window counts: days from now, or the player's last battles.
                 * @enum {string}
                 */
                unit: "days" | "battles";
                value: number;
            };
            /** @description Null when no snapshot of the account is held at all. */
            stats: components["schemas"]["PlayerPeriodStats"] | null;
            derived: components["schemas"]["PlayerStatWindowDerived"];
            /**
             * Format: date-time
             * @description The instant the window was read back from. A battle window starts at the latest snapshot that sat at least that many battles back, so it can hold a few more than asked: read `stats.battles` for the real count.
             */
            from: Date | null;
            /** @description The window reaches further back than our history of the account, so it covers everything since the account was first tracked (`from`). */
            truncated: boolean;
        };
        /** @description Player row (additional fields may be present). */
        PlayerSummary: {
            account_id: number;
            nickname: string;
            winrate?: number | null;
            wnx_30d?: number | null;
            battles_30d?: number | null;
            is_verified?: boolean;
            is_supporter?: boolean;
            twitch_login?: string | null;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
        };
        /** @description One player's record on one vehicle. */
        PlayerTankDetail: {
            tankId: number;
            slug: string | null;
            name: string;
            shortName: string | null;
            tier: number | null;
            nation: string | null;
            type: string | null;
            role: string | null;
            isPremium: boolean;
            isReward: boolean;
            /**
             * Format: date-time
             * @description When the snapshot these numbers come from was taken.
             */
            updatedAt: Date;
            battles: number;
            /** @description Mark of Mastery, 0-4. */
            mom: number | null;
            /** @description Marks of Excellence on the gun, 0-3. */
            moe: number | null;
            /** @description Progress towards the next mark of excellence, 0-100 with two decimals. Only ever known for an account running the mod: the value lives in the client's own vehicle dossier and is in neither the public API nor the portal. Null when nobody has reported it. */
            moePercent: number | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Ratio in 0..1, not a percentage. */
            winrate: number;
            survivalRate: number | null;
            hitRate: number | null;
            /** @description Damage dealt over damage taken. */
            damageRatio: number | null;
            /** @description Frags over deaths. Null on a tank never lost. */
            destructionRatio: number | null;
            /** @description Wargaming's own armour use factor. */
            armorUseEfficiency: number | null;
            stuns: number | null;
            avgXp: number | null;
            avgDamage: number;
            avgDamageReceived: number | null;
            avgAssist: number;
            avgAssistRadio: number;
            avgAssistTrack: number;
            avgAssistStun: number | null;
            avgBlocked: number | null;
            avgSpotted: number;
            avgFrags: number;
            avgCapture: number | null;
            avgDefense: number;
            avgStuns: number | null;
            /** @description Best single battle on the vehicle: the game's Record Score. */
            maxXp: number | null;
            maxFrags: number | null;
            /** @description Always null on the overall record: Wargaming reports no best-damage figure outside the per-mode blocks, and answers 0 for Random Battles. See `modes[].maxDamage`, which carries it for every other mode. */
            maxDamage: number | null;
            /** @description Daily rating series for this player on this vehicle, over the last 90 days. */
            ratingHistory: components["schemas"]["TankRatingHistoryPoint"][];
            /** @description Medals earned on this vehicle, in the game's own cabinet order. Earned only, and null when they are not known for this player yet. */
            awards: components["schemas"]["TankAward"][] | null;
            /** @description Where those battles were fought, in mode order. Empty on a vehicle only ever taken into Random Battles (which is most of them) and on a record predating the breakdown being collected, which fills in on the player's next refresh: Wargaming reports lifetime totals, so there is nothing historical to backfill. */
            modes: components["schemas"]["PlayerTankModeRecord"][];
            /** @description When the mark on the gun entered our data, with the battles it took. Null when no mark was ever read for this player on this vehicle. */
            markLanding: components["schemas"]["PlayerTankMarkLanding"] | null;
            /** @description How the Marks of Excellence on the gun moved, oldest first: the snapshots carrying a damage rating, plus those where the mark count changed and the latest. Empty below tier V. */
            markHistory: components["schemas"]["PlayerTankMarkPoint"][];
            /** @description When the Mastery Badge on this vehicle entered our data, with the battles it took. Null when the player holds none on it. */
            masteryLanding: components["schemas"]["PlayerTankMasteryLanding"] | null;
        };
        /** @description One player's record on one vehicle. */
        PlayerTankDetailResponse: {
            tankId: number;
            slug: string | null;
            name: string;
            shortName: string | null;
            tier: number | null;
            nation: string | null;
            type: string | null;
            role: string | null;
            isPremium: boolean;
            isReward: boolean;
            /**
             * Format: date-time
             * @description When the snapshot these numbers come from was taken.
             */
            updatedAt: Date;
            battles: number;
            /** @description Mark of Mastery, 0-4. */
            mom: number | null;
            /** @description Marks of Excellence on the gun, 0-3. */
            moe: number | null;
            /** @description Progress towards the next mark of excellence, 0-100 with two decimals. Only ever known for an account running the mod: the value lives in the client's own vehicle dossier and is in neither the public API nor the portal. Null when nobody has reported it. */
            moePercent: number | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Ratio in 0..1, not a percentage. */
            winrate: number;
            survivalRate: number | null;
            hitRate: number | null;
            /** @description Damage dealt over damage taken. */
            damageRatio: number | null;
            /** @description Frags over deaths. Null on a tank never lost. */
            destructionRatio: number | null;
            /** @description Wargaming's own armour use factor. */
            armorUseEfficiency: number | null;
            stuns: number | null;
            avgXp: number | null;
            avgDamage: number;
            avgDamageReceived: number | null;
            avgAssist: number;
            avgAssistRadio: number;
            avgAssistTrack: number;
            avgAssistStun: number | null;
            avgBlocked: number | null;
            avgSpotted: number;
            avgFrags: number;
            avgCapture: number | null;
            avgDefense: number;
            avgStuns: number | null;
            /** @description Best single battle on the vehicle: the game's Record Score. */
            maxXp: number | null;
            maxFrags: number | null;
            /** @description Always null on the overall record: Wargaming reports no best-damage figure outside the per-mode blocks, and answers 0 for Random Battles. See `modes[].maxDamage`, which carries it for every other mode. */
            maxDamage: number | null;
            /** @description Daily rating series for this player on this vehicle, over the last 90 days. */
            ratingHistory: components["schemas"]["TankRatingHistoryPoint"][];
            /** @description Medals earned on this vehicle, in the game's own cabinet order. Earned only, and null when they are not known for this player yet. */
            awards: components["schemas"]["TankAward"][] | null;
            /** @description Where those battles were fought, in mode order. Empty on a vehicle only ever taken into Random Battles (which is most of them) and on a record predating the breakdown being collected, which fills in on the player's next refresh: Wargaming reports lifetime totals, so there is nothing historical to backfill. */
            modes: components["schemas"]["PlayerTankModeRecord"][];
            /** @description When the mark on the gun entered our data, with the battles it took. Null when no mark was ever read for this player on this vehicle. */
            markLanding: components["schemas"]["PlayerTankMarkLanding"] | null;
            /** @description How the Marks of Excellence on the gun moved, oldest first: the snapshots carrying a damage rating, plus those where the mark count changed and the latest. Empty below tier V. */
            markHistory: components["schemas"]["PlayerTankMarkPoint"][];
            /** @description When the Mastery Badge on this vehicle entered our data, with the battles it took. Null when the player holds none on it. */
            masteryLanding: components["schemas"]["PlayerTankMasteryLanding"] | null;
        };
        /** @description How this player has set this vehicle up. Null when we hold nothing: Wargaming publishes none of this, so a loadout exists only because that player runs the unicum.gg mod, which reads it from their own client. Null is also the answer for a player who asked for their loadouts not to be shown. */
        PlayerTankLoadoutResponse: {
            loadout: {
                tankId: number;
                modules: {
                    gun: components["schemas"]["LoadoutModule"] | null;
                    turret: components["schemas"]["LoadoutModule"] | null;
                    engine: components["schemas"]["LoadoutModule"] | null;
                    chassis: components["schemas"]["LoadoutModule"] | null;
                    radio: components["schemas"]["LoadoutModule"] | null;
                } | null;
                crew: components["schemas"]["LoadoutCrewMember"][];
                progression: components["schemas"]["LoadoutProgression"] | null;
                setups: {
                    ammo: components["schemas"]["LoadoutAmmoSetups"] | null;
                    devices: components["schemas"]["LoadoutDevicesSetups"] | null;
                } | null;
                /** Format: date-time */
                updatedAt: Date;
            } | null;
        };
        /** @description The highest Marks of Excellence level this player was recorded holding on the vehicle, read from the same record as the vehicle's mark holders list. */
        PlayerTankMarkLanding: {
            /** @description Marks of Excellence, 1 to 3. */
            marks: number;
            /** @description Battles on the vehicle at the first reading carrying that many marks: an upper bound on the battles it took. */
            markedBy: number;
            /** @description A reading below that level came first, so the mark was seen landing. When false it was already there the first time the vehicle was read, and both bounds may be far above the truth. */
            observed: boolean;
            /**
             * Format: date-time
             * @description The latest the mark can have landed: the first time it was in our data. Wargaming dates no mark. Null when nothing dates it.
             */
            markedAt: Date | null;
        };
        /** @description One reading of the Marks of Excellence on a player's gun. */
        PlayerTankMarkPoint: {
            /**
             * Format: date-time
             * @description When the snapshot was taken.
             */
            at: Date;
            /** @description Battles on the vehicle at that snapshot. */
            battles: number;
            /** @description Marks of Excellence on the gun, 0 to 3. Null on snapshots taken before the marks column was reliable. */
            marks: number | null;
            /** @description The game's damage rating the marks are awarded on (a mark at 65, 85 and 95). Only known for players running the unicum.gg mod, null otherwise. */
            percent: number | null;
        };
        /** @description The best Mastery Badge this player holds on the vehicle, dated by the first snapshot carrying it. */
        PlayerTankMasteryLanding: {
            /** @description Mastery Badge, 1 (3rd class) to 4 (Ace Tanker). */
            level: number;
            /** @description Battles on the vehicle at the first snapshot carrying that badge: an upper bound on the battles it took. */
            markedBy: number;
            /** @description A snapshot below that badge came first, so it was seen landing. When false it was already there the first time the vehicle was read, and both bounds may be far above the truth. */
            observed: boolean;
            /**
             * Format: date-time
             * @description The latest the badge can have been earned: the first time it was in our data. Wargaming dates no badge.
             */
            markedAt: Date | null;
        };
        /** @description A battle mode this player's garage has a record in. */
        PlayerTankModeOption: {
            mode: components["schemas"]["battleMode"];
            /** @description Vehicles this player has a record on in this mode. Vehicles rather than battles on purpose: a multi-vehicle mode counts one battle against every vehicle fielded in it, so a battle total over vehicles would be inflated for that mode alone. */
            tanks: number;
            retired: boolean;
            multiVehicle: boolean;
        };
        /** @description One player's record on one vehicle in one battle mode. `wn7`, `wn8` and `wnx` are null on every mode but `random`: all three are built against expected values measured on random battles, where a shorter tier-limited format and a win rate nowhere near 50% make them score a mode against a standard it was never set by. */
        PlayerTankModeRecord: {
            /**
             * @description Wargaming's own key for the battle mode. `random` is derived from the overall figures and the two other parts of them (`all` is `random` + `clan` + `company`, exactly); the rest are stored as reported.
             * @enum {string}
             */
            mode: "random" | "clan" | "company" | "globalmap" | "stronghold_skirmish" | "stronghold_defense" | "epic" | "ranked_10x10" | "team" | "regular_team" | "fallout";
            /** @description The mode is no longer played, so these numbers are an archive that can only shrink as accounts lapse. */
            retired: boolean;
            /** @description One battle is counted against every vehicle fielded in it, so these battles must never be summed into a mode total. True for Fallout, which allowed a lineup with respawns. */
            multiVehicle: boolean;
            battles: number;
            /** @description Null on every mode but `random`, along with `wn8` and `wnx`: the expected values behind them are measured on random battles. */
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Ratio in 0..1, not a percentage. */
            winrate: number;
            survivalRate: number | null;
            hitRate: number | null;
            damageRatio: number | null;
            destructionRatio: number | null;
            armorUseEfficiency: number | null;
            stuns: number | null;
            avgXp: number | null;
            avgDamage: number;
            avgDamageReceived: number | null;
            avgAssist: number;
            avgAssistRadio: number;
            avgAssistTrack: number;
            avgAssistStun: number | null;
            avgBlocked: number | null;
            avgSpotted: number;
            avgFrags: number;
            avgCapture: number | null;
            avgDefense: number;
            avgStuns: number | null;
            maxXp: number | null;
            maxFrags: number | null;
            maxDamage: number | null;
        };
        PlayerTanksResponse: {
            tanks: components["schemas"]["PlayerVehicleColumns"];
            /** @description The mode the rows describe, or null for the vehicle's whole record. */
            mode: components["schemas"]["battleMode"] | null;
            /** @description The window the rows were read over, or null for the vehicles' whole records. Set, each row holds only what was played inside it and only the vehicles played inside it are listed. */
            window: {
                window: {
                    /**
                     * @description What the window counts: days from now, or the player's last battles.
                     * @enum {string}
                     */
                    unit: "days" | "battles";
                    value: number;
                };
                /**
                 * Format: date-time
                 * @description The instant the window was read back from. A battle window starts at the latest snapshot that sat at least that many battles back, so it can hold a few more than asked.
                 */
                from: Date | null;
                /** @description The window reaches further back than our history of the account, so it covers everything since the account was first tracked (`from`). */
                truncated: boolean;
            } | null;
            /** @description Every mode this player has a record in, in mode order. Empty for a player whose vehicles predate the breakdown being collected, which fills in on their next refresh: Wargaming reports lifetime totals, so there is nothing historical to backfill. */
            modes: components["schemas"]["PlayerTankModeOption"][];
        };
        /** @description One tournament a player entered, and how their team finished. */
        PlayerTournamentEntry: {
            tournamentId: number;
            title: string;
            status: components["schemas"]["tournamentStatusField"];
            gameModes: components["schemas"]["tournamentGameModeField"][];
            tierFrom: number | null;
            tierTo: number | null;
            /** @description Roster bounds, which is how the format reads (7v7, 1v1). */
            minPlayersInTeam: number;
            maxPlayersInTeam: number;
            /** Format: date-time */
            startAt: Date;
            prize: string | null;
            /** @description The organiser's logo. Not always a URL: some regions store a bare filename or a placeholder, so a caller should check the scheme before rendering it. */
            logoUrl: string | null;
            /** @description Wargaming's own editorial flag, which separates the branded championships from the automated dailies. */
            isFeatured: boolean;
            teamId: number;
            /** @description The team this player entered under, as named for that tournament. */
            teamTitle: string;
            teamStatus: components["schemas"]["tournamentTeamStatusField"];
            /** @description Whether this player registered the team. */
            isCaptain: boolean;
            /** @description Where the team finished in the tournament, by the same rule its bracket page draws, written as a ranking is written so a tie takes its best place. Null when the tournament placed nothing on it: a team knocked out before the deciding stage, a team that never got past registration, and every team in a double-elimination bracket, which records no placement at all. */
            finalPlace: number | null;
            /** @description The best place the team reached in any ONE group, for a team the tournament placed nowhere: a pool won, a qualifier topped. It is not a tournament result and must not be read as one. Null whenever finalPlace is set, and null for a settled tournament whose brackets have not been read yet. */
            groupPlace: number | null;
        };
        /** @description Where the player stands on the tournament rating (7v7 Onslaught). Published for EU and NA only. */
        PlayerTournamentRating: {
            /** @description The player's row on the 7v7 Onslaught rating board, null while unranked. */
            board: {
                rating: number;
                rank: number;
                /** @description Players on the board. */
                of: number;
                /** @description The best rating the player has held since they were first ranked. */
                peak: number;
                matches: number;
                wins: number;
                /**
                 * Format: date-time
                 * @description When the board was last rebuilt (nightly).
                 */
                computedAt: Date;
            } | null;
            /** @description Decided 7v7 Onslaught matches the player was on a roster for. A player is ranked from 10, the last inside 180 days. */
            matches: number;
            /** Format: date-time */
            lastMatchAt: Date | null;
        };
        PlayerTournamentsResponse: {
            accountId: number;
            nickname: string;
            entries: components["schemas"]["PlayerTournamentEntry"][];
            /** @description Entries whose team finished first in one of the tournament's brackets. */
            wins: number;
            /** @description Who this player competes with, most-played-with first. Answerable only from the mirrored rosters: Wargaming's tournament system is addressable from the tournament's side alone. */
            teammates: components["schemas"]["PlayerTournamentTeammate"][];
            /** @description The player's tournament rating. Null in a region with no rating and for a player who never played a decided 7v7 Onslaught match. */
            rating?: components["schemas"]["PlayerTournamentRating"] | null;
        };
        /** @description Someone this player has shared a tournament roster with. */
        PlayerTournamentTeammate: {
            accountId: number;
            /** @description The teammate's name as it stands now, falling back to the name they last carried on a shared roster for an account we do not track. */
            nickname: string;
            clanTag: string | null;
            clanColor: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            isVerified?: boolean;
            isSupporter?: boolean;
            twitchLogin?: string | null;
            /** @description Tournaments the two entered on the same team. */
            together: number;
            /**
             * Format: date-time
             * @description The most recent tournament they played together.
             */
            lastAt: Date;
        };
        /** @description The player's vehicles, one array per field. Normally the tanks they have battles in, which is all Wargaming publishes about a stranger. On an account whose owner has signed in here, the list is their actual garage instead: vehicles they have sold are marked `owned: false`, and vehicles they own but have never driven appear with zero battles and null averages. */
        PlayerVehicleColumns: {
            tankId: (number | null)[] | null;
            slug: (string | null)[] | null;
            name: (string | null)[] | null;
            shortName: (string | null)[] | null;
            tag: (string | null)[] | null;
            tier: (number | null)[] | null;
            nation: (string | null)[] | null;
            type: (string | null)[] | null;
            role: (string | null)[] | null;
            isPremium: (boolean | null)[] | null;
            isReward: (boolean | null)[] | null;
            /** @description Whether the account still holds each vehicle. Null for a vehicle means nobody has verified that garage: Wargaming answers `in_garage` null for every caller but the account itself, so a vehicle sold years ago is indistinguishable from one still owned. Only a player who has signed in with Wargaming.net ID can turn this into real booleans, and when they have, a false entry is a vehicle they no longer have. The whole column is null on an unverified garage. */
            owned: (boolean | null)[] | null;
            mom: (number | null)[] | null;
            moe: (number | null)[] | null;
            /** @description Progress towards the next mark of excellence, 0-100 with two decimals. Only ever known for an account running the mod: the value lives in the client's own vehicle dossier and is in neither the public API nor the portal. The whole column is null when nobody has reported it. */
            moePercent: (number | null)[] | null;
            battles: (number | null)[] | null;
            avgDamage: (number | null)[] | null;
            avgXp: (number | null)[] | null;
            winrate: (number | null)[] | null;
            wn7: (number | null)[] | null;
            wn8: (number | null)[] | null;
            wnx: (number | null)[] | null;
            buyGold: (number | null)[] | null;
            buyCredits: (number | null)[] | null;
            researchXp: (number | null)[] | null;
            markReach: components["schemas"]["TankMarkReachColumns"];
            career: components["schemas"]["TankCareerColumns"];
        };
        /** @description One clan on the clans board, ranked by what its current members have given in total and counted for it. The amount is never exposed. */
        PodiumClan: {
            rank: number;
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /** @description Wargaming clan id. */
            id: number;
            tag: string;
            /** @description The clan's colour, as a CSS hex. */
            color: string;
            /** @description Current members who have given something and count it for this clan. */
            supporters: number;
        };
        /** @description One supporter on the board, ranked by the net total they have given since launch. The amount is never exposed. */
        PodiumSupporter: {
            rank: number;
            /** @description Supporter Wargaming nickname, or "Anonymous". */
            name: string;
            anonymous: boolean;
            /** @description Realm the supporter's account lives on, so their name can link to their profile. Null for an anonymous supporter, and for an account whose Wargaming link cannot be read: either way the name renders as plain text. */
            region: ("eu" | "na" | "asia" | "cn") | null;
        };
        /** @description A clan that current members previously belonged to. */
        PreviousClan: {
            clanId: number;
            tag: string;
            name: string;
            color: string;
            emblem: string | null;
            languages: string[];
            totalCount: number;
            cameFromCount: number;
        };
        RampageMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description The signed-in player as a board row, null when signed out, on another server, or not on this board. */
            player: components["schemas"]["RampageSummary"] | null;
        };
        RampageResponse: {
            results: components["schemas"]["RampageSummary"][];
            computed_at: string | null;
        };
        /** @description Rampage leaderboard row (ranked by MR). */
        RampageSummary: {
            account_id: number;
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            mr: number;
            battles: number;
            wins: number;
            survived: number;
            damage: number;
            frags: number;
            is_verified?: boolean;
            /** @description Tournaments this account was on the winning roster of, for the winner's crest. */
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
            is_supporter?: boolean;
            twitch_login?: string | null;
        };
        /**
         * @description Why a signed-in account may not rate this tank yet.
         * @enum {string}
         */
        ratingBlockField: "no_record" | "never_played" | "too_few_battles";
        /**
         * @description How far apart the voters sit, read off the spread.
         * @enum {string}
         */
        ratingConsensusField: "agreed" | "mixed" | "divisive";
        /** @description Daily rating sample: lifetime and per-session values, each carrying every metric so the client can switch metric without a refetch. `pr` and `wtr` are Wargaming's account figures as they stood at the end of the day, so they are null on `session`. */
        RatingHistoryPoint: {
            day: string;
            lifetime: components["schemas"]["ratingMetricValues"];
            session: components["schemas"]["ratingMetricValues"];
        };
        ratingMetricValues: {
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            pr?: number | null;
            wtr?: number | null;
        };
        ratings: {
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
        };
        /** @description One half-open band of a scale: `from` included, `to` excluded. */
        RatingScaleBand: {
            /**
             * @description The band's name on the site's nine-step scale.
             * @enum {string}
             */
            color: "veryBad" | "bad" | "belowAvg" | "average" | "good" | "veryGood" | "super" | "excellent" | "top";
            /** @description The colour the site paints it with. */
            hex: string;
            /** @description Lower edge, included. Null on the first band, which really is unbounded. */
            from: number | null;
            /** @description Upper edge, excluded. Null on the last band. */
            to: number | null;
        };
        /** @description One scale, its unit, and its bands in ascending order. */
        RatingScaleInfo: {
            /**
             * @description Which quantity this scale paints.
             * @enum {string}
             */
            scale: "wn7" | "wn8" | "wnx" | "pr" | "wtr" | "winrate" | "mr" | "rampageWinrate" | "strongholdRating" | "strongholdRatingBattles" | "strongholdWinrate" | "starRating";
            /**
             * @description How its numbers are written: `ratio` runs 0 to 1, `points` and `stars` are the value as shown. A caller holding a win rate as a percentage has to divide before comparing it to a `ratio` scale.
             * @enum {string}
             */
            unit: "points" | "percent" | "stars";
            bands: components["schemas"]["RatingScaleBand"][];
        };
        RatingScalesResponse: {
            scales: components["schemas"]["RatingScaleInfo"][];
        };
        ratingTriplet: {
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
        };
        /** @description One window's ratings. Both halves come from the same pass over the same battles, so the win rate describes exactly the games that produced the rating beside it. */
        RatingWindow: {
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Personal Rating, Wargaming's own account figure. Always null on `recent`: an account figure has no 30-day window. */
            pr: number | null;
            /** @description World of Tanks Rating, Wargaming's own account figure. Always null on `recent`, for the same reason. */
            wtr: number | null;
            battles: number | null;
            /** @description Percentage, 0 to 100, on the same scale `/ratings/scales` publishes. Null when the window holds no battles, which is not a win rate of zero, and null on `recent` for an account whose wins over the window have not been computed yet: that figure is written on an account's next refresh and was introduced after the ratings beside it, so a recent `battles` with a null `winrate` means not yet rather than none. */
            winrate: number | null;
        };
        rebuildLine: {
            count: number;
            units: number;
            gold: number;
            amount: number;
        };
        /** @description The same histograms over the last 30 days, against the accounts that played at least `minBattles` battles in that window. A different population from the career one: the players still active, who are better than the average account, so the same value ranks lower here. All tiers. */
        RecentDistribution: {
            /** @description Battles inside the last 30 days an account needs before it counts. */
            minBattles: number;
            /** @description Accounts that met the threshold. */
            players: number;
            winrate: components["schemas"]["DistributionBucket"][];
            /** @description One histogram per WN rating over the last 30 days. PR and WTR are account figures with no 30-day value, so they have none. */
            ratings: {
                wn7: components["schemas"]["DistributionBucket"][];
                wn8: components["schemas"]["DistributionBucket"][];
                wnx: components["schemas"]["DistributionBucket"][];
            };
        };
        RecruitmentFit: {
            /** @description Overall fit, 0 to 100. */
            score: number;
            /** @description How close the two ratings are, 0 to 1 (1 when equal, about 0.6 at 20% apart). */
            level: number;
            /** @description How close the two 30-day battle counts are, 0 to 1. Far looser than the level. */
            activity: number;
            /** @description 1 when the two share a language, 0 when they share none, 0.5 when either side has none we know. */
            language: number;
        };
        /** @description Two-letter language code. When set, only the rows that speak it are returned: the clans declaring it, or the clanless players whose past clans infer it (a player never in a clan has no inferred language and is left out). */
        recruitmentLangField: string;
        refreshPolicyBucket: {
            /** @enum {string} */
            bucket: "unfetched" | "hidden" | "active_24h" | "active_7d" | "recent_30d" | "recent_90d" | "dormant_1y" | "inactive";
            /** @description Target refresh cadence for this activity bucket, in ms. */
            cadenceMs: number;
            total: number;
            onTime: number;
            neverSnapped: number;
        };
        /** @description A region's whole population at one instant. */
        RegionPopulationPoint: {
            /** Format: date-time */
            at: Date;
            total: number;
        };
        /** @description One region's totals over the range. */
        RegionPopulationSeries: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            current: number | null;
            /** @description Highest total inside the range. */
            peak: {
                players: number;
                /** Format: date-time */
                at: Date;
            } | null;
            points: components["schemas"]["RegionPopulationPoint"][];
            /**
             * Format: date-time
             * @description The newest sample on record for this region, whatever range was asked for. Well behind now means Wargaming's source stopped answering rather than this region having nothing to show.
             */
            until: Date | null;
        };
        /** @description One server's own verdict on a rated subject. */
        RegionVerdict: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            votes: number;
            overall: number | null;
            fun: number | null;
        };
        ReplayUploadBody: {
            /** @description The `.wotreplay` file of a finished battle, recorded by the signed-in account. */
            replay: string;
        };
        ReplayUploadResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            id: string;
            created: boolean;
        };
        researchPathItem: {
            tankId: number;
            slug: string;
            meta: components["schemas"]["VehicleMeta"];
            researchXp: number | null;
            buyCredits: number | null;
        };
        /** @description One clan, by clan id. */
        ResolvedClan: {
            tag: string;
            name: string;
            color: string;
            membersCount: number;
            /** @description Two-letter language codes. Empty when we hold none. */
            languages: string[];
            /** @description Flag code per language, aligned index for index with `languages`, null where no flag is published. Not an ISO country code: `en` is `GB-UKM` on EU and `US` on NA/ASIA. */
            countries: (string | null)[];
            /**
             * @description Where the languages came from: `declared` (the clan owner set them), `inferred` (weighted over the account's clan history, the same answer the player page shows) or `clan` (no clan history for this account, so their current clan's declared set stood in). Null when we hold no language.
             * @enum {string|null}
             */
            languageSource: "declared" | "inferred" | "clan" | "chosen" | null;
            /** @description Aggregated over the clan's own roster, battle-weighted. */
            ratings: {
                total: components["schemas"]["RatingWindow"];
                recent: components["schemas"]["RatingWindow"];
                /** @description The roster's battle-weighted lifetime win rate, the same number as `total.winrate`, under the name the clan page gives it. */
                avgWinrate: number | null;
            };
            /**
             * Format: date-time
             * @description When this clan was last fully refreshed.
             */
            updatedAt: Date | null;
        };
        /** @description One player, by account id. */
        ResolvedPlayer: {
            nickname: string;
            /** @description Current clan, with the colour the site paints the tag. */
            clan: {
                id: number;
                tag: string;
                color: string;
            } | null;
            /** @description Two-letter language codes. Empty when we hold none. */
            languages: string[];
            /** @description Flag code per language, aligned index for index with `languages`, null where no flag is published. Not an ISO country code: `en` is `GB-UKM` on EU and `US` on NA/ASIA. */
            countries: (string | null)[];
            /**
             * @description Where the languages came from: `declared` (the clan owner set them), `inferred` (weighted over the account's clan history, the same answer the player page shows) or `clan` (no clan history for this account, so their current clan's declared set stood in). Null when we hold no language.
             * @enum {string|null}
             */
            languageSource: "declared" | "inferred" | "clan" | "chosen" | null;
            /** @description Lifetime, and the last 30 days. */
            ratings: {
                total: components["schemas"]["RatingWindow"];
                recent: components["schemas"]["RatingWindow"];
            };
            /**
             * Format: date-time
             * @description When this account was last refreshed from Wargaming.
             */
            updatedAt: Date;
        };
        /** @description What one account has done on one vehicle. Keyed by the pair rather than nested under the player, because the same account can be asked about on two vehicles. */
        ResolvedVehicle: {
            accountId: number;
            tankId: number;
            /**
             * @description `mode` when the figures cover the mode asked for, `overall` when they cover every mode together, which is the answer when no mode was asked for.
             * @enum {string}
             */
            scope: "mode" | "overall";
            /**
             * @description The mode the figures cover, null when they cover all of them.
             * @enum {string|null}
             */
            mode: "random" | "clan" | "company" | "globalmap" | "stronghold_skirmish" | "stronghold_defense" | "epic" | "ranked_10x10" | "team" | "regular_team" | "fallout" | null;
            battles: number;
            /** @description Percentage, 0 to 100. Null when the scope holds no battles. */
            winrate: number | null;
            avgDamage: number | null;
            avgXp: number | null;
            /** @description Percentage of battles survived. Null where the source does not count them, which is the oldest vehicle snapshots. */
            survival: number | null;
            /** @description The three WN ratings for these battles alone. All null outside Random Battles and the whole record: the expected values they are built against are measured on Random Battles, so running another mode's counters through them would produce a number that looks like a rating and is not. PR and WTR have no per-vehicle value at all, which is why a per-vehicle reader falls back to a WN rating. */
            ratings: {
                wn7: number | null;
                wn8: number | null;
                wnx: number | null;
            };
            /**
             * Format: date-time
             * @description When the fetch these counters came from landed.
             */
            updatedAt: Date | null;
        };
        ResolveResponse: {
            players: {
                [key: string]: components["schemas"]["ResolvedPlayer"];
            };
            clans: {
                [key: string]: components["schemas"]["ResolvedClan"];
            };
            /** @description Tag to clan id, echoing back the tag as it was written. The clan itself is in `clans`, so a detachment list costs one request rather than one lookup per row and then a second request. */
            tags: {
                [key: string]: number;
            };
            /** @description Nickname to account id, echoing back the nickname as it was written, so a caller pairs it to its own row without re-casing. The player itself is in `players`, the same bargain `tags` makes. A nickname we hold no live account for is absent. */
            names: {
                [key: string]: number;
            };
            /** @description One entry per `vehicles` pair we hold an answer for. Empty when none was asked for. A pair whose account or vehicle we hold nothing for is absent rather than present with zeroes: never played is not played badly. */
            vehicles: components["schemas"]["ResolvedVehicle"][];
        };
        /**
         * @description What became of a written opinion attached to a rating.
         * @enum {string}
         */
        reviewOutcomeField: "none" | "queued" | "published" | "pending" | "rejected" | "closed";
        SearchResolveResponse: {
            players: components["schemas"]["PlayerSearchHit"][];
            clans: components["schemas"]["ClanSummary"][];
            tanks: components["schemas"]["TankResolved"][];
            maps: components["schemas"]["MapResolved"][];
        };
        section: {
            id: string;
            name: string;
            order: number;
            earned: number;
            total: number;
        };
        /** @description What one cluster did over the range. */
        ServerClusterStat: {
            /** @description Wargaming's own cluster name (e.g. EU1, 203), which is what the game's server selector shows. Never a rank. */
            server: string;
            /** @description Its population at the last recorded instant, null when it was absent from that sample (a cluster taken down stops being reported rather than being reported at zero). */
            current: number | null;
            peak: number;
            /** Format: date-time */
            peakAt: Date | null;
            average: number;
            /** @description Its share of the region's latest total, 0..1. */
            share: number;
        };
        /** @description Population of every region, on one timeline. */
        ServerComparison: {
            /**
             * @description The range this payload covers.
             * @enum {string}
             */
            range: "day" | "week" | "month" | "year";
            regions: components["schemas"]["RegionPopulationSeries"][];
        };
        /** @description Population of every region, on one timeline. */
        ServerComparisonResponse: {
            /**
             * @description The range this payload covers.
             * @enum {string}
             */
            range: "day" | "week" | "month" | "year";
            regions: components["schemas"]["RegionPopulationSeries"][];
        };
        /** @description One point of the population series. */
        ServerPopulationPoint: {
            /** Format: date-time */
            at: Date;
            /** @description Sum of `values`, the whole region at that instant. */
            total: number;
            /** @description One population per cluster, in the same order as the payload's `servers`. A cluster that was down holds its slot at zero rather than shifting the rest. */
            values: number[];
        };
        /** @description A population figure and the instant it was recorded. */
        ServerRecord: {
            players: number;
            /** Format: date-time */
            at: Date;
        };
        /** @description Average population of one weekday's hour over the trailing four weeks, in UTC. Shift it into the reader's timezone to read it as a rhythm. */
        ServerRhythmCell: {
            /** @description ISO weekday in UTC, 1 Monday .. 7 Sunday. */
            weekday: number;
            /** @description Hour of that day in UTC, 0..23. */
            hour: number;
            average: number;
            /** @description How many instants fed the average. Zero for an hour never sampled. */
            samples: number;
        };
        /** @description One region's recorded server population. */
        ServerStats: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /**
             * @description The range this payload covers.
             * @enum {string}
             */
            range: "day" | "week" | "month" | "year";
            /** @description The clusters the region reported over the range, busiest first. Index into this for a point's `values`. */
            servers: string[];
            points: components["schemas"]["ServerPopulationPoint"][];
            clusters: components["schemas"]["ServerClusterStat"][];
            /** @description Latest recorded region total, null before the first sample. */
            current: number | null;
            average: number;
            peak: components["schemas"]["ServerRecord"] | null;
            trough: components["schemas"]["ServerRecord"] | null;
            allTimePeak: components["schemas"]["ServerRecord"] | null;
            rhythm: components["schemas"]["ServerRhythmCell"][];
            /**
             * Format: date-time
             * @description The oldest sample on record. Wargaming publishes population as an instant and keeps no history, so this series starts when the sampling started and nothing before it can be recovered.
             */
            since: Date | null;
            /**
             * Format: date-time
             * @description The newest sample on record, whatever range was asked for. Well behind now means Wargaming's source stopped answering, which is what empties `current` and `clusters`, and is the difference between a history too young to fill the range and one that stopped.
             */
            until: Date | null;
        };
        /** @description One region's recorded server population. */
        ServerStatsResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /**
             * @description The range this payload covers.
             * @enum {string}
             */
            range: "day" | "week" | "month" | "year";
            /** @description The clusters the region reported over the range, busiest first. Index into this for a point's `values`. */
            servers: string[];
            points: components["schemas"]["ServerPopulationPoint"][];
            clusters: components["schemas"]["ServerClusterStat"][];
            /** @description Latest recorded region total, null before the first sample. */
            current: number | null;
            average: number;
            peak: components["schemas"]["ServerRecord"] | null;
            trough: components["schemas"]["ServerRecord"] | null;
            allTimePeak: components["schemas"]["ServerRecord"] | null;
            rhythm: components["schemas"]["ServerRhythmCell"][];
            /**
             * Format: date-time
             * @description The oldest sample on record. Wargaming publishes population as an instant and keeps no history, so this series starts when the sampling started and nothing before it can be recovered.
             */
            since: Date | null;
            /**
             * Format: date-time
             * @description The newest sample on record, whatever range was asked for. Well behind now means Wargaming's source stopped answering, which is what empties `current` and `clusters`, and is the difference between a history too young to fill the range and one that stopped.
             */
            until: Date | null;
        };
        /** @description One vehicle's share of a session. */
        SessionVehicle: {
            tankId: number;
            slug: string | null;
            name: string;
            shortName: string | null;
            tag: string | null;
            tier: number | null;
            nation: string | null;
            type: string | null;
            isPremium: boolean;
            isReward: boolean;
            battles: number;
            /** @description Ratio in 0..1, not a percentage. */
            winrate: number;
            avgDamage: number;
            avgFrags: number;
            avgSpotted: number;
            avgDefense: number;
            avgAssist: number;
            avgXp: number | null;
            survivalRate: number | null;
            /** @description Frags over deaths. Null when nothing died. */
            kd: number | null;
            /** @description Damage dealt over damage taken. Null on sessions whose snapshots predate that counter. */
            damageRatio: number | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
        };
        /** @description A vehicle that plays like the one being read, with how alike they are and on which aspects. */
        SimilarTank: {
            identity: components["schemas"]["TankIdentity"];
            /** @description How alike the two vehicles are, 0 to 100, as the distance between where each one stands among the vehicles of its own tier. */
            score: number;
            /** @description The axes the two are closest on, nearest first. */
            closest: components["schemas"]["tankAxisField"][];
            /** @description The axis they are furthest apart on. */
            furthest: components["schemas"]["tankAxisField"] | null;
        };
        /** @description The vehicles that play most like this one, best match first. Empty when the vehicle is too little known to be placed. */
        SimilarTanks: {
            results: components["schemas"]["SimilarTank"][];
        };
        /** @description How many people use unicum.gg: signups, returning signed-in readers and linked services. Counted from our own records rather than from an analytics tool, and published because the project is open source. */
        SiteUsage: {
            /** @description Accounts ever created, which is everyone who has signed in with Wargaming at least once. */
            accounts: number;
            /** @description Accounts created on each of the last 30 UTC days, today last. */
            signupsDaily: components["schemas"]["siteUsageDay"][];
            /** @description Distinct readers, never a sum of days: someone who came every day of the week counts once in `week`. */
            active: {
                /** @description Signed-in readers seen today (UTC). */
                day: number;
                /** @description Distinct signed-in readers seen over the last 7 days, today included. */
                week: number;
                /** @description Distinct signed-in readers seen over the last 30 days, today included. */
                month: number;
            };
            /** @description Distinct signed-in readers seen on each of the last 30 UTC days. Only signed-in readers are counted: anonymous traffic has no identity to count by. */
            activeDaily: components["schemas"]["siteUsageDay"][];
            /** @description UTC day (YYYY-MM-DD) from which activity is recorded as it happens. Days before it were rebuilt from the sessions still on record and are a floor rather than a count. */
            activeRecordedSince: string;
            /** @description Accounts that have linked each service. */
            linked: {
                discord: number;
                twitch: number;
            };
            /** @description Subscriptions currently active, which is what keeps the site running. */
            supporters: number;
        };
        siteUsageDay: {
            /** @description UTC day, YYYY-MM-DD. */
            day: string;
            count: number;
        };
        /** @description How many people use unicum.gg: signups, returning signed-in readers and linked services. Counted from our own records rather than from an analytics tool, and published because the project is open source. */
        SiteUsageResponse: {
            /** @description Accounts ever created, which is everyone who has signed in with Wargaming at least once. */
            accounts: number;
            /** @description Accounts created on each of the last 30 UTC days, today last. */
            signupsDaily: components["schemas"]["siteUsageDay"][];
            /** @description Distinct readers, never a sum of days: someone who came every day of the week counts once in `week`. */
            active: {
                /** @description Signed-in readers seen today (UTC). */
                day: number;
                /** @description Distinct signed-in readers seen over the last 7 days, today included. */
                week: number;
                /** @description Distinct signed-in readers seen over the last 30 days, today included. */
                month: number;
            };
            /** @description Distinct signed-in readers seen on each of the last 30 UTC days. Only signed-in readers are counted: anonymous traffic has no identity to count by. */
            activeDaily: components["schemas"]["siteUsageDay"][];
            /** @description UTC day (YYYY-MM-DD) from which activity is recorded as it happens. Days before it were rebuilt from the sessions still on record and are a floor rather than a count. */
            activeRecordedSince: string;
            /** @description Accounts that have linked each service. */
            linked: {
                discord: number;
                twitch: number;
            };
            /** @description Subscriptions currently active, which is what keeps the site running. */
            supporters: number;
        };
        skillNode: {
            id: number;
            /** @description Importance/size tier: common | major | final, or special (feature node). */
            type: string;
            /** @description firepower | mobility | survivability | mechanics; empty for feature nodes. */
            category: string;
            isFeature: boolean;
            name: string;
            /** @description The client key the name and description were resolved from, so a reader's language can resolve the same key. */
            nameKey: string;
            /** @description The figure filling the {value} hole in the description, as a magnitude the sentence's own wording gives a direction and a unit to. */
            descriptionValue: number | null;
            description: string | null;
            image: string | null;
            effects: {
                attribute: string;
                /** @enum {string} */
                type: "mul" | "add";
                value: number;
            }[];
            /** @description The client's 2D layout coordinates (x, y). */
            position: [
                number,
                number
            ];
            /** @description Forward-edge node ids this node unlocks. */
            unlocks: number[];
            /** @description Reachable as soon as ANY predecessor is unlocked (else all). */
            unlockStrategyAny: boolean;
        };
        /**
         * @description Side of the map a team starts from.
         * @enum {string}
         */
        spawnDirectionField: "north" | "south" | "east" | "west";
        specRange: {
            low: number;
            high: number;
        };
        /** @description A new or upcoming vehicle and the update it arrived in. */
        SpotlightTank: {
            identity: components["schemas"]["TankIdentity"];
            /** @description The update that released the vehicle, or null for one only the Common Test client carries. */
            releasedIn: string | null;
        };
        /** @description One bar of a five-star histogram. */
        StarBar: {
            /** @description 1 to 5. */
            stars: number;
            votes: number;
            /** @description Share of this subject's votes, 0 to 1. */
            share: number;
        };
        stars: number;
        StreamersBoardResponse: {
            results: components["schemas"]["StreamersBoardRow"][];
            /** @description The window the viewer columns cover, in days. */
            stats_days: number;
            /**
             * Format: date-time
             * @description When viewer sampling began. While it is more recent than `stats_days` ago, the viewer columns cover less than the window.
             */
            viewers_since: Date | null;
            /** @description True once sampling has run for the whole `stats_days` window. */
            viewers_window_full: boolean;
        };
        /** @description Streamers leaderboard row. */
        StreamersBoardRow: {
            account_id: number;
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            battles: number;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Personal Rating, Wargaming's own account figure. */
            pr: number | null;
            /** @description World of Tanks Rating, Wargaming's own account figure. */
            wtr: number | null;
            /** @description WN7 over the last 30 days. Null for an account with no battle inside that window. */
            wn7_30d: number | null;
            /** @description WN8 over the last 30 days. Null for an account with no battle inside that window. */
            wn8_30d: number | null;
            /** @description WNX over the last 30 days. Null for an account with no battle inside that window. */
            wnx_30d: number | null;
            /** @description Battles played over the last 30 days, behind the three ratings above. */
            battles_30d: number | null;
            /** Format: date-time */
            last_battle_at: Date | null;
            /** @description The Twitch channel, as its login. */
            twitch_login: string;
            /** @description True when the streamer confirmed the link through Twitch, false for one we added. */
            twitch_verified: boolean;
            /** @description The channel's Twitch followers, read daily. Null until first read. */
            followers: number | null;
            /** @description Hours the channel was live on World of Tanks over the last 7 days, to the 5-minute sample. */
            hours_7d: number;
            /** @description Average viewers over those hours. Null for a channel not live in the window. */
            avg_viewers_7d: number | null;
            /** @description Most viewers seen at one sample over the window. Null for a channel not live in it. */
            peak_viewers_7d: number | null;
            is_verified?: boolean;
            is_supporter?: boolean;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
        };
        /**
         * @description With `lang`: only count clans that declare exactly this one language.
         * @enum {string}
         */
        strictField: "true" | "false";
        /** @description One clan on the stronghold leaderboard. */
        StrongholdLeaderboardEntry: {
            clanId: number;
            tag: string;
            name: string;
            color: string;
            emblem: string;
            languages: string[];
            membersCount: number;
            /** @description Tier Elo (null where Wargaming publishes none, such as tier XI). */
            elo: number | null;
            /** @description Battles over the selected period. */
            battles: number;
            /** @description Wins over the selected period. */
            wins: number;
            /** @description Median WG Personal Rating (WGR) of the clan's roster. */
            personalRating: number | null;
            /** @description Share of the roster (0..1) that reads as boost accounts (few random battles). Higher discounts SR. */
            boostRatio: number | null;
            /** @description Composite skirmish rating: roster strength (median Personal Rating) weighted by win rate, battle volume and roster maturity over the selected period. */
            sr: number | null;
            /** @description Battles-based Stronghold Rating: SR bumped by battle volume (SR times 1 + ln(1 + battles/1000)), one absolute scale across tiers. */
            srb: number | null;
            /** @description Leaderboard placings the clan currently holds, best rank first. */
            badges?: components["schemas"]["ClanRankBadge"][];
        };
        /** @description One game mode's totals plus 24h/7d/30d period diffs. */
        StrongholdMode: {
            current: components["schemas"]["StrongholdStats"] | null;
            periods: {
                h24: components["schemas"]["StrongholdStats"] | null;
                d7: components["schemas"]["StrongholdStats"] | null;
                d30: components["schemas"]["StrongholdStats"] | null;
            };
        };
        strongholdSr: {
            advances: number | null;
            t11: number | null;
            t10: number | null;
            t8: number | null;
            t6: number | null;
        } | null;
        /** @description Totals for one non-random game mode. */
        StrongholdStats: {
            battles: number;
            wins: number;
            losses: number;
            draws: number;
            survivedBattles: number;
            frags: number;
            damageDealt: number;
            spotted: number;
            capturePoints: number;
            droppedCapturePoints: number;
            battleAvgXp: number;
        };
        StrongholdTopMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description Whether the signed-in player is in a clan, which is what has a place here. */
            in_clan: boolean;
            /** @description The signed-in player's clan as a board row, null when signed out, on another server, clanless, or the clan is not on this board. */
            clan: components["schemas"]["StrongholdLeaderboardEntry"] | null;
        };
        StrongholdTopResponse: {
            results: components["schemas"]["StrongholdLeaderboardEntry"][];
            computed_at: string | null;
        };
        /** @description How a supporter's nickname is drawn across the site. */
        SupporterNameStyle: {
            /** @description The typeface, by name (default, stencil, pixel, armour, script, …). An unknown one is drawn as the site's own. */
            font: string;
            /** @description What is done with the colours: solid, gradient, neon, toon, pop, gummy or prism. */
            effect: string;
            /** @description The main colour, a name from the fixed palette. */
            color: string;
            /** @description The second colour, read by the gradient and pop effects only. */
            color2: string;
        };
        /** @description One public supporter and how long they have held their monthly pledge. */
        SupporterSince: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            accountId: number;
            nickname: string;
            /**
             * Format: date-time
             * @description When the supporter's current monthly pledge began. Cancelling and coming back starts it again.
             */
            since: Date;
            /** @description How their nickname is drawn. Null for a plain nickname. */
            style: components["schemas"]["SupporterNameStyle"] | null;
        };
        /** @description Everyone who has contributed, ranked by the net total given since launch, highest first. Individual amounts are never exposed; anonymous supporters appear as "Anonymous". */
        SupportersPodium: {
            supporters: components["schemas"]["PodiumSupporter"][];
            /** @description The clans board: clans whose current members count their support for them, ranked by the net total those members have given. A member who leaves takes their share with them. */
            clans: components["schemas"]["PodiumClan"][];
            /** @description Total monthly pledge across all active supporters, in EUR cents (aggregate only, for the funding bar's run-rate line). One-off donations are not in it: it answers what recurs every month, not what came in. */
            monthlyPledgedCents: number;
            /** @description Total amount received from supporters since launch, net of refunds, in EUR cents (aggregate only, for the cumulative funding bar). Monthly charges and one-off donations alike. */
            receivedCents: number;
        };
        /** @description Everyone who has contributed, ranked by the net total given since launch, highest first. Individual amounts are never exposed; anonymous supporters appear as "Anonymous". */
        SupportersPodiumResponse: {
            supporters: components["schemas"]["PodiumSupporter"][];
            /** @description The clans board: clans whose current members count their support for them, ranked by the net total those members have given. A member who leaves takes their share with them. */
            clans: components["schemas"]["PodiumClan"][];
            /** @description Total monthly pledge across all active supporters, in EUR cents (aggregate only, for the funding bar's run-rate line). One-off donations are not in it: it answers what recurs every month, not what came in. */
            monthlyPledgedCents: number;
            /** @description Total amount received from supporters since launch, net of refunds, in EUR cents (aggregate only, for the cumulative funding bar). Monthly charges and one-off donations alike. */
            receivedCents: number;
        };
        /** @description Every public supporter with the start of their current monthly pledge, which is what the supporter crest's metal is read from: bronze after 3 months, silver after 6, gold after 12. Each carries the style their nickname is drawn in, if they picked one. Anonymous supporters are not listed. */
        SupporterTiers: {
            supporters: components["schemas"]["SupporterSince"][];
        };
        /** @description Every public supporter with the start of their current monthly pledge, which is what the supporter crest's metal is read from: bronze after 3 months, silver after 6, gold after 12. Each carries the style their nickname is drawn in, if they picked one. Anonymous supporters are not listed. */
        SupporterTiersResponse: {
            supporters: components["schemas"]["SupporterSince"][];
        };
        /** @description One medal earned on this vehicle. For a tiered medal the count is the tier reached, not a number of awards. */
        TankAward: {
            id: string;
            name: string;
            description: string;
            condition: string;
            image: string;
            section: string;
            sectionName: string;
            sectionOrder: number;
            order: number;
            type: string;
            outdated: boolean;
            tiers: {
                name: string;
                image: string;
            }[];
            count: number;
        };
        /**
         * @description An aspect a vehicle is read along. Five come from its characteristics; playstyle comes from how the server actually plays it.
         * @enum {string}
         */
        tankAxisField: "firepower" | "gun-handling" | "mobility" | "survivability" | "concealment" | "playstyle";
        /** @description On a windowed list (`days` or `battles`), each vehicle's whole record, aligned with the rows: what the window's figures are read against. Null on the career list. */
        TankCareerColumns: {
            battles: (number | null)[] | null;
            avgDamage: (number | null)[] | null;
            avgXp: (number | null)[] | null;
            winrate: (number | null)[] | null;
            wn7: (number | null)[] | null;
            wn8: (number | null)[] | null;
            wnx: (number | null)[] | null;
        } | null;
        TankChangesResponse: {
            versions: components["schemas"]["TankChangesVersion"][];
        };
        /** @description Every tank a game version rebalanced, newest first, heaviest-hit tank first. */
        TankChangesVersion: {
            gameVersion: string;
            /** Format: date-time */
            capturedAt: Date;
            tanks: components["schemas"]["ChangedTank"][];
        };
        /** @description The mountable catalogues shared by the compared vehicles, described once: every device, directive, consumable and crew skill any of them can mount. Each vehicle references them by key. */
        TankCompareCatalog: {
            equipment: components["schemas"]["loadoutEquipment"][];
            directives: components["schemas"]["loadoutDirective"][];
            consumables: components["schemas"]["loadoutConsumable"][];
            crewSkills: components["schemas"]["crewSkill"][];
        };
        /** @description One column of a comparison: a vehicle's identity, what it is made of, what it can mount, and its server-average performance. */
        TankCompareVehicle: {
            tankId: number;
            /** @description Canonical slug. Callers that reached a vehicle through a legacy id or wrong-case slug should redirect to it. It carries no client suffix: `client` below says which one this column is. */
            slug: string;
            /**
             * @description The game client this column was read on. `ct` when the query asked for it, and always for a vehicle that exists only on the test client.
             * @enum {string}
             */
            client: "live" | "ct";
            /** @description Which column this is among those showing the same vehicle on the same client, counted from 1. Above 1 when the comparison holds one vehicle more than once, which is how the same tank is compared under two setups: the query asks for it by suffixing the position (`is-7,is-7~2`) and every such column repeats the vehicle's data under its own number. */
            occurrence: number;
            /** @description The Common Test build available for this vehicle, e.g. `2.4.0.5415`. Null when no test is running or when it leaves the vehicle alone. */
            testVersion: string | null;
            meta: components["schemas"]["VehicleMeta"];
            /** @description The vehicle's top-configuration combat specification, same shape as the `/specifications` endpoints. */
            specs: string | null;
            modules: components["schemas"]["tankModuleNode"][];
            /** @description Every selectable module combination with its derived specs, so a column re-renders its characteristics from the modules picked on it. */
            configs: components["schemas"]["tankConfig"][];
            modes: components["schemas"]["vehicleMode"][];
            /** @description Which mechanic the vehicle's second state is, where it has one: siege, wheeled, dualGun, twinGun, turboshaftEngine, shellParamsSwitcher or lowChargeShot. Null for the vast majority of vehicles, which have no second state. */
            mechanic: string | null;
            /** @description The vehicle's equipment slots plus the catalogue keys it can mount, resolved against `catalog`. Null when the wot-src catalogue has nothing for it. */
            loadout: {
                slots: components["schemas"]["equipmentSlot"][];
                equipmentKeys: string[];
                directiveKeys: string[];
                consumableKeys: string[];
            } | null;
            /** @description The vehicle's crew composition plus the skill keys its members can train, resolved against `catalog.crewSkills`. */
            crew: {
                members: components["schemas"]["crewMember"][];
                skillKeys: string[];
            } | null;
            fieldMods: components["schemas"]["tankFieldMods"] | null;
            skillTree: components["schemas"]["tankSkillTree"] | null;
            stats: components["schemas"]["TankServerStats"] | null;
            moe: {
                mark1: number;
                mark2: number;
                mark3: number;
            } | null;
            mastery: {
                class3: number;
                class2: number;
                class1: number;
                ace: number;
            } | null;
            wn8Expected: {
                expDamage: number;
                expSpot: number;
                expFrag: number;
                expDef: number;
                expWinRate: number;
            } | null;
            wnxExpected: {
                damage: number;
                frags: number;
                spots: number;
                assist: number;
            } | null;
        };
        tankConfig: {
            /** @description The WG module ids mounted in this configuration, one per slot (null when the tank has no module of that class). */
            modules: {
                gun: number | null;
                turret: number | null;
                engine: number | null;
                chassis: number | null;
                radio: number | null;
            };
            /** @description The game client's own name for each module in this configuration. The geometry mirror publishes which piece a module draws under exactly these keys, so a viewer can show the gun a reader picked rather than the vehicle's first. */
            keys: {
                gun: string;
                turret: string;
                engine: string;
                chassis: string;
                radio: string;
            };
            /** @description The full combat specification for this module combination, same shape as the top-level `specs` row. */
            specs: string;
        };
        tankCrew: {
            members: components["schemas"]["crewMember"][];
            skills: components["schemas"]["crewSkill"][];
        };
        /** @description Everything the tank page renders: identity, best players per rating metric, server averages, WN8/WNX expected values, combat specs, Marks of Excellence/Mastery (current and history) and the research path. */
        TankDetail: {
            tankId: number;
            /** @description Canonical slug. Callers that reached the tank through a legacy id or wrong-case slug should redirect to it. */
            slug: string;
            meta: components["schemas"]["VehicleMeta"];
            topByMetric: components["schemas"]["tankDetailTopByMetric"];
            serverStats: components["schemas"]["TankServerStats"] | null;
            wn8Expected: {
                expDamage: number;
                expSpot: number;
                expFrag: number;
                expDef: number;
                expWinRate: number;
            } | null;
            wnxExpected: {
                damage: number;
                frags: number;
                spots: number;
                assist: number;
            } | null;
            specs: string | null;
            moe: {
                mark1: number;
                mark2: number;
                mark3: number;
            } | null;
            mom: {
                class3: number;
                class2: number;
                class1: number;
                ace: number;
            } | null;
            researchPath: {
                lineage: components["schemas"]["researchPathItem"][];
                next: components["schemas"]["researchPathItem"][];
            } | null;
            /** @description The vehicle this one was made from, where the game client says it is one: a reissue or event variant drawing another tank's meshes, or a reskin shipping its own and pointing every hit tester at another tank's armour. Null where the vehicle stands on its own, and where the two share a name. */
            basedOn: {
                name: string;
                slug: string;
            } | null;
            /** @description The module research DAG (nodes with unlock edges), in-game row order (gun, turret, engine, suspension, radio) then XP cost. Empty for tanks WG's Tankopedia doesn't detail. */
            modules: components["schemas"]["tankModuleNode"][];
            /** @description Every selectable module combination with its full derived specs, so the page re-renders the characteristics from the modules the user picks. Empty when the wot-src catalogue has nothing for the tank (the page shows the static stock specs). */
            configs: components["schemas"]["tankConfig"][];
            /** @description The tank's Equipment 2.0 slots and every compatible device (with effects), so the page can apply equipment to the characteristics. Null when the wot-src catalogue has nothing for the tank. */
            loadout: components["schemas"]["tankLoadout"] | null;
            /** @description The tank's crew composition and the crew-skill catalogue (name, icon, role, per-level spec effects), so the page can apply crew skills to the characteristics. Null when WG has no crew for the vehicle. */
            crew: components["schemas"]["tankCrew"] | null;
            /** @description The tank's field modifications (post progression): the level steps with their stat effects and dual-modification choices. Null below tier VI or when the wot-src catalogue has nothing for the tank. */
            fieldMods: components["schemas"]["tankFieldMods"] | null;
            /** @description The tank's vehicle skill tree (the tier-XI 'upgrades'): the node graph with each node's stat effects and 2D layout. Null for every tier <= X vehicle (which uses field modifications instead). */
            skillTree: components["schemas"]["tankSkillTree"] | null;
            /** @description The alternate driving modes the vehicle can switch into (siege for Swedish TDs, rapid for wheeled vehicles), each as ratio factors over the base spec plus any gun-arc override. Empty for the vast majority of vehicles, which have no mode. */
            modes: components["schemas"]["vehicleMode"][];
            /** @description Which mechanic the vehicle's second state is, where it has one: siege, wheeled, dualGun, twinGun, turboshaftEngine, shellParamsSwitcher or lowChargeShot. The client tags all of them the same way, so this is what tells them apart. Null for the vast majority of vehicles, which have no second state. */
            mechanic: string | null;
            /** @description Why the game refuses to let this vehicle be dressed, null for the vast majority, which take any paint they are offered. */
            paintLock: components["schemas"]["paintLockField"] | null;
            moeHistory: {
                day: string;
                mark1: number;
                mark2: number;
                mark3: number;
            }[];
            momHistory: {
                day: string;
                class3: number;
                class2: number;
                class1: number;
                ace: number;
            }[];
            /** @description Whether the tank has anything on its History tab: a recorded characteristic change, or a known lifecycle event (release / dev). Drives the History tab's visibility. */
            hasHistory: boolean;
            /**
             * @description Which game client these characteristics were read from. Only the vehicle's own data follows it: server stats, marks and best players always come from the region's live client, since a test server has no players to measure.
             * @enum {string}
             */
            client: "live" | "ct";
            /** @description The Common Test build that rebalances this tank, e.g. `2.4.0.5415`. Null when no test is running or when this one leaves the vehicle alone. Present whichever client the payload is for, so a caller can offer the other one. */
            testVersion: string | null;
            /** @description The vehicle's page in the region's Premium Shop, when that shop sells it today. Null when it is not on sale there. Read from the region's own Tankopedia (China: from its shop) every few hours, so a sale that has just started can be missing for that long. */
            shopUrl?: string | null;
            /** @description The price the region's shop publishes for the vehicle. Only China's shop publishes one, so it is null elsewhere, where the hero estimates the price from the gold cost instead. */
            shopPrice?: {
                /** @description What the shop charges, in `currency`. */
                amount: number;
                /** @description ISO 4217 code, e.g. `CNY`. */
                currency: string;
            } | null;
            /** @description The community's verdict in three figures, for the hero badge and the page's structured data. The full breakdown is on `/ratings`. */
            rating: {
                /** @description Plain mean of the community's Overall stars, 1 to 5. */
                overall: number | null;
                votes: number;
                reviewCount: number;
            };
            /** @description Which build of the geometry mirror the 3D hero should read this vehicle at, so it uses the one this payload was resolved against instead of resolving its own. Two answers that drift apart mean the vehicle is downloaded twice. Null for a vehicle the mirror does not carry, which is drawn from a photograph. */
            model: {
                /** @description The build of the geometry mirror this vehicle should be read at, as a CDN root pinned to a commit. The viewer uses this one rather than resolving a build of its own: two answers that drift apart mean the vehicle is downloaded twice. */
                root: string;
                /** @description Where the vehicle's files sit under `vehicles/`. Unguessable from the code: the nation folder is not the nation the scripts name, and a quarter of the catalogue draws from another vehicle's meshes. */
                path: string;
                /** @description The 3D style this vehicle is issued already wearing, where it is issued one. Most reward vehicles ship no geometry of their own, so `path` points at the tank underneath and this is the rest of the answer. */
                worn: string | null;
                /** @description The vehicle's meshes, as absolute URLs on the build above. Empty when the mirror would not answer for its manifest, which costs the head start and nothing else. */
                geometry: string[];
                /** @description The maps those meshes wear, at the standard definition the hero opens on. The client's shared micro-grain is deliberately absent: it is six megabytes, every vehicle names it, and the viewer stands the tank up without it. */
                textures: string[];
            } | null;
            /** @description The vehicles that are this one under another name: declared made from the same vehicle by the game client AND equal on every characteristic (the Dream Chaser is the SDP wz 66 Grom). Wargaming keeps a separate record for each id. Only twins with server stats, most played first. Empty for a vehicle that stands alone. */
            twins: components["schemas"]["tankDetailTwin"][];
            /** @description `topByMetric` and `serverStats` read across this vehicle and its `twins`. A player who owns several keeps their best row, tagged with the vehicle it was earned on. Null when there are no twins. */
            withTwins: {
                topByMetric: components["schemas"]["tankDetailTopByMetric"];
                serverStats: components["schemas"]["TankServerStats"] | null;
            } | null;
        };
        /** @description Everything the tank page renders: identity, best players per rating metric, server averages, WN8/WNX expected values, combat specs, Marks of Excellence/Mastery (current and history) and the research path. */
        TankDetailResponse: {
            tankId: number;
            /** @description Canonical slug. Callers that reached the tank through a legacy id or wrong-case slug should redirect to it. */
            slug: string;
            meta: components["schemas"]["VehicleMeta"];
            topByMetric: components["schemas"]["tankDetailTopByMetric"];
            serverStats: components["schemas"]["TankServerStats"] | null;
            wn8Expected: {
                expDamage: number;
                expSpot: number;
                expFrag: number;
                expDef: number;
                expWinRate: number;
            } | null;
            wnxExpected: {
                damage: number;
                frags: number;
                spots: number;
                assist: number;
            } | null;
            specs: string | null;
            moe: {
                mark1: number;
                mark2: number;
                mark3: number;
            } | null;
            mom: {
                class3: number;
                class2: number;
                class1: number;
                ace: number;
            } | null;
            researchPath: {
                lineage: components["schemas"]["researchPathItem"][];
                next: components["schemas"]["researchPathItem"][];
            } | null;
            /** @description The vehicle this one was made from, where the game client says it is one: a reissue or event variant drawing another tank's meshes, or a reskin shipping its own and pointing every hit tester at another tank's armour. Null where the vehicle stands on its own, and where the two share a name. */
            basedOn: {
                name: string;
                slug: string;
            } | null;
            /** @description The module research DAG (nodes with unlock edges), in-game row order (gun, turret, engine, suspension, radio) then XP cost. Empty for tanks WG's Tankopedia doesn't detail. */
            modules: components["schemas"]["tankModuleNode"][];
            /** @description Every selectable module combination with its full derived specs, so the page re-renders the characteristics from the modules the user picks. Empty when the wot-src catalogue has nothing for the tank (the page shows the static stock specs). */
            configs: components["schemas"]["tankConfig"][];
            /** @description The tank's Equipment 2.0 slots and every compatible device (with effects), so the page can apply equipment to the characteristics. Null when the wot-src catalogue has nothing for the tank. */
            loadout: components["schemas"]["tankLoadout"] | null;
            /** @description The tank's crew composition and the crew-skill catalogue (name, icon, role, per-level spec effects), so the page can apply crew skills to the characteristics. Null when WG has no crew for the vehicle. */
            crew: components["schemas"]["tankCrew"] | null;
            /** @description The tank's field modifications (post progression): the level steps with their stat effects and dual-modification choices. Null below tier VI or when the wot-src catalogue has nothing for the tank. */
            fieldMods: components["schemas"]["tankFieldMods"] | null;
            /** @description The tank's vehicle skill tree (the tier-XI 'upgrades'): the node graph with each node's stat effects and 2D layout. Null for every tier <= X vehicle (which uses field modifications instead). */
            skillTree: components["schemas"]["tankSkillTree"] | null;
            /** @description The alternate driving modes the vehicle can switch into (siege for Swedish TDs, rapid for wheeled vehicles), each as ratio factors over the base spec plus any gun-arc override. Empty for the vast majority of vehicles, which have no mode. */
            modes: components["schemas"]["vehicleMode"][];
            /** @description Which mechanic the vehicle's second state is, where it has one: siege, wheeled, dualGun, twinGun, turboshaftEngine, shellParamsSwitcher or lowChargeShot. The client tags all of them the same way, so this is what tells them apart. Null for the vast majority of vehicles, which have no second state. */
            mechanic: string | null;
            /** @description Why the game refuses to let this vehicle be dressed, null for the vast majority, which take any paint they are offered. */
            paintLock: components["schemas"]["paintLockField"] | null;
            moeHistory: {
                day: string;
                mark1: number;
                mark2: number;
                mark3: number;
            }[];
            momHistory: {
                day: string;
                class3: number;
                class2: number;
                class1: number;
                ace: number;
            }[];
            /** @description Whether the tank has anything on its History tab: a recorded characteristic change, or a known lifecycle event (release / dev). Drives the History tab's visibility. */
            hasHistory: boolean;
            /**
             * @description Which game client these characteristics were read from. Only the vehicle's own data follows it: server stats, marks and best players always come from the region's live client, since a test server has no players to measure.
             * @enum {string}
             */
            client: "live" | "ct";
            /** @description The Common Test build that rebalances this tank, e.g. `2.4.0.5415`. Null when no test is running or when this one leaves the vehicle alone. Present whichever client the payload is for, so a caller can offer the other one. */
            testVersion: string | null;
            /** @description The vehicle's page in the region's Premium Shop, when that shop sells it today. Null when it is not on sale there. Read from the region's own Tankopedia (China: from its shop) every few hours, so a sale that has just started can be missing for that long. */
            shopUrl?: string | null;
            /** @description The price the region's shop publishes for the vehicle. Only China's shop publishes one, so it is null elsewhere, where the hero estimates the price from the gold cost instead. */
            shopPrice?: {
                /** @description What the shop charges, in `currency`. */
                amount: number;
                /** @description ISO 4217 code, e.g. `CNY`. */
                currency: string;
            } | null;
            /** @description The community's verdict in three figures, for the hero badge and the page's structured data. The full breakdown is on `/ratings`. */
            rating: {
                /** @description Plain mean of the community's Overall stars, 1 to 5. */
                overall: number | null;
                votes: number;
                reviewCount: number;
            };
            /** @description Which build of the geometry mirror the 3D hero should read this vehicle at, so it uses the one this payload was resolved against instead of resolving its own. Two answers that drift apart mean the vehicle is downloaded twice. Null for a vehicle the mirror does not carry, which is drawn from a photograph. */
            model: {
                /** @description The build of the geometry mirror this vehicle should be read at, as a CDN root pinned to a commit. The viewer uses this one rather than resolving a build of its own: two answers that drift apart mean the vehicle is downloaded twice. */
                root: string;
                /** @description Where the vehicle's files sit under `vehicles/`. Unguessable from the code: the nation folder is not the nation the scripts name, and a quarter of the catalogue draws from another vehicle's meshes. */
                path: string;
                /** @description The 3D style this vehicle is issued already wearing, where it is issued one. Most reward vehicles ship no geometry of their own, so `path` points at the tank underneath and this is the rest of the answer. */
                worn: string | null;
                /** @description The vehicle's meshes, as absolute URLs on the build above. Empty when the mirror would not answer for its manifest, which costs the head start and nothing else. */
                geometry: string[];
                /** @description The maps those meshes wear, at the standard definition the hero opens on. The client's shared micro-grain is deliberately absent: it is six megabytes, every vehicle names it, and the viewer stands the tank up without it. */
                textures: string[];
            } | null;
            /** @description The vehicles that are this one under another name: declared made from the same vehicle by the game client AND equal on every characteristic (the Dream Chaser is the SDP wz 66 Grom). Wargaming keeps a separate record for each id. Only twins with server stats, most played first. Empty for a vehicle that stands alone. */
            twins: components["schemas"]["tankDetailTwin"][];
            /** @description `topByMetric` and `serverStats` read across this vehicle and its `twins`. A player who owns several keeps their best row, tagged with the vehicle it was earned on. Null when there are no twins. */
            withTwins: {
                topByMetric: components["schemas"]["tankDetailTopByMetric"];
                serverStats: components["schemas"]["TankServerStats"] | null;
            } | null;
        };
        tankDetailTopByMetric: {
            wn7: components["schemas"]["topTankPlayer"][];
            wn8: components["schemas"]["topTankPlayer"][];
            wnx: components["schemas"]["topTankPlayer"][];
            /** Format: date-time */
            computedAt: Date | null;
        };
        tankDetailTwin: {
            tankId: number;
            slug: string;
            name: string;
            /** @description Players the nightly pass ranked on that vehicle. */
            players: number;
        };
        /** @description A tank's economics: purchase price (credits / gold), shell and ammo cost, research XP from its direct parent, and total free XP to reach it from a tier 1 (cheapest path, prerequisite modules included). */
        TankEconomics: {
            buyCredits: number | null;
            buyGold: number | null;
            shellCost: number | null;
            ammoCost: number | null;
            researchXp: number | null;
            totalFreeXp: number | null;
            freeXpByTier: {
                [key: string]: number;
            } | null;
        };
        TankEconomicsResponse: {
            results: components["schemas"]["TankEconRow"][];
        };
        /** @description A tank's identity and economics. */
        TankEconRow: {
            identity: components["schemas"]["TankIdentity"];
            economics: components["schemas"]["TankEconomics"] | null;
        };
        tankFieldMods: {
            /** @description The post-progression tree: the vehicle's role or its own special tree. */
            treeKey: string;
            steps: components["schemas"]["fieldModStep"][];
        };
        TankHistoryResponse: {
            tankId: number;
            slug: string;
            versions: components["schemas"]["TankHistoryVersion"][];
            /** @description The Common Test build these pending changes were read from. */
            testVersion: string | null;
            testChanges: {
                field: string;
                previous: number | null;
                next: number | null;
            }[];
            /** @description The game version the tank first appeared as a dev stub (placeholder stats, before balancing), or null when it predates our version tracking. */
            devVersion: string | null;
            /** Format: date-time */
            devAt: Date | null;
            /** @description The game version the tank was released in (its first real spec), or null when it predates our version tracking. */
            releasedVersion: string | null;
            /** Format: date-time */
            releasedAt: Date | null;
        };
        /** @description The characteristic changes a game version made to a tank, with when they were recorded. */
        TankHistoryVersion: {
            gameVersion: string;
            /** Format: date-time */
            capturedAt: Date;
            changes: components["schemas"]["TankSpecChange"][];
        };
        /** @description A vehicle's identity: tier, class, nation, names, tag, premium/reward flags, role and icon URLs. */
        TankIdentity: {
            tankId: number;
            slug: string;
            tier: number;
            type: string;
            nation: string;
            name: string;
            shortName: string;
            tag: string;
            isPremium: boolean;
            isReward: boolean;
            /** @description Only on the Common Test client, not yet released. */
            isCommonTest: boolean;
            /** @description Not a vehicle at all (training-room dummy, story-mode prop). Always false here: these are excluded from the catalogue. */
            isHidden: boolean;
            /** @description The part an event's bot plays in it, as the game tags it ("boss", "sentry", ...). Null for every vehicle a player drives. */
            eventRole: string | null;
            /** @description The parallel catalogue this vehicle comes from, spelled as the suffix its name ends with ("IGR" for the retired cybercafe reissues), or "EVENT" for a vehicle that exists only inside an event mode, whose name carries no suffix. Null for a normal vehicle. */
            variant: string | null;
            /** @description How many characteristics the current Common Test build changes on this vehicle; 0 when none. */
            testChanges?: number;
            role: string | null;
            contourIcon: string | null;
            bigIcon: string | null;
        };
        tankLoadout: {
            slots: components["schemas"]["equipmentSlot"][];
            equipment: components["schemas"]["loadoutEquipment"][];
            /** @description Directives (battle boosters) that enhance a compatible device, each tied to its equipment; applied on top of the mounted equipment. */
            directives: components["schemas"]["loadoutDirective"][];
            /** @description The consumables the vehicle can mount (repair/first-aid kits, extinguishers, food, fuel, ...) in three generic slots. */
            consumables: components["schemas"]["loadoutConsumable"][];
        };
        TankLoadoutsResponse: {
            tankId: number;
            /**
             * @description The battle mode every figure below was counted in.
             * @enum {string}
             */
            mode: "random" | "onslaught" | "skirmish" | "advance";
            /** @description Every mode's own sample for this vehicle, whichever mode was asked for, so a caller can pick a mode that holds something. */
            modes: {
                /**
                 * @description A battle mode the vehicle can be counted in.
                 * @enum {string}
                 */
                mode: "random" | "onslaught" | "skirmish" | "advance";
                players: number;
                battles: number;
            }[];
            /** @description Players in this mode. Every share in this payload is over this number, so a share should never be read without it. */
            sample: number;
            /** @description Their battles, which the performance figures are counted over. */
            battles: number;
            items: components["schemas"]["LoadoutItemUsage"][];
            crewSkills: components["schemas"]["LoadoutCrewSkillUsage"][];
            setups: components["schemas"]["LoadoutPopularSetup"][];
            ammo: {
                battles: number;
                /** @description Mean share of the rack bought with gold, 0 to 1, per battle rather than per round. Null while no counted battle carries a premium round, since the flag it is read from may simply not have been reported. */
                premiumShare: number | null;
                shellsLoaded: number | null;
            };
            topPlayers: components["schemas"]["TankTopPlayer"][];
            topBattles: components["schemas"]["TankTopBattle"][];
            /**
             * Format: date-time
             * @description Newest battle counted, so a reader can see how current this is.
             */
            updatedAt: Date | null;
        };
        tankMarkHolder: {
            /** @description Place in the vehicle's ranking, from 1, across the levels: every listed three-mark holder ranks above every two-mark one, and the ones running the unicum.gg mod lead them. */
            rank: number;
            /** @description Marks of Excellence on the gun: 1, 2 or 3. */
            marks: number;
            account_id: number;
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            /** @description Battles on this vehicle. */
            battles: number;
            /** @description Damage dealt per battle. */
            avg_damage: number;
            /** @description Spotting and tracking assistance per battle. */
            avg_assist: number;
            /** @description Win rate on this vehicle, 0-100. */
            winrate: number;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Battles on this vehicle at the first snapshot already carrying this many marks: an upper bound on the battles the mark took. Marks are read from Wargaming's portal now and then, so it can have landed at any point since the read before. */
            marked_by: number;
            /** @description Whether an earlier snapshot showed fewer marks. False means the mark was already there the first time the vehicle was seen, so marked_by is when tracking began rather than when the mark was earned. */
            mark_observed: boolean;
            /**
             * Format: date-time
             * @description When the mark was in our data at the latest: the snapshot marked_by was read from, or the moment we recorded the mark if that is earlier. An upper bound on when it was earned, since Wargaming dates a mark nowhere and we learn of one when we read the portal; with mark_observed false it is when we first saw the mark, which may be long after it was earned. Null when nothing dates it.
             */
            marked_at: Date | null;
            /** @description The mark percentage, 0-100, as the player's own garage last reported it through the unicum.gg mod: the standing of the third mark for a three-mark holder, the way to the next mark below that. Null for players not running it. */
            mark_percent: number | null;
            is_verified: boolean;
            is_supporter: boolean;
            twitch_login: string | null;
            tournament_wins: number;
            tournament_featured_wins: number;
            tournament_best_title: string | null;
        };
        /** @description How many players we know to hold at least one, two and three marks on the vehicle, listed or not, whatever their number of battles. */
        tankMarkHolderCounts: {
            mark1: number;
            mark2: number;
            mark3: number;
        };
        TankMarkHolders: {
            /** @description Up to 500 holders, with no minimum number of battles: first the three-mark holders running the unicum.gg mod, by mark_percent descending (every one of them, even past the 500), then the three-mark holders who took the fewest battles to earn it (marked_by, ascending, ties broken on combined damage per battle), then the two-mark and one-mark holders the same way where there are not enough three-mark ones to fill the list. */
            holders: components["schemas"]["tankMarkHolder"][];
            counts: components["schemas"]["tankMarkHolderCounts"];
        };
        TankMarkHoldersMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description The signed-in player as a row of the holders list, at their place in it however deep. Null when signed out, on another server, or holding no mark we have read on this vehicle. */
            holder: components["schemas"]["tankMarkHolder"] | null;
            /** @description Whether that place is one of the listed holders. */
            listed: boolean;
            /** @description Battles on this vehicle when the player holds no mark on it, null otherwise or when they never drove it. */
            battles: number | null;
        };
        /** @description Where the account's own combined damage sits against the region's three Marks of Excellence bars on each vehicle: `combined` over `markN` is how much of that mark's bar the player's average covers, and 1 or more means it already clears it. A vehicle's entry is absent (null in every column) where no honest reading exists: below tier 5 (the game awards no marks there), under 25 battles on the vehicle, or when the region has no usable bars for it. This is an average against a published bar, never the game's own rolling-window progress, which is `moePercent`. The whole object is null when no vehicle in the garage has a comparison. */
        TankMarkReachColumns: {
            combined: (number | null)[] | null;
            battles: (number | null)[] | null;
            /**
             * @description Which average `combined` was taken over, per vehicle: the last 30 days when the vehicle saw enough battles, its lifetime otherwise. Null where no comparison exists for that vehicle.
             * @enum {string|null}
             */
            window: "recent" | "lifetime" | null;
            mark1: (number | null)[] | null;
            mark2: (number | null)[] | null;
            mark3: (number | null)[] | null;
        } | null;
        /** @description The combined-damage thresholds for the 1st, 2nd and 3rd Marks of Excellence on a tank, mirrored per region. */
        TankMarksOfExcellence: {
            mark1: number | null;
            mark2: number | null;
            mark3: number | null;
        };
        /** @description The XP thresholds for the 3rd/2nd/1st Class and Ace Tanker Mark of Mastery badges on a tank, mirrored per region. */
        TankMarksOfMastery: {
            class3: number | null;
            class2: number | null;
            class1: number | null;
            ace: number | null;
        };
        TankMasteryResponse: {
            results: components["schemas"]["TankMasteryRow"][];
        };
        /** @description A tank's identity and Marks of Mastery. */
        TankMasteryRow: {
            identity: components["schemas"]["TankIdentity"];
            mastery: components["schemas"]["TankMarksOfMastery"] | null;
        };
        tankModuleNode: {
            moduleId: number;
            /** @description WG module class: vehicleChassis, vehicleTurret, vehicleGun, vehicleEngine or vehicleRadio. */
            type: string;
            name: string;
            tier: number | null;
            image: string | null;
            /** @description True for the stock module the tank ships with. */
            isDefault: boolean;
            priceXp: number;
            priceCredit: number;
            /** @description Module ids this one unlocks (edges may cross classes, e.g. a turret unlocking a gun). */
            nextModules: number[];
            /** @description Vehicle ids this module's research opens up. */
            nextTanks: number[];
            /** @description Reference stats for the module (WG default profile), tagged by class via `kind`. */
            stats: components["schemas"]["moduleStats"] | null;
            /** @description Every vehicle that can mount this module, highest tier first. */
            tanks: components["schemas"]["moduleTankRef"][];
        };
        TankMoeResponse: {
            results: components["schemas"]["TankMoeRow"][];
        };
        /** @description A tank's identity and Marks of Excellence. */
        TankMoeRow: {
            identity: components["schemas"]["TankIdentity"];
            moe: components["schemas"]["TankMarksOfExcellence"] | null;
        };
        TankPerfResponse: {
            results: components["schemas"]["TankPerfRow"][];
        };
        /** @description A tank's identity and server performance. */
        TankPerfRow: {
            identity: components["schemas"]["TankIdentity"];
            stats: components["schemas"]["TankServerStats"] | null;
        };
        TankRateBody: {
            /** @description How good the tank is, all considered. */
            overall: components["schemas"]["stars"];
            /** @description How much the voter enjoys playing it. */
            fun: components["schemas"]["stars"];
            firepower?: components["schemas"]["stars"] | null;
            armour?: components["schemas"]["stars"] | null;
            mobility?: components["schemas"]["stars"] | null;
            gunHandling?: components["schemas"]["stars"] | null;
            concealment?: components["schemas"]["stars"] | null;
            beginnerFriendliness?: components["schemas"]["stars"] | null;
            versatility?: components["schemas"]["stars"] | null;
            /** @description A written opinion, queued for moderation rather than published. Send null to withdraw one previously written; leaving the field out entirely keeps whatever is already there. Measured after whitespace is collapsed. */
            review?: string | null;
            /** @description Publish the written opinion without the author's name. The record it rests on (battles, win rate, damage, the account's rating) is published either way, since that is what makes a review worth reading. Leaving the field out keeps whatever was chosen before, so a caller sending only new stars cannot put a name back on a review published without one. */
            anonymous?: boolean;
        };
        TankRateRefusedResponse: {
            /** @enum {string} */
            error: "not_eligible";
            block: components["schemas"]["ratingBlockField"] | null;
            required: number;
            battles: number | null;
        };
        TankRateResponse: {
            ok: boolean;
            /** @description Whether the caller has a Discord account linked, which is what lets a moderator's verdict reach them as a direct message. False is not an error: the review is queued either way and the site shows its status. */
            discordLinked: boolean;
            /** @description What became of the written opinion. Distinguishes text newly queued from text that was already published, still pending, previously rejected, or dropped because written opinions are closed. A boolean here would have claimed 'with a moderator' about prose that was rejected weeks ago. */
            review: components["schemas"]["reviewOutcomeField"];
        };
        TankRateReviewLengthResponse: {
            /** @enum {string} */
            error: "review_length";
            min: number;
            max: number;
        };
        TankRateWithdrawResponse: {
            ok: boolean;
            removed: boolean;
        };
        /**
         * @description An axis a vehicle is rated on.
         * @enum {string}
         */
        tankRatingAxisField: "overall" | "fun" | "firepower" | "armour" | "mobility" | "gunHandling" | "concealment" | "beginnerFriendliness" | "versatility";
        TankRatingBoardResponse: {
            results: components["schemas"]["TankRatingRow"][];
            /** @description Votes cast across every vehicle, for the board's header. */
            totalVotes: number;
            ratedTanks: number;
            /**
             * Format: date-time
             * @description When the rollup behind the shrunk means and the hype column was last recomputed.
             */
            computedAt: Date | null;
        };
        /** @description Daily rating sample for one player on one vehicle: the value carried by every battle fought on it, and the value of the battles fought that day. */
        TankRatingHistoryPoint: {
            day: string;
            lifetime: components["schemas"]["ratingMetricValues"];
            session: components["schemas"]["ratingMetricValues"];
        };
        TankRatingMeResponse: {
            signedIn: boolean;
            /** @description The server the caller votes on, read from their own account rather than from the path. Null when signed out. */
            votingRegion: ("eu" | "na" | "asia" | "cn") | null;
            eligible: boolean;
            block: components["schemas"]["ratingBlockField"] | null;
            /** @description Battles on the tank an account needs before it may rate it. */
            required: number;
            record: components["schemas"]["voterRecord"] | null;
            player: components["schemas"]["voterProfile"] | null;
            rating: components["schemas"]["ownRating"] | null;
            /** @description Whether written opinions are being accepted. False closes the text field and leaves the stars working, since they need no moderation. */
            reviewsOpen: boolean;
        };
        /** @description A vehicle's community verdict, next to how it actually performs. */
        TankRatingRow: {
            identity: components["schemas"]["TankIdentity"];
            votes: number;
            /** @description Published written opinions on this vehicle. */
            reviews: number;
            /** @description Plain mean of the Overall stars, 1 to 5. */
            overall: number | null;
            fun: number | null;
            /** @description The Overall mean shrunk towards the site-wide average. Sort on this, not on the plain mean, or the top of the board is whichever tank three people rated. */
            overallBayes: number | null;
            funBayes: number | null;
            /** @description How far apart the voters sit. High marks a divisive tank. */
            overallStddev: number | null;
            /** @description Where the community ranks it among the rated vehicles of its own tier, 0 to 1. */
            perceivedPercentile: number | null;
            /** @description Where its measured win rate ranks it among that same set, 0 to 1. Null until the tier has enough rated vehicles for a rank to mean anything. */
            measuredPercentile: number | null;
            /** @description Perceived minus measured. Positive means the community rates it above what it does, negative below. */
            hype: number | null;
        };
        TankRatingsResponse: {
            tankId: number;
            votes: number;
            /** @description Plain mean of the Overall stars, 1 to 5. */
            overall: number | null;
            fun: number | null;
            /** @description The Overall mean shrunk towards the site-wide average, which is what the boards rank on so a four-vote tank cannot top them. Null until the rollup cron has run. */
            overallBayes: number | null;
            funBayes: number | null;
            overallStddev: number | null;
            /** @description How far apart the voters sit. Null under ten votes, where a spread is noise rather than a disagreement. */
            consensus: components["schemas"]["ratingConsensusField"] | null;
            overallDistribution: components["schemas"]["StarBar"][];
            funDistribution: components["schemas"]["StarBar"][];
            brackets: components["schemas"]["bracketVerdict"][];
            regions: components["schemas"]["RegionVerdict"][];
            axes: components["schemas"]["axisVerdict"][];
            /** @description How many voters filled in the optional axes, always far fewer than the headline count. */
            axisVotes: number;
            /** @description Mean battles on the tank across everyone who voted: whether this average was formed by people who play it. */
            avgVoterBattles: number | null;
            /** @description Where the community's verdict sits among the rated vehicles of the same tier, 0 to 1. */
            perceivedPercentile: number | null;
            /** @description Where the tank's measured win rate sits among that same set, 0 to 1. Both halves are ranked over the rated vehicles of the tier so their difference is in one unit. */
            measuredPercentile: number | null;
            /** @description Perceived minus measured. Positive means the community rates it above what it actually does. */
            hype: number | null;
            reviews: components["schemas"]["tankReview"][];
            /** @description Published written opinions in total. Not the length of `reviews`, which is capped. */
            reviewCount: number;
        };
        /** @description Vehicle row (additional fields may be present). */
        TankResolved: {
            tank_id: number;
            slug: string;
            name: string;
            short_name: string;
            tier: number;
            nation: string;
            type: string;
        };
        tankReview: {
            id: number;
            /** @description The author, or null when they asked for their name to be left off this one. The record below is unaffected: what makes a review worth reading is the battles behind it, and those are published either way. */
            nickname: string | null;
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            overall: number;
            fun: number;
            /** @description The author's battles on this tank when they wrote it. */
            battles: number;
            winrate: number | null;
            avgDamage: number | null;
            marksOnGun: number | null;
            bracket: components["schemas"]["voterBracketField"];
            playerWn8: number | null;
            /** @description Client version the opinion was formed under, so a reader can see it predates a rebalance. */
            gameVersion: string | null;
            body: string;
            /** Format: date-time */
            createdAt: Date;
        };
        /**
         * @description Where a written opinion stands in moderation.
         * @enum {string}
         */
        tankReviewStatusField: "none" | "pending" | "approved" | "rejected";
        TanksBoardCoverage: {
            /** @description Accounts the board ranks: those whose tanks we have read. */
            ranked: number;
            /** @description Accounts that clear the board's battle floor at all. */
            tracked: number;
            /** @description Accounts with a verified garage, the ones a `garage` figure exists for. */
            verified: number;
            /** @description Battles an account needs before it is ranked here. */
            min_battles: number;
            /** Format: date-time */
            newest: Date | null;
            /** Format: date-time */
            oldest: Date | null;
        };
        TanksBoardLanguageStats: {
            code: string;
            total: number;
            /** @description Accounts whose inferred set is exactly this language, with no co-dominant second one. */
            strict: number;
        };
        TanksBoardMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description The signed-in player as a board row, null when signed out, on another server, or not on this board. */
            player: components["schemas"]["TanksBoardSummary"] | null;
        };
        TanksBoardResponse: {
            results: components["schemas"]["TanksBoardSummary"][];
            tiers: number[];
            languages: components["schemas"]["TanksBoardLanguageStats"][];
            coverage: components["schemas"]["TanksBoardCoverage"];
        };
        /** @description Tanks leaderboard row. */
        TanksBoardSummary: {
            account_id: number;
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            battles: number;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Personal Rating, Wargaming's own account figure. */
            pr: number | null;
            /** @description World of Tanks Rating, Wargaming's own account figure. */
            wtr: number | null;
            /** @description WN7 over the last 30 days. Null for an account with no battle inside that window. */
            wn7_30d: number | null;
            /** @description WN8 over the last 30 days. Null for an account with no battle inside that window. */
            wn8_30d: number | null;
            /** @description WNX over the last 30 days. Null for an account with no battle inside that window. */
            wnx_30d: number | null;
            /** @description Battles played over the last 30 days, behind the three ratings above. */
            battles_30d: number | null;
            /** @description Tanks the account has played at least one battle in, every tier, sold ones included: what Wargaming publishes about any account. */
            tanks: number;
            /** @description Tanks played per tier, index 0 holding tier 1. Every tier column the board draws is read out of this. */
            tanks_by_tier: number[];
            /** @description Tanks the account holds today, from its verified garage (a Wargaming sign-in or the unicum.gg mod), never-played ones included. Null for an account with no verified garage. Not what the board ranks on. */
            garage: number | null;
            /**
             * Format: date-time
             * @description The newest confirmation behind `garage`.
             */
            garage_verified_at: Date | null;
            /**
             * Format: date-time
             * @description When the account's tanks were last read.
             */
            measured_at: Date;
            /** @description Languages inferred from the account's clan history, dominant first. Empty for an account we hold no inference for. */
            languages: string[];
            is_verified?: boolean;
            is_supporter?: boolean;
            twitch_login?: string | null;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
        };
        /** @description Everything a side-by-side vehicle comparison renders: each vehicle's configurable data, the mountable catalogues they share, and the catalogue-wide spread of every characteristic. */
        TanksCompare: {
            /** @description The compared columns, in the requested order. A slug the catalogue doesn't know is dropped rather than failing the request, so the array can be shorter than the query. It is one entry per column rather than per vehicle, so a vehicle asked for twice appears twice, told apart by `occurrence`. */
            vehicles: components["schemas"]["TankCompareVehicle"][];
            catalog: components["schemas"]["TankCompareCatalog"];
            /** @description Where each specification sits across the whole vehicle catalogue, as its 5th (`low`) and 95th (`high`) percentile, keyed by specification field. Percentiles rather than min/max so a single outlier vehicle doesn't flatten the scale. Lets a client read a value as a position in the catalogue (and score a vehicle per category) rather than as a bare number. */
            ranges: {
                [key: string]: components["schemas"]["specRange"];
            };
        };
        /** @description Everything a side-by-side vehicle comparison renders: each vehicle's configurable data, the mountable catalogues they share, and the catalogue-wide spread of every characteristic. */
        TanksCompareResponse: {
            /** @description The compared columns, in the requested order. A slug the catalogue doesn't know is dropped rather than failing the request, so the array can be shorter than the query. It is one entry per column rather than per vehicle, so a vehicle asked for twice appears twice, told apart by `occurrence`. */
            vehicles: components["schemas"]["TankCompareVehicle"][];
            catalog: components["schemas"]["TankCompareCatalog"];
            /** @description Where each specification sits across the whole vehicle catalogue, as its 5th (`low`) and 95th (`high`) percentile, keyed by specification field. Percentiles rather than min/max so a single outlier vehicle doesn't flatten the scale. Lets a client read a value as a position in the catalogue (and score a vehicle per category) rather than as a bare number. */
            ranges: {
                [key: string]: components["schemas"]["specRange"];
            };
        };
        TankSearchChunk: unknown;
        TankSearchResponse: {
            results: components["schemas"]["TankSummary"][];
        };
        /** @description Server-wide performance for a tank, averaged over tracked players. moeN/momN are holder counts among tracked players; null until the by-tank cron has coverage. */
        TankServerStats: {
            players: number;
            avg_battles: number;
            total_battles: number | null;
            avg_damage: number;
            winrate: number;
            player_wr: number | null;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            avg_spots: number | null;
            avg_assist: number | null;
            kdr: number | null;
            hit_pct: number | null;
            pen_pct: number | null;
            avg_blocked: number | null;
            survival: number | null;
            moe1: number | null;
            moe2: number | null;
            moe3: number | null;
            mom_class3: number | null;
            mom_class2: number | null;
            mom_class1: number | null;
            mom_ace: number | null;
        };
        tankSkillTree: {
            rootStep: number;
            nodes: components["schemas"]["skillNode"][];
        };
        /** @description A change to one spec field (the tank_specs column name) between two game versions, with the raw before/after values. */
        TankSpecChange: {
            field: string;
            previous: number | null;
            next: number | null;
        };
        /** @description A tank's top-configuration combat specifications: firepower, gun handling, mobility, survivability, concealment and recon. Region-agnostic values. */
        TankSpecifications: {
            damage: number | null;
            moduleDamage: number | null;
            splashRadius: number | null;
            reload: number | null;
            rof: number | null;
            intraClipReload: number | null;
            dpm: number | null;
            penetration: number | null;
            caliber: number | null;
            shellVelocity: number | null;
            accuracy: number | null;
            aimTime: number | null;
            dispMoving: number | null;
            dispTankTraverse: number | null;
            dispTurretTraverse: number | null;
            dispAfterShot: number | null;
            dispWhileDamaged: number | null;
            gunArc: number | null;
            depression: number | null;
            elevation: number | null;
            speedForward: number | null;
            speedBackward: number | null;
            hullTraverse: number | null;
            turretTraverse: number | null;
            enginePower: number | null;
            powerWeight: number | null;
            terrainHard: number | null;
            terrainMedium: number | null;
            terrainSoft: number | null;
            health: number | null;
            engineHealth: number | null;
            engineFireChance: number | null;
            hullArmorFront: number | null;
            turretArmorFront: number | null;
            trackArmor: number | null;
            trackHealth: number | null;
            trackRepairTime: number | null;
            ammoRackHealth: number | null;
            weight: number | null;
            viewRange: number | null;
            radioRange: number | null;
            camoStill: number | null;
            camoMoving: number | null;
            camoStillFiring: number | null;
            camoMovingFiring: number | null;
        };
        /** @description A tank's identity and specifications. */
        TankSpecRow: {
            identity: components["schemas"]["TankIdentity"];
            specifications: components["schemas"]["TankSpecifications"] | null;
        };
        TankSpecsResponse: {
            results: components["schemas"]["TankSpecRow"][];
        };
        TankSpotlightResponse: {
            /** @description Up to eight vehicles: the Common Test's first, then each update's releases, newest update first and best tier first within one. */
            tanks: components["schemas"]["SpotlightTank"][];
        };
        /** @description Vehicle row (additional fields may be present). */
        TankSummary: {
            tank_id: number;
            name: string;
            short_name: string;
            tier: number;
            nation: string;
            type: string;
        };
        /** @description One player's best battle in this vehicle by damage dealt, with exactly what was fitted for it. One battle per player. Players who asked not to be shown are absent here while still counting towards every share above. */
        TankTopBattle: {
            player: components["schemas"]["TankTopBattlePlayer"];
            /** @description The battle, exactly as the player's own Battles tab answers it, loadout included. */
            battle: components["schemas"]["PlayerBattle"];
        };
        TankTopBattlePlayer: {
            nickname: string;
            accountId: number;
            clanTag: string | null;
            clanColor: string | null;
            isVerified: boolean;
            isSupporter: boolean;
            twitchLogin: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            onslaughtBestTier: string | null;
            onslaughtBestRank: number | null;
            onslaughtSeasons: number;
        };
        /** @description One of the best players in this vehicle among those whose battles are recorded, ranked on their career in it, with the loadout of their latest recorded battle in this mode. The top ten of each rating metric are included. Players who asked not to be shown are absent. */
        TankTopPlayer: {
            nickname: string;
            accountId: number;
            /** @description The vehicle their latest recorded battle and their career beside it are on: this one, or a twin with `twins=true`. */
            tankId: number;
            clanTag: string | null;
            clanColor: string | null;
            isVerified: boolean;
            isSupporter: boolean;
            twitchLogin: string | null;
            tournamentWins: number;
            tournamentFeaturedWins: number;
            tournamentBestTitle: string | null;
            onslaughtBestTier: string | null;
            onslaughtBestRank: number | null;
            onslaughtSeasons: number;
            /** @description Their whole record in this vehicle. */
            battles: number;
            winrate: number | null;
            avgDamage: number | null;
            /** @description WN7, WN8 and WNX over their whole record in this vehicle, which the ranking reads. */
            rating: components["schemas"]["ratings"];
            /** @description The recorded battle the loadout was read from: their latest in this mode. */
            loadoutBattle: {
                arenaUniqueId: string;
                /** Format: date-time */
                startedAt: Date;
            };
            /** @description By slot, a free slot as null. */
            equipment: (string | null)[];
            directives: (string | null)[];
            consumables: (string | null)[];
            /** @description Every pair of the vehicle's tree, in tree order: the side taken, or null for a pair not taken. */
            fieldMods: (string | null)[];
            crew: {
                role: string;
                skills: string[];
            }[];
            shells: {
                name: string;
                type: string;
                premium: boolean;
                count: number;
            }[];
        };
        tankTopPlayersMeRanks: {
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
        };
        tankTopPlayersMeRecord: {
            account_id: number;
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            /** @description Battles on this vehicle. */
            battles: number;
            /** @description Damage dealt per battle. */
            avg_damage: number;
            /** @description Spotting and tracking assistance per battle. */
            avg_assist: number;
            /** @description Win rate on this vehicle, 0-100. */
            winrate: number;
            wn7: number | null;
            wn8: number | null;
            wnx: number | null;
            /** @description Marks of Excellence on the gun, as last read. */
            marks: number | null;
            is_verified?: boolean;
            is_supporter?: boolean;
            twitch_login?: string | null;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
        };
        TankTopPlayersMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's career on this vehicle, read from their newest snapshot of it, rated with the site's formulas. Null when signed out, on another server, or not tracked. */
            player: components["schemas"]["tankTopPlayersMeRecord"] | null;
            /** @description Their place on the vehicle's top players board under each rating, null where they are not in its top board_size. The board is recomputed nightly. */
            ranks: components["schemas"]["tankTopPlayersMeRanks"];
            /** @description Players ranked on the vehicle, every one of them over min_battles. */
            ranked: number;
            /** @description Battles on the vehicle a player needs to be ranked on it. */
            min_battles: number;
            /** @description Places the board keeps per rating. */
            board_size: number;
        };
        tankVideo: {
            id: number;
            videoId: string;
            /** @description Where the battle starts in the video, in seconds. */
            startSeconds: number;
            title: string;
            channelName: string;
            mapName: string | null;
            mapSlug: string | null;
            /** @description The arena the battle was played on. Carried so a client can name the map in the reader's language, since `mapName` is the English the row was stored with. */
            arenaId: string | null;
            mode: components["schemas"]["mapModeField"] | null;
            /** @description Side the player spawned from, derived from the map's own geometry rather than declared. */
            direction: components["schemas"]["spawnDirectionField"] | null;
            directionLabel: string | null;
            result: components["schemas"]["battleResultField"] | null;
            format: components["schemas"]["battleFormatField"];
            /** @description Players per team, from the format where it fixes one and from the submitter otherwise. */
            teamSize: number | null;
            /** @description Tier the battle was fought at, on the same rule as team size. */
            tier: number | null;
            clan: components["schemas"]["videoClanCredit"];
            /** @description Damage dealt plus assisted, as declared. Only ever set on a random battle. */
            combinedDamage: number | null;
        };
        TankVideosResponse: {
            videos: components["schemas"]["tankVideo"][];
        };
        /**
         * @description Where a suggested video stands in moderation.
         * @enum {string}
         */
        tankVideoStatusField: "pending" | "approved" | "rejected";
        /** @description The clan behind a tournament team. */
        TeamClan: {
            clanId: number;
            /** @description The clan's CURRENT tag, so the badge links somewhere that resolves. A clan we no longer track keeps the tag its roster carried at the time. */
            clanTag: string;
            clanName: string | null;
            clanColor: string | null;
            clanEmblem: string | null;
            /** @description How many of the roster were in that clan on the day, so a caller can judge how firm the attribution is. A team qualifies at a quarter of the format's team size. */
            members: number;
        };
        teamMarkers: {
            team1: components["schemas"]["mapMarker"][];
            team2: components["schemas"]["mapMarker"][];
        };
        tier: {
            name: string;
            image: string;
        };
        /** @description What one tier accounts for across the region. */
        TierShare: {
            tier: number;
            /** @description Vehicles of this kind with tracked stats in the region. */
            tanks: number;
            battles: number;
            /** @description Battle-weighted mean win rate, 0..1. */
            winrate: number;
        };
        /** @description What each band of a region's players wins at each tier of vehicle. */
        TierWinrate: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /** @description Battles a player needs on a vehicle before it counts towards their tiers, so the grid describes the tiers as played by the people who play them. */
            minBattles: number;
            /** @description One grid per rating metric, so a reader's chosen metric is served rather than one being picked for them. */
            metrics: {
                wn7: components["schemas"]["TierWinrateCell"][];
                wn8: components["schemas"]["TierWinrateCell"][];
                wnx: components["schemas"]["TierWinrateCell"][];
                pr: components["schemas"]["TierWinrateCell"][];
                wtr: components["schemas"]["TierWinrateCell"][];
            };
            /**
             * Format: date-time
             * @description When the grid was last rebuilt. It is a by-product of the nightly pass over the per-vehicle snapshots, so it moves once a day.
             */
            computedAt: Date | null;
        };
        /** @description What one rating band did at one tier. */
        TierWinrateCell: {
            tier: number;
            /**
             * @description Rating band the players of this cell belong to, on the metric this grid is filed under. The band's numeric edges are the site's own rating colour thresholds.
             * @enum {string}
             */
            band: "veryBad" | "bad" | "belowAvg" | "average" | "good" | "veryGood" | "super" | "excellent" | "top";
            /** @description Lower edge of the band, included. Null at the bottom of the scale. These are the edges the row was banded with, not today's thresholds, so a threshold that moves later cannot relabel a row it never measured. */
            bandFrom: number | null;
            /** @description Upper edge of the band, excluded. Null at the top of the scale. */
            bandTo: number | null;
            /** @description Accounts of the band with a qualifying vehicle at the tier. */
            players: number;
            battles: number;
            wins: number;
            /** @description Battle-weighted win rate, 0..1: the band's wins at this tier over its battles there, not the mean of its players' own win rates. */
            winrate: number;
        };
        /** @description What each band of a region's players wins at each tier of vehicle. */
        TierWinrateResponse: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            /** @description Battles a player needs on a vehicle before it counts towards their tiers, so the grid describes the tiers as played by the people who play them. */
            minBattles: number;
            /** @description One grid per rating metric, so a reader's chosen metric is served rather than one being picked for them. */
            metrics: {
                wn7: components["schemas"]["TierWinrateCell"][];
                wn8: components["schemas"]["TierWinrateCell"][];
                wnx: components["schemas"]["TierWinrateCell"][];
                pr: components["schemas"]["TierWinrateCell"][];
                wtr: components["schemas"]["TierWinrateCell"][];
            };
            /**
             * Format: date-time
             * @description When the grid was last rebuilt. It is a by-product of the nightly pass over the per-vehicle snapshots, so it moves once a day.
             */
            computedAt: Date | null;
        };
        TopClansMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player's place on the board asked for, ties sharing a place. Null when they are not on it. */
            rank: number | null;
            /** @description How many rows that board ranks. */
            ranked: number;
            /** @description Whether the signed-in player is in a clan, which is what has a place here. */
            in_clan: boolean;
            /** @description The signed-in player's clan as a board row, null when signed out, on another server, clanless, or the clan is not on this board. */
            clan: components["schemas"]["topClansRow"] | null;
        };
        TopClansResponse: {
            results: components["schemas"]["topClansRow"][];
            computed_at: string | null;
        };
        /** @description Clan row (additional fields may be present). */
        topClansRow: {
            clan_id: number;
            tag: string;
            name: string;
            winrate?: number | null;
            /**
             * @deprecated
             * @description Deprecated: holds `rating_30d` whatever the metric. Read `rating_30d`.
             */
            wnx_30d?: number | null;
            battles_30d?: number | null;
            badges?: components["schemas"]["ClanRankBadge"][];
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            /**
             * @description Rating metric the leaderboard is ranked by. `pr` (Personal Rating) and `wtr` (World of Tanks Rating) are Wargaming's account figures and exist on lifetime boards only: a recent period or a per-vehicle board asked for either answers with its `wnx` ranking.
             * @enum {string}
             */
            metric: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
            /** @description The value of `metric` this row is ranked on. */
            rating: number | null;
            /** @description Metric of `rating_30d`: `metric` itself, or WNX on a PR or WTR board, which have no 30-day figure. Present on lifetime boards. */
            metric_30d?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
            /** @description The value of `metric_30d` over the last 30 days. Present on lifetime boards. */
            rating_30d?: number | null;
            /**
             * @deprecated
             * @description Deprecated: holds `rating` whatever the metric, not the WNX. Read `rating`.
             */
            avg_wnx?: number | null;
        };
        TopPlayersMeResponse: {
            signed_in: boolean;
            /** @description The server the signed-in account lives on. A position exists only when it is the region in the path. */
            account_region: string | null;
            /** @description The signed-in player as a leaderboard row, null when signed out, on another server, or not tracked yet. */
            player: components["schemas"]["topPlayersRow"] | null;
            /** @description The player's place on the board asked for, ties sharing a place. Null while the player is below `min_battles`. */
            rank: number | null;
            /** @description How many players that board ranks. */
            ranked: number;
            /** @description The battle count a player must reach to be ranked: career battles on the lifetime board, battles at or above `min_tier` on a recent window. */
            min_battles: number;
        };
        TopPlayersResponse: {
            results: components["schemas"]["topPlayersRow"][];
            computed_at: string | null;
            total?: number;
        };
        /** @description Player row (additional fields may be present). */
        topPlayersRow: {
            account_id: number;
            nickname: string;
            winrate?: number | null;
            /**
             * @deprecated
             * @description Deprecated: holds `rating_30d` whatever the metric. Read `rating_30d`.
             */
            wnx_30d?: number | null;
            battles_30d?: number | null;
            is_verified?: boolean;
            is_supporter?: boolean;
            twitch_login?: string | null;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
            /**
             * @description Rating metric the leaderboard is ranked by. `pr` (Personal Rating) and `wtr` (World of Tanks Rating) are Wargaming's account figures and exist on lifetime boards only: a recent period or a per-vehicle board asked for either answers with its `wnx` ranking.
             * @enum {string}
             */
            metric: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
            /** @description The value of `metric` this row is ranked on. */
            rating: number | null;
            /** @description Metric of `rating_30d`: `metric` itself, or WNX on a PR or WTR board, which have no 30-day figure. Present on lifetime boards. */
            metric_30d?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
            /** @description The value of `metric_30d` over the last 30 days. Present on lifetime boards. */
            rating_30d?: number | null;
            /**
             * @deprecated
             * @description Deprecated: holds `rating` whatever the metric, not the WNX. Read `rating`.
             */
            wnx?: number | null;
        };
        topTankPlayer: {
            account_id: number;
            nickname: string;
            clan_tag: string | null;
            clan_color: string | null;
            battles: number;
            avg_damage: number;
            winrate: number;
            /** @description The ranked metric's value. */
            value: number;
            is_verified?: boolean;
            is_supporter?: boolean;
            twitch_login?: string | null;
            tournament_wins?: number;
            tournament_featured_wins?: number;
            tournament_best_title?: string | null;
            onslaught_best_tier?: string | null;
            onslaught_best_rank?: number | null;
            onslaught_seasons?: number;
            /** @description The vehicle the row was earned on. Only on the board read across twins (`withTwins`), where it is not always this one. */
            tank_id?: number;
        };
        /**
         * @description How a stage's teams are paired up.
         * @enum {string}
         */
        tournamentBracketTypeField: "SE" | "DE" | "RR";
        TournamentDetailResponse: {
            id: number;
            title: string;
            /** @description Raw HTML, as the organiser wrote it. */
            description: string;
            status: components["schemas"]["tournamentStatusField"];
            gameModes: components["schemas"]["tournamentGameModeField"][];
            tierFrom: number | null;
            tierTo: number | null;
            minPlayersInTeam: number;
            maxPlayersInTeam: number;
            confirmedTeams: number;
            /** @description The field's cap, when the format sets one. `confirmedTeams` says how many entered, never how many it takes. */
            teamsLimit: number | null;
            /** @description The sessions the tournament is played in. The title is the game SERVER ("EU 2"), which is what a captain needs on the night. */
            schedule: {
                title: string;
                startAt: string;
            }[];
            /** Format: date-time */
            startAt: Date;
            /** Format: date-time */
            endAt: Date;
            /** Format: date-time */
            registrationFrom: Date | null;
            /** Format: date-time */
            registrationTill: Date | null;
            prize: string | null;
            prizeTiers: components["schemas"]["TournamentPrizeTier"][];
            rules: components["schemas"]["TournamentRulesSection"][];
            mapPool: components["schemas"]["TournamentMapRef"][];
            /** @description Total tier points a team may field at once, when the format caps it. */
            totalLevelFrom: number | null;
            totalLevelTo: number | null;
            logoUrl: string | null;
            teams: components["schemas"]["TournamentTeam"][];
            stages: components["schemas"]["TournamentStage"][];
            /** @description Null for a settled tournament, another format, or a server without the tournament rating. */
            forecast?: components["schemas"]["TournamentForecast"] | null;
            /** @description Null on another format or a server without the tournament rating. Present on settled tournaments too, which is where the forecast is checked. */
            forecastRecord?: components["schemas"]["TournamentForecastRecord"] | null;
            /**
             * Format: date-time
             * @description When this copy was last read from Wargaming. It is the bracket's own stamp, from the pass that rewrites the tree, the rosters and the standings, and falls back to the catalogue sweep in the window where a status change has cleared it pending a re-read. Wargaming publishes no such date, so it describes our mirror rather than the tournament.
             */
            mirroredAt: Date;
        };
        /** @description The discrete values the slice holds, for a filter row to offer. Counted over the whole slice rather than over the page, so they do not change as a reader pages. */
        TournamentFacetOptions: {
            modes: components["schemas"]["tournamentGameModeField"][];
            sizes: number[];
            tiers: number[];
            hasFeatured: boolean;
        };
        /** @description Who the tournament rating favours, for a 7v7 Onslaught tournament still to be decided on a server that publishes the rating. Rates players, not teams: each roster is the seat-weighted sum of its players' estimates. */
        TournamentForecast: {
            /**
             * Format: date-time
             * @description When the skill estimates behind it were computed, by the nightly tournament rating pass. Matches played since then are not in them.
             */
            computedAt: Date;
            /** @description One entry per team whose roster reaches seven. A team still short of that has no entry and is not counted in the field. Empty when fewer than two qualify. */
            teams: {
                teamId: number;
                /** @description The chance of beating an average team of this field, as a fraction (0.62, not 62). The field is the confirmed teams with a full roster, or every full roster while none is confirmed. */
                chance: number;
                /** @description Roster accounts the rating has seen in a decided match. The rest stand at the model's prior, as a debut does. */
                known: number;
                players: number;
            }[];
            /** @description Every tie still to be played whose two sides are drawn. A tie with a winner or a score is never forecast. */
            matches: {
                uuid: string;
                /** @description The chance team 1 wins the tie, as a fraction. Team 2's is the rest. */
                team1Chance: number;
            }[];
        };
        /** @description How often the tournament rating's forecast is right. Every decided 7v7 Onslaught tie is scored against the forecast it would have had before its tournament began, from the skills frozen at the tournament's first match, so no result reaches its own forecast. */
        TournamentForecastRecord: {
            /** @description Null while fewer than 50 ties are scored. */
            overall: {
                /**
                 * Format: date-time
                 * @description Start of the trailing year the record covers.
                 */
                since: Date;
                /** @description Decided ties scored over that year. */
                matches: number;
                /** @description Of them, the ties the favourite won. */
                correct: number;
                /** @description The calibration: ties grouped by the favourite's chance, a tenth wide, with what was said and what happened. */
                bands: {
                    /** @description Lower bound of the favourite's chance, as a fraction. */
                    from: number;
                    to: number;
                    matches: number;
                    /** @description Mean chance the forecast gave the favourite, as a fraction. */
                    predicted: number;
                    /** @description Share of those ties the favourite won, as a fraction. */
                    won: number;
                }[];
            } | null;
            /** @description This tournament's decided ties as the forecast called them before its first match. Null until one is decided and scored by the nightly pass. */
            tournament: {
                matches: number;
                correct: number;
                calls: {
                    uuid: string;
                    /** @description Team 1's chance before the tournament began, as a fraction. */
                    team1Chance: number;
                    team1Won: boolean;
                }[];
            } | null;
        };
        /**
         * @description Battle type a tournament is played in.
         * @enum {string}
         */
        tournamentGameModeField: "ctf" | "domination" | "assault2" | "comp7";
        /** @description One bracket inside a stage: a knockout holds its whole tree in a single group, a group stage has one per pool. */
        TournamentGroup: {
            id: number;
            order: number;
            state: string;
            teamsCount: number;
            matches: components["schemas"]["TournamentMatch"][];
            standings: components["schemas"]["TournamentStanding"][];
        };
        /** @description A tournament as the catalogue lists it. */
        TournamentListItem: {
            id: number;
            title: string;
            status: components["schemas"]["tournamentStatusField"];
            gameModes: components["schemas"]["tournamentGameModeField"][];
            /** @description Lowest vehicle tier allowed, null when the format sets no floor. */
            tierFrom: number | null;
            tierTo: number | null;
            minPlayersInTeam: number;
            maxPlayersInTeam: number;
            /** @description Teams with a complete roster, so the ones actually drawn. */
            confirmedTeams: number;
            /** Format: date-time */
            startAt: Date;
            /** Format: date-time */
            endAt: Date;
            /**
             * Format: date-time
             * @description When registration closes. Null once it has.
             */
            registrationTill: Date | null;
            /** @description The reward as the organiser wrote it ("Gold + Bonds + Cash!"). */
            prize: string | null;
            logoUrl: string | null;
            isFeatured: boolean;
        };
        /** @description One map in a tournament's pool, resolved against the catalogue. */
        TournamentMapRef: {
            arenaId: string;
            /** @description The map's page slug, or null for an arena the map catalogue does not know (a retired or event-only space). */
            slug: string | null;
            name: string | null;
            minimapUrl: string | null;
            /** @description Where each side starts, as percentages from the minimap's top-left, for this tournament's battle type. The arena's team 1 and team 2 are the sides a match's team 1 and team 2 are assigned to. */
            spawns: components["schemas"]["teamMarkers"];
            bases: components["schemas"]["teamMarkers"];
            /** @description The single point both sides fight over, on modes that have one. */
            controlPoint: components["schemas"]["mapMarker"] | null;
            /** @description Onslaught's posts, typed by the game's own POI constants. Empty on every random-battle mode. */
            pointsOfInterest: {
                type: number;
                marker: components["schemas"]["mapMarker"];
            }[];
            widthMeters: number;
            /** @description The play area, which a point's capture radius is drawn against. */
            heightMeters: number;
        };
        /** @description One tie in a bracket. */
        TournamentMatch: {
            uuid: string;
            stageId: number;
            groupId: number;
            state: string;
            /** @description In a knockout, the distance from the end: round 1 IS the final, 2 the semi-finals, and -1 the third-place match. In a round robin, the plain matchday. */
            round: number;
            position: number;
            /** @description Null while the bracket has drawn the slot but not filled it. */
            team1Id: number | null;
            team2Id: number | null;
            winnerTeamId: number | null;
            /** @description Battles won. Null until the match is settled, which is not 0-0. */
            winsTeam1: number | null;
            winsTeam2: number | null;
            /** @description The maps played, as the organiser wrote them ("Cliff, Sand River"). */
            maps: string | null;
            /** Format: date-time */
            startAt: Date | null;
            /** @description The uuid of the match the winner plays next, threading the tree. */
            nextMatchForWinner: string | null;
        };
        /** @description One placement band and what it pays. Free text per line, so display material rather than amounts to sum: "500,000 Gold + 100,000 Bonds" is one string. */
        TournamentPrizeTier: {
            title: string;
            order: number;
            prizes: string[];
        };
        /** @description One roster line, joined onto the account behind it. */
        TournamentRosterEntry: {
            accountId: number;
            /** @description The name the account carried when the roster was read. Kept verbatim so an old bracket reads as it was played. */
            nickname: string;
            /** @description "owner" for the captain, empty otherwise. */
            role: string;
            /** @description What the account is called today, when we track it. Differs from `nickname` for anyone who renamed since. */
            currentNickname: string | null;
            clanTag: string | null;
            clanColor: string | null;
            isVerified?: boolean;
            isSupporter?: boolean;
            twitchLogin?: string | null;
            tournamentWins?: number;
            tournamentFeaturedWins?: number;
            tournamentBestTitle?: string | null;
            /** @description The clan they were in ON THE DAY, which is the tag the recorded nickname belongs beside. Wargaming freezes the nickname at the time of the tournament, so pairing it with today's clan would put a 2018 name next to a clan joined years later. */
            recordedClanTag: string | null;
            recordedClanColor: string | null;
            /** @description Lifetime battles. Null for an account we have never sampled, which is absence rather than a zero. */
            battles: number | null;
            /** @description Lifetime win rate, 0-1. */
            winrate: number | null;
            wn8: number | null;
            wnx: number | null;
        };
        /** @description One account on one team. */
        TournamentRosterPlayer: {
            accountId: number;
            /** @description The name the account carried when the roster was read, not its current one: players rename, and a bracket from 2019 reads as it was played. */
            nickname: string;
            /** @description "owner" for the captain, empty otherwise. */
            role: string;
        };
        /** @description One block of the rules. */
        TournamentRulesSection: {
            title: string;
            /** @description Raw HTML, as the organiser wrote it. */
            description: string;
            order: number;
        };
        /**
         * @description Which slice of the tournament catalogue.
         * @enum {string}
         */
        tournamentShowField: "open" | "completed" | "all";
        TournamentsListResponse: {
            results: components["schemas"]["TournamentListItem"][];
            /** @description Tournaments matching the filter, across every page. */
            totalCount: number;
            facets: components["schemas"]["TournamentFacetOptions"];
            /** @description Every tournament the realm holds, whatever is being filtered. What bounds the pages that exist, where `totalCount` is only the slice in hand. */
            catalogueCount: number;
            /** @description Which slice is worth opening on for this realm: Open where anything is on, All where the whole catalogue has settled. Not a constant: a realm whose tournaments have all finished would otherwise open on an empty tab. */
            opensOn: components["schemas"]["tournamentShowField"];
        };
        /** @description One phase of a tournament (a qualifier, a group stage, the playoffs). */
        TournamentStage: {
            id: number;
            title: string;
            bracketType: components["schemas"]["tournamentBracketTypeField"];
            winnersPerGroup: number;
            /** Format: date-time */
            startAt: Date | null;
            groups: components["schemas"]["TournamentGroup"][];
        };
        /** @description A team's line in a bracket table. */
        TournamentStanding: {
            teamId: number;
            /** @description Placement within this bracket, not the tournament, and not dense (teams out in the same round share a rank). Null across a double-elimination bracket, which records only the seeding. */
            position: number | null;
            seed: number | null;
            /** @description Only a round robin counts these. A knockout table carries the placement and leaves them at zero, which is absence, not a 0-0 record. */
            wins: number;
            losses: number;
            draws: number;
            points: number | null;
        };
        /**
         * @description Where a tournament is in its lifecycle.
         * @enum {string}
         */
        tournamentStatusField: "upcoming" | "registration_started" | "registration_finished" | "running" | "finished" | "complete";
        /** @description One entry in a tournament. Teams are formed per tournament, not persistent: the same players enter next week's under a new name and a new id. */
        TournamentTeam: {
            id: number;
            title: string;
            status: components["schemas"]["tournamentTeamStatusField"];
            ownerAccountId: number | null;
            playersCount: number;
            players: components["schemas"]["TournamentRosterPlayer"][];
            /** @description How many of the roster we hold stats for, which is the denominator of the two averages below. A tournament roster can name accounts our coverage has never reached. */
            ratedPlayers: number;
            /** @description The roster's mean WN8 over its rated members, unweighted by battles so one veteran does not speak for the team. Null when none of them has been sampled. */
            avgWn8: number | null;
            avgWnx: number | null;
            /** @description The roster's mean win rate over its rated members, as a fraction (0.54, not 54). */
            avgWinrate: number | null;
            /** @description How many of the roster played in the last 30 days, the denominator of the two recent averages below. It differs from ratedPlayers: a rostered account that has not played the window has no recent form to report. */
            rated30dPlayers: number;
            /** @description The roster's mean WN8 over the trailing 30 days, counting only members who played in it. Null when none of them did. */
            avgWn830d: number | null;
            /** @description The roster's mean WNX over the trailing 30 days, counting only members who played in it. Null when none of them did. */
            avgWnx30d: number | null;
            /** @description The clan this team fielded, resolved from clan membership AS OF THE DAY the tournament was played, not from where those players are now. Null for a mixed team, for a team split evenly between two clans, and for one whose accounts we do not track. */
            clan: components["schemas"]["TeamClan"] | null;
        };
        TournamentTeamRosterResponse: {
            id: number;
            tournamentId: number;
            title: string;
            status: components["schemas"]["tournamentTeamStatusField"];
            ownerAccountId: number | null;
            players: components["schemas"]["TournamentRosterEntry"][];
        };
        /**
         * @description Where a team stands in the registration flow.
         * @enum {string}
         */
        tournamentTeamStatusField: "forming" | "confirmed" | "disqualified";
        /** @description A chat badge, keyed the way a chat message's `badges` tag names it: `set/version`. */
        TwitchChatBadge: {
            /** @description Badge set, e.g. `subscriber`. */
            set: string;
            /** @description Version within the set, e.g. `12`. */
            version: string;
            title: string;
            /** @description 18x18 PNG. */
            image1x: string;
            /** @description 36x36 PNG. */
            image2x: string;
            /** @description 72x72 PNG. */
            image4x: string;
            /** @description Whether the image is the channel's own rather than Twitch's global one. */
            channel: boolean;
        };
        TwitchChatBadgesResponse: {
            login: string;
            badges: components["schemas"]["TwitchChatBadge"][];
        };
        /** @description What one vehicle class accounts for across the region. */
        TypeShare: {
            /**
             * @description Vehicle class.
             * @enum {string}
             */
            type: "heavyTank" | "AT-SPG" | "mediumTank" | "lightTank" | "SPG";
            /** @description Vehicles of this kind with tracked stats in the region. */
            tanks: number;
            battles: number;
            /** @description Battle-weighted mean win rate, 0..1. */
            winrate: number;
        };
        /** @description The tank's catalogue identity. */
        VehicleMeta: {
            tier: number;
            type: string;
            nation: string;
            name: string;
            shortName: string;
            tag: string;
            isPremium: boolean;
            isReward: boolean;
            /** @description Only on the Common Test client, not yet released. */
            isCommonTest: boolean;
            /** @description Not a vehicle at all (training-room dummy, story-mode prop). Always false here: these are excluded from the catalogue. */
            isHidden: boolean;
            /** @description The part an event's bot plays in it, as the game tags it ("boss", "sentry", ...). Null for every vehicle a player drives. */
            eventRole: string | null;
            /** @description The parallel catalogue this vehicle comes from, spelled as the suffix its name ends with ("IGR" for the retired cybercafe reissues). Null for a normal vehicle. */
            variant: string | null;
            role: string | null;
            contourIcon: string | null;
            bigIcon: string | null;
        };
        vehicleMode: {
            /**
             * @description siege and rapid are stances the vehicle switches into and out of; ability is a timed ability (Combat Throttle, the tier XI boosters) shown as the characteristics while it runs.
             * @enum {string}
             */
            kind: "siege" | "rapid" | "ability";
            switchOnTime: number;
            switchOffTime: number;
            factors: {
                attribute: string;
                /** @enum {string} */
                type: "mul" | "add";
                value: number;
            }[];
            depression: number | null;
            elevation: number | null;
            /** @description Seconds a timed ability runs once pressed. Absent on a stance. */
            duration?: number | null;
            /** @description Seconds before a timed ability can be pressed again. */
            cooldown?: number | null;
            /** @description How many times a timed ability can be pressed back to back, where it holds charges. */
            charges?: number | null;
        };
        videoBattle: {
            id: number;
            videoId: string;
            /** @description Where the battle starts in the video, in seconds. */
            startSeconds: number;
            title: string;
            channelName: string;
            mapName: string | null;
            mapSlug: string | null;
            /** @description The arena the battle was played on. Carried so a client can name the map in the reader's language, since `mapName` is the English the row was stored with. */
            arenaId: string | null;
            mode: components["schemas"]["mapModeField"] | null;
            /** @description Side the player spawned from, derived from the map's own geometry rather than declared. */
            direction: components["schemas"]["spawnDirectionField"] | null;
            directionLabel: string | null;
            result: components["schemas"]["battleResultField"] | null;
            format: components["schemas"]["battleFormatField"];
            /** @description Players per team, from the format where it fixes one and from the submitter otherwise. */
            teamSize: number | null;
            /** @description Tier the battle was fought at, on the same rule as team size. */
            tier: number | null;
            clan: components["schemas"]["videoClanCredit"];
            /** @description Damage dealt plus assisted, as declared. Only ever set on a random battle. */
            combinedDamage: number | null;
        };
        videoBattleWithTank: {
            id: number;
            videoId: string;
            /** @description Where the battle starts in the video, in seconds. */
            startSeconds: number;
            title: string;
            channelName: string;
            mapName: string | null;
            mapSlug: string | null;
            /** @description The arena the battle was played on. Carried so a client can name the map in the reader's language, since `mapName` is the English the row was stored with. */
            arenaId: string | null;
            mode: components["schemas"]["mapModeField"] | null;
            /** @description Side the player spawned from, derived from the map's own geometry rather than declared. */
            direction: components["schemas"]["spawnDirectionField"] | null;
            directionLabel: string | null;
            result: components["schemas"]["battleResultField"] | null;
            format: components["schemas"]["battleFormatField"];
            /** @description Players per team, from the format where it fixes one and from the submitter otherwise. */
            teamSize: number | null;
            /** @description Tier the battle was fought at, on the same rule as team size. */
            tier: number | null;
            clan: components["schemas"]["videoClanCredit"];
            /** @description Damage dealt plus assisted, as declared. Only ever set on a random battle. */
            combinedDamage: number | null;
            tankId: number | null;
            tankName: string | null;
            tankSlug: string | null;
            tankShortName: string | null;
            tankTag: string | null;
            /** @description The vehicle's tier, as opposed to the battle's. */
            vehicleTier: number | null;
            nation: string | null;
            type: string | null;
            role: string | null;
            isPremium: boolean;
            isReward: boolean;
        };
        /** @description Clan the battle was played for, resolved from a stored id so a rename cannot strand the credit. */
        videoClanCredit: {
            /**
             * @description Game server region.
             * @enum {string}
             */
            region: "eu" | "na" | "asia" | "cn";
            id: number;
            tag: string;
            name: string;
            /** @description The clan's own colour, which its tag is rendered in. */
            color: string | null;
            /** @description The clan's emblem, drawn beside its tag. */
            emblem: string | null;
        } | null;
        VideoEditableResponse: {
            id: number;
            status: components["schemas"]["tankVideoStatusField"];
            title: string;
            /** @description YouTube link, rebuilt with the stored start time. */
            url: string;
            startSeconds: number;
            arenaId: string | null;
            mode: components["schemas"]["mapModeField"] | null;
            spawnTeam: number | null;
            result: components["schemas"]["battleResultField"] | null;
            format: components["schemas"]["battleFormatField"];
            tankSlug: string | null;
            tankName: string | null;
            combinedDamage: number | null;
            teamSize: number | null;
            tier: number | null;
            clan: components["schemas"]["videoClanCredit"];
            /** @description Why it was turned down, when it was. */
            reviewNote: string | null;
        };
        VideoEditBody: {
            /** @description YouTube link, timestamp included. */
            url: string;
            startSeconds?: number;
            arenaId: string;
            mode: components["schemas"]["mapModeField"];
            spawnTeam: number;
            result: components["schemas"]["battleResultField"];
            format: components["schemas"]["battleFormatField"];
            /** @description Vehicle the battle was played in, for a random battle. */
            tankSlug?: string;
            /** @description Damage dealt plus assisted, on a random battle. */
            combinedDamage?: number;
            teamSize?: number;
            tier?: number;
            /** @description Tag of the clan the battle was played for. */
            clanTag?: string;
            /** @description The suggestion being corrected. */
            id: number;
            /** @description Signed moderator link, from the moderation channel. */
            token?: string;
        };
        VideoEditResponse: {
            ok: boolean;
            /** @description The correction took a published video back off the site. */
            requeued: boolean;
        };
        VideoSuggestBody: {
            /** @description YouTube link, timestamp included. */
            url: string;
            startSeconds?: number;
            arenaId: string;
            mode: components["schemas"]["mapModeField"];
            spawnTeam: number;
            result: components["schemas"]["battleResultField"];
            format: components["schemas"]["battleFormatField"];
            /** @description Vehicle the battle was played in, for a random battle. */
            tankSlug?: string;
            /** @description Damage dealt plus assisted, on a random battle. */
            combinedDamage?: number;
            teamSize?: number;
            tier?: number;
            /** @description Tag of the clan the battle was played for. */
            clanTag?: string;
        };
        VideoSuggestResponse: {
            ok: boolean;
            /** @description Whether the caller has a Discord account linked, which is what lets the moderator's verdict reach them as a direct message. False is not an error: the suggestion is queued either way and the submitter's own queue on the site shows its status. */
            discordLinked: boolean;
        };
        /**
         * @description How well the voter plays, cut on account WN8 at the same boundaries the site paints its ratings with.
         * @enum {string}
         */
        voterBracketField: "unknown" | "learning" | "average" | "strong" | "unicum";
        voterProfile: {
            wn8: number | null;
            battles: number | null;
            bracket: components["schemas"]["voterBracketField"];
        };
        voterRecord: {
            battles: number;
            winrate: number | null;
            avgDamage: number | null;
            /** @description Their WN8 on this tank, not on their account. */
            tankWn8: number | null;
            marksOnGun: number | null;
            markOfMastery: number | null;
        };
        /**
         * @description Return the lifetime by-language board (each row carries its inferred languages) without filtering to one language. The recent periods always carry them.
         * @enum {string}
         */
        withLanguagesField: "true" | "false";
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    "get-{region}-players-search": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerSearchResponse"];
                };
            };
        };
    };
    "get-{region}-players-search-ndjson": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerSearchChunk"];
                };
            };
        };
    };
    "get-{region}-players-top": {
        parameters: {
            query?: {
                period?: "24h" | "7d" | "30d" | "overall";
                min_tier?: components["schemas"]["minTierField"];
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                offset?: components["schemas"]["offsetField"];
                metric?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
                lang?: components["schemas"]["playerLangField"];
                /** @deprecated */
                language?: components["schemas"]["deprecatedLangField"];
                strict?: components["schemas"]["strictField"];
                languages?: components["schemas"]["withLanguagesField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TopPlayersResponse"];
                };
            };
        };
    };
    "get-{region}-battles": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
                /** @description Which page of `limit` battles, counted from one. The first by default; `total` in the answer says how many there are. */
                page?: number;
                /** @description Battles per page, 20 by default, 100 at most. */
                limit?: number;
                /** @description What the replays are ranked by: the damage their recorder dealt (`damage`, the default), their assisted damage, experience or kills, the newest first (`recent`), or the most opened (`views`) or downloaded (`downloads`). */
                sort?: "recent" | "damage" | "assist" | "xp" | "kills" | "views" | "downloads";
                /** @description Only battles of this mode, by the game's own `bonusType` (1 is random battles). `facets.modes` lists the ones the catalogue has. */
                mode?: number;
                /** @description Only replays recorded in this vehicle, by its tank id. `facets.tanks` lists the ones the catalogue has. */
                tank?: number;
                /** @description Only battles on this arena, by the game's own map id (`05_prohorovka`). `facets.maps` lists the ones the catalogue has. */
                map?: string;
                /** @description Only replays whose recorder won, lost or drew. */
                result?: "win" | "loss" | "draw";
                /** @description Only battles of this game update, as `2.4.1` (any hotfix of it), or `latest` for the newest update the catalogue holds. `versions` lists the ones it has. */
                version?: string;
                /** @description Only recordings from this server. Read on `/battles` alone, where the list spans all of them; `/{region}/battles` already names one in its path. */
                region?: string;
                /** @description `true` to also answer what each filter can take, counted. */
                facets?: "true" | "false";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BattlesCatalogResponse"];
                };
            };
        };
    };
    "get-{region}-players-clanless": {
        parameters: {
            query?: {
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                metric?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
                lang?: components["schemas"]["recruitmentLangField"];
                /** @description Only the players without a clan for at least this many whole days since they left their last one. A player never in a clan counts as without one for ever, so is kept. Applied before `limit`. */
                min_days_without_clan?: number;
                /** @description Only the players without a clan for at most this many whole days (0 is today, 2 is the last three days). A player never in a clan is left out. Applied before `limit`, so the rows are the best of those players rather than the few of them among the best. */
                max_days_without_clan?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanlessResponse"];
                };
            };
        };
    };
    "get-{region}-players-clanless-me": {
        parameters: {
            query?: {
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                metric?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
                lang?: components["schemas"]["recruitmentLangField"];
                /** @description Only the players without a clan for at least this many whole days since they left their last one. A player never in a clan counts as without one for ever, so is kept. Applied before `limit`. */
                min_days_without_clan?: number;
                /** @description Only the players without a clan for at most this many whole days (0 is today, 2 is the last three days). A player never in a clan is left out. Applied before `limit`, so the rows are the best of those players rather than the few of them among the best. */
                max_days_without_clan?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanlessMeResponse"];
                };
            };
        };
    };
    "get-{region}-players-compare": {
        parameters: {
            query: {
                /** @description Player nicknames to compare (2 to 4). */
                names: string[];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayersCompare"];
                };
            };
        };
    };
    "get-{region}-players-coverage": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerCoverageResponse"];
                };
            };
        };
    };
    "get-{region}-players-distribution": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerDistribution"];
                };
            };
        };
    };
    "get-{region}-players-languages": {
        parameters: {
            query?: {
                period?: "24h" | "7d" | "30d" | "overall";
                min_tier?: components["schemas"]["minTierField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerLanguagesResponse"];
                };
            };
        };
    };
    "get-{region}-players-marks": {
        parameters: {
            query?: {
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                /** @description Ranking column: `total` for three-mark guns across every tier, or `tier-<n>` for one tier (`tier-10`). Default `total`, which is also what an unrecognised value falls back to. Not an enum: which tiers the game has is Wargaming's to decide, and the response's `tiers` names the ones this region has a ranking for. */
                sort?: string;
                lang?: components["schemas"]["langField"];
                strict?: components["schemas"]["strictField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerMarksResponse"];
                };
            };
        };
    };
    "get-{region}-players-marks-me": {
        parameters: {
            query?: {
                /** @description Ranking column, as the board takes it: `total`, or `tier-<n>` for one tier. */
                sort?: string;
                lang?: components["schemas"]["langField"];
                strict?: components["schemas"]["strictField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerMarksMeResponse"];
                };
            };
        };
    };
    "get-{region}-players-onslaught": {
        parameters: {
            query?: {
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                /** @description Rows to skip before the page begins, applied to the standings AND to the lost places, so one pair of parameters pages both. The aggregates always describe the whole board, whatever the slice. */
                offset?: number;
                /** @description Season event id to load (default the current season). From the seasons list in the response. */
                season?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OnslaughtResponse"];
                };
            };
        };
    };
    "get-{region}-players-onslaught-history": {
        parameters: {
            query?: {
                /** @description Season event id to load (default the current season). From the seasons list on the leaderboard. */
                season?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OnslaughtHistoryResponse"];
                };
            };
        };
    };
    "get-{region}-players-onslaught-me": {
        parameters: {
            query?: {
                /** @description Season event id (default the current season), as the board's own `season`. */
                season?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OnslaughtMeResponse"];
                };
            };
        };
    };
    "get-{region}-players-rampage": {
        parameters: {
            query?: {
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                /** @description Ranking column (default mr). */
                sort?: "mr" | "battles" | "winrate" | "survival" | "damage";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RampageResponse"];
                };
            };
        };
    };
    "get-{region}-players-rampage-me": {
        parameters: {
            query?: {
                /** @description Ranking column (default mr). */
                sort?: "mr" | "battles" | "winrate" | "survival" | "damage";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RampageMeResponse"];
                };
            };
        };
    };
    "get-{region}-players-streamers": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StreamersBoardResponse"];
                };
            };
        };
    };
    "get-{region}-players-tanks": {
        parameters: {
            query?: {
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                /** @description Ranking column: `total` for tanks played across every tier, or `tier-<n>` for one tier (`tier-10`). Default `total`, which is also what an unrecognised value falls back to. Not an enum: which tiers the game has is Wargaming's to decide, and the response's `tiers` names the ones this region has a column for. */
                sort?: string;
                lang?: components["schemas"]["langField"];
                strict?: components["schemas"]["strictField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TanksBoardResponse"];
                };
            };
        };
    };
    "get-{region}-players-tanks-me": {
        parameters: {
            query?: {
                /** @description Ranking column, as the board takes it: `total`, or `tier-<n>` for one tier. */
                sort?: string;
                lang?: components["schemas"]["langField"];
                strict?: components["schemas"]["strictField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TanksBoardMeResponse"];
                };
            };
        };
    };
    "get-{region}-players-top-me": {
        parameters: {
            query?: {
                period?: "24h" | "7d" | "30d" | "overall";
                min_tier?: components["schemas"]["minTierField"];
                metric?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
                lang?: components["schemas"]["playerLangField"];
                strict?: components["schemas"]["strictField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TopPlayersMeResponse"];
                };
            };
        };
    };
    "get-{region}-players-tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CompetitivePlayersResponse"];
                };
            };
        };
    };
    "get-{region}-players-winrate-by-tier": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TierWinrate"];
                };
            };
        };
    };
    "get-battles": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
                /** @description Which page of `limit` battles, counted from one. The first by default; `total` in the answer says how many there are. */
                page?: number;
                /** @description Battles per page, 20 by default, 100 at most. */
                limit?: number;
                /** @description What the replays are ranked by: the damage their recorder dealt (`damage`, the default), their assisted damage, experience or kills, the newest first (`recent`), or the most opened (`views`) or downloaded (`downloads`). */
                sort?: "recent" | "damage" | "assist" | "xp" | "kills" | "views" | "downloads";
                /** @description Only battles of this mode, by the game's own `bonusType` (1 is random battles). `facets.modes` lists the ones the catalogue has. */
                mode?: number;
                /** @description Only replays recorded in this vehicle, by its tank id. `facets.tanks` lists the ones the catalogue has. */
                tank?: number;
                /** @description Only battles on this arena, by the game's own map id (`05_prohorovka`). `facets.maps` lists the ones the catalogue has. */
                map?: string;
                /** @description Only replays whose recorder won, lost or drew. */
                result?: "win" | "loss" | "draw";
                /** @description Only battles of this game update, as `2.4.1` (any hotfix of it), or `latest` for the newest update the catalogue holds. `versions` lists the ones it has. */
                version?: string;
                /** @description Only recordings from this server. Read on `/battles` alone, where the list spans all of them; `/{region}/battles` already names one in its path. */
                region?: string;
                /** @description `true` to also answer what each filter can take, counted. */
                facets?: "true" | "false";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BattlesCatalogResponse"];
                };
            };
        };
    };
    "post-replays-upload": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: {
            content: {
                "multipart/form-data": components["schemas"]["ReplayUploadBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReplayUploadResponse"];
                };
            };
        };
    };
    "get-{region}-players-activity": {
        parameters: {
            query?: {
                /** @description How far back an account counts as active. */
                window?: "24h" | "7d" | "30d";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerActivity"];
                };
            };
        };
    };
    "get-{region}-battles-{id}": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description The game's own battle id (`arenaUniqueID`), as digits. A string, not a number: it runs to 19 digits.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BattleDetailResponse"];
                };
            };
        };
    };
    "post-{region}-battles-{id}-comment": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description The game's own battle id (`arenaUniqueID`), as digits. A string, not a number: it runs to 19 digits.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["BattleCommentBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BattleCommentResponse"];
                };
            };
        };
    };
    "post-{region}-battles-{id}-comment-delete": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description The game's own battle id (`arenaUniqueID`), as digits. A string, not a number: it runs to 19 digits.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["BattleCommentDeleteBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BattleCommentDeleteResponse"];
                };
            };
        };
    };
    "get-{region}-battles-{id}-comments": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description The game's own battle id (`arenaUniqueID`), as digits. A string, not a number: it runs to 19 digits.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BattleCommentsResponse"];
                };
            };
        };
    };
    "get-{region}-battles-{id}-replay": {
        parameters: {
            query?: {
                /** @description The account whose recording to read, one of the battle's `recorders`. Each participant who recorded the battle has their own point of view; without it, the battle's first recording. */
                recorder?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description The game's own battle id (`arenaUniqueID`), as digits. A string, not a number: it runs to 19 digits.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BattleReplayResponse"];
                };
            };
        };
    };
    "post-{region}-battles-{id}-view": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description The game's own battle id (`arenaUniqueID`), as digits. A string, not a number: it runs to 19 digits.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["BattleViewBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BattleViewResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerDetailResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-achievements": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerAchievementsResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-battles": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
                /** @description Which page of `limit` battles, newest first, counted from one. The first by default; `total` in the answer says how many there are. */
                page?: number;
                /** @description Only battles of this mode, by the game's own `bonusType` (1 is random battles). `facets.modes` lists the ones this account has. */
                mode?: number;
                /** @description Only battles this account fought in this vehicle, by its tank id. `facets.tanks` lists the ones it has. */
                tank?: number;
                /** @description Only battles on this arena, by the game's own map id (`05_prohorovka`). `facets.maps` lists the ones it has. */
                map?: string;
                /** @description Only battles this account won, lost or drew. */
                result?: "win" | "loss" | "draw";
                /** @description `true` to also answer `facets`: every mode, vehicle, map and result this account's battles have, counted over all of them regardless of the filters above. Left out by default, since only a page that draws filters needs it. */
                facets?: "true" | "false";
                /** @description Battles per page, newest first. Ten by default, a hundred at most. */
                limit?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerBattlesResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-battles-economy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerModeEconomy"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-battles-players": {
        parameters: {
            query?: {
                /** @description Only count battles of this mode, by the game's own `bonusType` (1 is random battles). */
                mode?: number;
                /** @description Only count battles this account fought in this vehicle, by its tank id. */
                tank?: number;
                /** @description Only count battles on this arena, by the game's own map id (`05_prohorovka`). */
                map?: string;
                /** @description Only count battles this account won, lost or drew. */
                result?: "win" | "loss" | "draw";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerBattleEncountersResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-boards": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerBoardsResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-clan": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerClan"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-maneuvers": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerManeuversResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-onslaught": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerOnslaughtResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-period": {
        parameters: {
            query?: {
                /** @description Read back this many days from now (1 to 365). Give this or `battles`. */
                days?: number;
                /** @description Read back over the player's last N battles (1 to 10000). Give this or `days`. */
                battles?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerStatWindow"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-period-mode": {
        parameters: {
            query: {
                /** @description The mode, by the player detail's own key under `strongholds`: skirmish, fortified (Advances), epic (Grand Battles), ranked, fallout (Rampage), cwAbsolute, cwChampion, cwMiddle (the three Clan Wars tiers). */
                mode: "skirmish" | "fortified" | "epic" | "ranked" | "fallout" | "cwAbsolute" | "cwChampion" | "cwMiddle";
                /** @description Read back this many days from now (1 to 365). Give this or `battles`. */
                days?: number;
                /** @description Read back over the player's last N battles IN THIS MODE (1 to 10000). Give this or `days`. */
                battles?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerModeStatWindow"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-sessions": {
        parameters: {
            query?: {
                /** @description Bucket size for the sessions. */
                granularity?: "daily" | "weekly" | "monthly";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerSessions"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-skirmish": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerSkirmishResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-tanks": {
        parameters: {
            query?: {
                mode?: components["schemas"]["battleMode"];
                /** @description Read every row over the last N days (1 to 365) instead of the vehicle's career. Give at most one of this or `battles`. Random Battles only: ignored under any other `mode`. */
                days?: number;
                /** @description Read every row over the player's last N battles (1 to 10000) instead of the vehicle's career. Give at most one of this or `days`. Random Battles only: ignored under any other `mode`. */
                battles?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerTanksResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-tanks-{slug}": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerTankDetail"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-tanks-{slug}-loadout": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerTankLoadoutResponse"];
                };
            };
        };
    };
    "post-{region}-players-{nickname}-enqueue": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Estimated seconds until the refresh completes. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        estimatedSeconds: null;
                        queued: boolean;
                    };
                };
            };
        };
    };
    "get-{region}-players-{nickname}-sse": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: never;
    };
    "get-{region}-clans-search": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanSearchResponse"];
                };
            };
        };
    };
    "get-{region}-clans-search-ndjson": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanSearchChunk"];
                };
            };
        };
    };
    "get-{region}-clans-stronghold-top": {
        parameters: {
            query?: {
                /** @description Stronghold mode/tier (default t10). */
                tier?: "advances" | "t11" | "t10" | "t8" | "t6";
                /** @description Ranking column (default sr). */
                sort?: "sr" | "srb" | "elo" | "battles" | "winrate";
                /** @description Window the stats are computed over: the last 24 hours, 7 days, 30 days, or all-time (default overall). */
                period?: "24h" | "7d" | "30d" | "overall";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StrongholdTopResponse"];
                };
            };
        };
    };
    "get-{region}-clans-top": {
        parameters: {
            query?: {
                period?: components["schemas"]["clanPeriodField"];
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                metric?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
                lang?: components["schemas"]["langField"];
                /** @deprecated */
                language?: components["schemas"]["deprecatedLangField"];
                strict?: components["schemas"]["strictField"];
                languages?: components["schemas"]["withLanguagesField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TopClansResponse"];
                };
            };
        };
    };
    "get-{region}-clans-compare": {
        parameters: {
            query: {
                /** @description Clan tags to compare (2 to 4). */
                tags: string[];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClansCompare"];
                };
            };
        };
    };
    "get-{region}-clans-finder": {
        parameters: {
            query?: {
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                metric?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
                lang?: components["schemas"]["recruitmentLangField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanFinderResponse"];
                };
            };
        };
    };
    "get-{region}-clans-finder-me": {
        parameters: {
            query?: {
                /** @description Maximum number of rows to return. Out-of-range values are clamped. */
                limit?: number;
                metric?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
                lang?: components["schemas"]["recruitmentLangField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanFinderMeResponse"];
                };
            };
        };
    };
    "get-{region}-clans-languages": {
        parameters: {
            query?: {
                period?: components["schemas"]["clanPeriodField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanLanguagesResponse"];
                };
            };
        };
    };
    "get-{region}-clans-onslaught": {
        parameters: {
            query?: {
                /** @description Season event id to load (default the current season). From the seasons list on the leaderboard. */
                season?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OnslaughtClansResponse"];
                };
            };
        };
    };
    "get-{region}-clans-onslaught-me": {
        parameters: {
            query?: {
                /** @description Season event id (default the current season), as the board's own `season`. */
                season?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OnslaughtClansMeResponse"];
                };
            };
        };
    };
    "get-{region}-clans-stronghold-top-me": {
        parameters: {
            query?: {
                /** @description Stronghold mode/tier (default t10). */
                tier?: "advances" | "t11" | "t10" | "t8" | "t6";
                /** @description Ranking column (default sr). */
                sort?: "sr" | "srb" | "elo" | "battles" | "winrate";
                /** @description Window the stats are computed over: the last 24 hours, 7 days, 30 days, or all-time (default overall). */
                period?: "24h" | "7d" | "30d" | "overall";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StrongholdTopMeResponse"];
                };
            };
        };
    };
    "get-{region}-clans-top-me": {
        parameters: {
            query?: {
                period?: components["schemas"]["clanPeriodField"];
                metric?: "wn7" | "wn8" | "wnx" | "pr" | "wtr";
                lang?: components["schemas"]["langField"];
                strict?: components["schemas"]["strictField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TopClansMeResponse"];
                };
            };
        };
    };
    "get-{region}-clans-tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CompetitiveClansResponse"];
                };
            };
        };
    };
    "get-{region}-maneuvers": {
        parameters: {
            query?: {
                /** @description The board to page through. Omitted, both are served, each sliced by the same `offset` and `limit`; named, the other one comes back empty. */
                board?: "players" | "clans";
                /** @description Rows per board, 1-1000 (default 100). */
                limit?: number;
                /** @description Rows to skip on each board, after searching and ordering (default 0). The whole board is reachable, not only its first rows. */
                offset?: number;
                /** @description The column the boards are ordered on (default `fame-points`, the board's own order). `gain` and `move` are the last 24 hours. */
                sort?: "fame-points" | "gain" | "move";
                /** @description Direction of `sort` (default `desc`). Rows with no figure on the sorted column come last either way. */
                order?: "desc" | "asc";
                /** @description The column `min` and `max` bound. A row with no figure on it (a 24h move before the captures reach back a day) is left out. */
                range?: "fame-points" | "gain" | "move";
                /** @description Lowest value kept on the `range` column, inclusive. */
                min?: number;
                /** @description Highest value kept on the `range` column, inclusive. */
                max?: number;
                /**
                 * @description Case-insensitive search: a player's nickname, or a clan's tag or name. Rows keep their real place.
                 * @example uni
                 */
                q?: string;
                /** @description The edition to read, by its identifier (an `eventName` from `editions`). Defaults to the newest edition recorded. */
                edition?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManeuversBoardResponse"];
                };
            };
        };
    };
    "get-{region}-maneuvers-clans-me": {
        parameters: {
            query?: {
                /** @description The edition, as the board's own `edition` (default the current one). */
                edition?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManeuversClansMeResponse"];
                };
            };
        };
    };
    "get-{region}-maneuvers-history": {
        parameters: {
            query?: {
                /** @description The edition to read, by its identifier. Defaults to the newest edition recorded. */
                edition?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManeuversHistoryResponse"];
                };
            };
        };
    };
    "get-{region}-maneuvers-me": {
        parameters: {
            query?: {
                /** @description The edition, as the board's own `edition` (default the current one). */
                edition?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManeuversMeResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanOverviewResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-maneuvers": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanManeuversResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-onslaught": {
        parameters: {
            query?: {
                /** @description Season event id to load (default the current season). From the seasons list on the leaderboard. */
                season?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanOnslaughtResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-period": {
        parameters: {
            query: {
                /** @description Read back this many days from now (1 to 365). */
                days: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanStatWindow"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-supporters": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanSupporters"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-videos": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanVideosResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-members": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanMembersResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-previous-clans": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanPreviousClansResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-activity": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanActivityResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-stronghold": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanStrongholdResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-clan-wars": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanWarsResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-vehicles": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanVehiclesResponse"];
                };
            };
        };
    };
    "post-{region}-clans-{tag}-enqueue": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Estimated seconds until the refresh completes. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        estimatedSeconds: number;
                    };
                };
            };
        };
    };
    "get-{region}-clans-{tag}-sse": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: never;
    };
    "get-{region}-tanks-search": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankSearchResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-search-ndjson": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankSearchChunk"];
                };
            };
        };
    };
    "get-{region}-ratings-mine": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnRatingsResponse"];
                };
            };
        };
    };
    "get-{region}-tanks": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankPerfResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-changes": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankChangesResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-compare": {
        parameters: {
            query: {
                /** @description Columns to compare (2 to 4). A slug on its own, or suffixed with the game client to read it on (`is-7@ct`) or with its position among the columns showing that same vehicle (`is-7~2`, one tank under two setups). */
                slugs: string[];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TanksCompare"];
                };
            };
        };
    };
    "get-{region}-tanks-ratings": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankRatingBoardResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-spotlight": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankSpotlightResponse"];
                };
            };
        };
    };
    "get-{region}-videos": {
        parameters: {
            query?: {
                /** @description Narrow to one video's battles, ordered by timestamp. */
                videoId?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CommunityVideosResponse"];
                };
            };
        };
    };
    "post-{region}-videos-edit": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["VideoEditBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VideoEditResponse"];
                };
            };
        };
    };
    "get-{region}-videos-editable": {
        parameters: {
            query: {
                /** @description The suggestion to read back. */
                id: number;
                /** @description Signed moderator link, from the moderation channel. */
                token?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VideoEditableResponse"];
                };
            };
        };
    };
    "get-{region}-videos-mine": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MyVideosResponse"];
                };
            };
        };
    };
    "post-{region}-videos-suggest": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["VideoSuggestBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VideoSuggestResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-specifications": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankSpecsResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-economics": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankEconomicsResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-marks-of-excellence": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankMoeResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-marks-of-mastery": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankMasteryResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankPerfRow"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-detail": {
        parameters: {
            query?: {
                /** @description Which game client to read the vehicle's characteristics from. `ct` serves what the running Common Test build makes of it, so a tank can be inspected and configured the way the next update would ship it. Falls back to live when no test is running or when it leaves this vehicle alone. */
                client?: "live" | "ct";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankDetail"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-history": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankHistoryResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-loadouts": {
        parameters: {
            query?: {
                /** @description Which battle mode to count, random by default. Modes are never pooled: each has its own economy and its own idea of a good result, so every figure in the response belongs to the one asked for. The modes field says which ones hold anything for this vehicle. */
                mode?: "random" | "onslaught" | "skirmish" | "advance";
                language?: components["schemas"]["answerLanguageField"];
                /** @description Count this vehicle's twins with it, false by default: the vehicles that are this one under another name, listed in the tank detail's `twins` (the Dream Chaser is the SDP wz 66 Grom). Wargaming records each id apart, so their battles are otherwise counted on their own page only. Each best player's `tankId` says which of them their row is on. */
                twins?: "true" | "false";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankLoadoutsResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-mark-holders": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankMarkHolders"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-mark-holders-me": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankMarkHoldersMeResponse"];
                };
            };
        };
    };
    "post-{region}-tanks-{slug}-rate": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["TankRateBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankRateResponse"];
                };
            };
        };
    };
    "post-{region}-tanks-{slug}-rate-withdraw": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankRateWithdrawResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-ratings": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankRatingsResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-ratings-me": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankRatingMeResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-similar": {
        parameters: {
            query?: {
                /** @description How many matches to return. Out-of-range values are clamped. */
                limit?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SimilarTanks"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-top-players-me": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankTopPlayersMeResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-videos": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankVideosResponse"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-specifications": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankSpecRow"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-economics": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankEconRow"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-marks-of-excellence": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankMoeRow"];
                };
            };
        };
    };
    "get-{region}-tanks-{slug}-marks-of-mastery": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TankMasteryRow"];
                };
            };
        };
    };
    "get-streamers-live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LiveStreamersResponse"];
                };
            };
        };
    };
    "get-streamers-live-sse": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: never;
    };
    "get-twitch-{login}-badges": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Twitch channel login, e.g. `license__`. */
                login: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TwitchChatBadgesResponse"];
                };
            };
        };
    };
    "get-{region}-modes-economy": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ModeEconomy"];
                };
            };
        };
    };
    "get-{region}-server-stats": {
        parameters: {
            query?: {
                /** @description How far back the population series reads. */
                range?: "day" | "week" | "month" | "year";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ServerStats"];
                };
            };
        };
    };
    "get-servers-compare": {
        parameters: {
            query?: {
                /** @description How far back the population series reads. */
                range?: "day" | "week" | "month" | "year";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ServerComparison"];
                };
            };
        };
    };
    "get-{region}-server-online-sse": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: never;
    };
    "get-{region}-coverage": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Coverage"];
                };
            };
        };
    };
    "get-{region}-resolve": {
        parameters: {
            query?: {
                /** @description Account ids. Up to 100. */
                players?: number[];
                /** @description Clan ids. Up to 100. */
                clans?: number[];
                /** @description Clan tags, case-insensitive. Up to 100. */
                tags?: string[];
                /** @description Player nicknames, case-insensitive. Up to 100. The nickname an account wears NOW, never one it used to: a roster shows who is in the room, and answering through a name history would confidently name an account that no longer answers to what the roster printed. */
                names?: string[];
                /** @description `<account id>:<vehicle id>` pairs, up to 60. Each one is answered in `vehicles` with what that account has done on that vehicle. The vehicle id is Wargaming's `tank_id`, which is the game client's own compact descriptor, so a client reads it off the roster it is drawing. */
                vehicles?: string[];
                /** @description Which mode the `vehicles` figures should cover. Omitted, they cover every mode together. Frontline, Onslaught and Steel Hunter are absent on purpose: Wargaming publishes no per-vehicle statistics for them at all, so a client in one of those battles omits this and reads the whole record. */
                mode?: "random" | "clan" | "company" | "globalmap" | "stronghold_skirmish" | "stronghold_defense" | "epic" | "ranked_10x10" | "team" | "regular_team" | "fallout";
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ResolveResponse"];
                };
            };
        };
    };
    "get-{region}-search-resolve": {
        parameters: {
            query?: {
                /** @description Account ids, comma separated. */
                players?: string;
                /** @description Clan ids, comma separated. */
                clans?: string;
                /** @description Vehicle ids, comma separated. */
                tanks?: string;
                /** @description Arena ids, comma separated. */
                maps?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SearchResolveResponse"];
                };
            };
        };
    };
    "post-feedback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["FeedbackBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FeedbackResponse"];
                };
            };
        };
    };
    "get-health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
        };
    };
    "get-mods": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ModsResponse"];
                };
            };
        };
    };
    "get-rates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExchangeRates"];
                };
            };
        };
    };
    "get-ratings-scales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RatingScalesResponse"];
                };
            };
        };
    };
    "get-sources": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DataSources"];
                };
            };
        };
    };
    "get-support-funding": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FundingSummary"];
                };
            };
        };
    };
    "get-support-podium": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupportersPodium"];
                };
            };
        };
    };
    "get-support-tiers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupporterTiers"];
                };
            };
        };
    };
    "get-usage-bot": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BotUsage"];
                };
            };
        };
    };
    "get-usage-mod": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ModUsage"];
                };
            };
        };
    };
    "get-usage-site": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SiteUsage"];
                };
            };
        };
    };
    "post-mcp": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["McpResponse"];
                };
            };
        };
    };
    "get-{region}-maps-search": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapSearchResponse"];
                };
            };
        };
    };
    "get-glossary-search": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GlossarySearchResponse"];
                };
            };
        };
    };
    "get-{region}-maps-search-ndjson": {
        parameters: {
            query: {
                /**
                 * @description Search prefix.
                 * @example uni
                 */
                q: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapSearchChunk"];
                };
            };
        };
    };
    "get-{region}-calendar": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
                /**
                 * @description Only the entries falling in this month, in UTC, written `YYYY-MM` (e.g. `2026-12`): an entry running across the month's edges is returned on both months. Omitted, every entry is returned.
                 * @example 2026-12
                 */
                month?: string;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CalendarResponse"];
                };
            };
        };
    };
    "get-{region}-maps": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapsListResponse"];
                };
            };
        };
    };
    "get-{region}-maps-changes": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapChangesResponse"];
                };
            };
        };
    };
    "get-{region}-maps-ratings": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapRatingBoardResponse"];
                };
            };
        };
    };
    "get-{region}-maps-ratings-mine": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OwnMapRatingsResponse"];
                };
            };
        };
    };
    "get-{region}-tournaments": {
        parameters: {
            query?: {
                /** @description Which slice of the catalogue: what can still be entered or watched, what has been played, or everything. */
                show?: "open" | "completed" | "all";
                /** @description Only tournaments in this lifecycle state. */
                status?: "upcoming" | "registration_started" | "registration_finished" | "running" | "finished" | "complete";
                /**
                 * @description Free text over the title and the prize. Battle types are not searched: they are named in the reader's own language from a catalogue the database never sees, so use `modes` for those.
                 * @example uni
                 */
                q?: string;
                /** @description Only tournaments played in at least one of these battle types. */
                modes?: components["schemas"]["tournamentGameModeField"][];
                /** @description Only these team sizes, as the battle is played (7 for a 7v7). */
                sizes?: number[];
                /** @description Only tournaments admitting one of these vehicle tiers. A band of VIII-X answers to all three. */
                tiers?: number[];
                /** @description Only the events Wargaming itself flags, never the numbered dailies. */
                featured?: boolean;
                /** @description Which column `range_min`/`range_max` band. Ignored when neither bound is given. */
                range_column?: "teams" | "tier" | "format";
                /** @description Lower bound on `range_column`, inclusive. */
                range_min?: number;
                /** @description Upper bound on `range_column`, inclusive. */
                range_max?: number;
                /** @description Which column to order by. Newest first when absent. */
                sort?: "date" | "title" | "tier" | "format" | "teams";
                /** @description Which way `sort` runs. */
                dir?: "asc" | "desc";
                /** @description How many tournaments to return. */
                limit?: number;
                /** @description How many tournaments to skip. */
                offset?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TournamentsListResponse"];
                };
            };
        };
    };
    "get-glossary": {
        parameters: {
            query?: {
                category?: components["schemas"]["glossaryCategoryField"];
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GlossaryListResponse"];
                };
            };
        };
    };
    "get-glossary-anchors": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GlossaryAnchorsResponse"];
                };
            };
        };
    };
    "get-og": {
        parameters: {
            query?: {
                /** @description Card title. */
                title?: string;
                /** @description Card subtitle. */
                subtitle?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-clans-compare": {
        parameters: {
            query: {
                /** @description Clan tags to compare (2 to 4). */
                tags: string[];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-players-compare": {
        parameters: {
            query: {
                /** @description Player nicknames to compare (2 to 4). */
                names: string[];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-tanks-compare": {
        parameters: {
            query: {
                /** @description Columns to compare (2 to 4). A slug on its own, or suffixed with the game client to read it on (`is-7@ct`) or with its position among the columns showing that same vehicle (`is-7~2`, one tank under two setups). */
                slugs: string[];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-{region}-clans-{tag}-tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClanTournamentsResponse"];
                };
            };
        };
    };
    "get-{region}-maps-{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapDetailResponse"];
                };
            };
        };
    };
    "get-{region}-maps-{slug}-history": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapHistoryResponse"];
                };
            };
        };
    };
    "get-{region}-maps-{slug}-positions": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapPositionsResponse"];
                };
            };
        };
    };
    "post-{region}-maps-{slug}-rate": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["MapRateBody"];
            };
        };
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapRateResponse"];
                };
            };
        };
    };
    "post-{region}-maps-{slug}-rate-withdraw": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapRateWithdrawResponse"];
                };
            };
        };
    };
    "get-{region}-maps-{slug}-ratings": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapRatingsResponse"];
                };
            };
        };
    };
    "get-{region}-maps-{slug}-ratings-me": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapRatingMeResponse"];
                };
            };
        };
    };
    "get-{region}-maps-{slug}-statistics": {
        parameters: {
            query?: {
                /** @description Which battle mode to count, random by default. Modes are never pooled: each has its own team size, length and idea of a good result, so every figure in the response belongs to the one asked for. The modes field says which ones hold battles on this map. */
                mode?: "random" | "onslaught" | "skirmish" | "advance";
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapStatisticsResponse"];
                };
            };
        };
    };
    "get-{region}-maps-{slug}-videos": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MapVideosResponse"];
                };
            };
        };
    };
    "get-{region}-players-{nickname}-tournaments": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlayerTournamentsResponse"];
                };
            };
        };
    };
    "get-{region}-tournaments-{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tournament id.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TournamentDetailResponse"];
                };
            };
        };
    };
    "get-{region}-tournaments-{id}-team-{teamId}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tournament id.
                 * @example 123
                 */
                id: string;
                /**
                 * @description Team id within that tournament.
                 * @example 123
                 */
                teamId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TournamentTeamRosterResponse"];
                };
            };
        };
    };
    "get-glossary-{slug}": {
        parameters: {
            query?: {
                language?: components["schemas"]["answerLanguageField"];
            };
            header?: never;
            path: {
                /**
                 * @description Term slug, e.g. `wn8`.
                 * @example slug
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GlossaryTermResponse"];
                };
            };
        };
    };
    "get-og-{region}-battles-{id}": {
        parameters: {
            query?: {
                /** @description The account whose battle the card shows: their result, vehicle and figures. Without it, the battle as a whole. */
                player?: number;
            };
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description The game's own battle id (`arenaUniqueID`), as digits. A string, not a number: it runs to 19 digits.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-clans-{tag}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Clan tag.
                 * @example FAME
                 */
                tag: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-maps-{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Map slug (e.g. prokhorovka).
                 * @example prokhorovka
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-players-{nickname}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Player nickname.
                 * @example Animal
                 */
                nickname: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-tanks-{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tank slug (e.g. is-7).
                 * @example is-7
                 */
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-tournaments-{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tournament id.
                 * @example 123
                 */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
    "get-og-{region}-tournaments-{id}-team-{teamId}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @example eu */
                region: "eu" | "na" | "asia" | "cn";
                /**
                 * @description Tournament id.
                 * @example 123
                 */
                id: string;
                /**
                 * @description Team id within that tournament.
                 * @example 123
                 */
                teamId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": components["schemas"]["ogImageResponse"];
                };
            };
        };
    };
}
