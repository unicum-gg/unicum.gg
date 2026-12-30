// A subpath rather than the barrel: the proxy reads this file, and the barrel
// pulls `env.ts`, which would stop `proxy.test.ts` from loading the proxy.
import { AUTH_REGION_COOKIE } from "@unicum.gg/shared/constants/auth";
import { LOCALE_COOKIE } from "@/lib/translations";

const STORAGE = {
  LOCAL_STORAGE: {
    HERO_VIDEO_PLAYING: "unicum.hero-video-playing",
    COOKIE_CONSENT: "unicum.cookie-consent",
    COOKIE_PREFERENCES: "unicum.cookie-preferences",
    SEARCH_HISTORY: "unicum.search-history",
    HIDE_STREAMS: "unicum.hide-streams",
    // How a reader likes the tank viewer to show them a vehicle: the texture
    // set, the wandering camera, the running tracks, the framing. Their own
    // answers rather than the vehicle's, which is why they are kept here and
    // not in the shared link.
    VIEWER_PREFS: "unicum.viewer-prefs",
    // When the owner last answered "not now" to the support ask on their own
    // profile, as epoch milliseconds.
    SUPPORT_NUDGE_DISMISSED: "unicum.support-nudge-dismissed",
    // "off" once the reader turned the seasonal decorations off. Mirrored onto
    // `html[data-season-off]` before paint by `components/document`.
    SEASON_OFF: "unicum.season-off",
    // The question a signed-out reader typed into the AI chat before being
    // asked to sign in, sent once they come back signed in. Session storage:
    // the sign-in round trip stays in the tab, and nothing should outlive it.
    CHAT_PENDING_QUESTION: "unicum.chat-pending-question",
    // Set while a signed-in reader uses the chat, holding the model they last
    // had: lets the page draw the signed-in layout while the session is still
    // being read, instead of flashing the signed-out one.
    CHAT_SIGNED_IN: "unicum.chat-signed-in",
    // Where the reader first came from (source, medium, campaign, landing
    // page), written once on the first visit and attached to the conversion
    // events. See `services/analytics/attribution`.
    ANALYTICS_ATTRIBUTION: "unicum.analytics-attribution",
    // The id of the last account whose sign-up was reported, so a reload in
    // the minutes after creating an account does not report it twice.
    ANALYTICS_SIGN_UP_REPORTED: "unicum.analytics-sign-up-reported",
  },
  // Kept for the length of one visit rather than one device: what they hold is
  // about this arrival, so a second tab tomorrow must not inherit it.
  SESSION_STORAGE: {
    // How far a visit that arrived from a Google Ads click has been counted:
    // "pending" once the arrival is in, "spent" once a player profile was
    // opened. See `components/paid-visit`.
    PAID_VISIT: "unicum.paid-visit",
  },
  // BroadcastChannel names. Same `unicum.*` namespace as the rest: a channel
  // name is shared with every other script on the origin exactly like a storage
  // key is.
  CHANNELS: {
    STREAMERS_LIVE: "unicum.streamers-live",
    // One per region, since the counter is measured per server.
    SERVER_ONLINE: (region: string) => `unicum.server-online.${region}`,
  },
  COOKIES: {
    REGION: "unicum.region",
    // Interface language. Written by the proxy on every localized request and
    // by the language menu, so a reader who once picked one lands on it from a
    // bare URL afterwards. Distinct from REGION (the server whose data is being
    // read) and from AUTH_REGION (where the player's account lives): a French
    // reader on the NA leaderboards is an ordinary combination.
    LOCALE: LOCALE_COOKIE,
    // Region of the player's Wargaming ACCOUNT, written by the WG callback once
    // a login has actually been verified. Distinct from REGION, which is only
    // the data the reader is browsing: a NA player reading EU clans logs in on
    // NA. The name is shared with `@unicum.gg/core/auth`, which writes it.
    AUTH_REGION: AUTH_REGION_COOKIE,
    RATING: "unicum.rating",
    // Whether the reader hid the desktop sidebar. A cookie rather than local
    // storage so the pre-paint script in `components/document` can mirror it
    // onto `html[data-sidebar]` before the first frame, like the rating.
    SIDEBAR: "unicum.sidebar",
    // The sidebar groups the reader folded, space-separated ids. Mirrored onto
    // `html[data-sidebar-collapsed]` before paint for the same reason.
    SIDEBAR_COLLAPSED: "unicum.sidebar-collapsed",
    PERIOD: "unicum.period",
    // The three period columns of the player and clan stats tables, as the
    // reader set them (`7d,1000b,30d`). The reader's own choice rather than
    // the page's, so it follows them from one page to the next (see
    // `StatWindowScope` for what a clan makes of a battle window).
    STAT_WINDOWS: "unicum.stat-windows",
    // Free-XP pricing prefs shared across the tank page + economics table: the
    // tier you free-XP from, and the XP-to-gold conversion rate (25 normally,
    // 40 during a promo, editable).
    FREE_XP_TIER: "unicum.free-xp-tier",
    XP_RATE: "unicum.xp-rate",
    // Cards or table on the tank index's Videos tab.
    VIDEO_VIEW: "unicum.video-view",
    // CSRF nonce for the Discord "Add to Discord" OAuth flow (/api/discord/*).
    DISCORD_OAUTH_STATE: "unicum.discord-oauth-state",
    // Signed context {nonce, region, tag} for the boost-notification connect
    // flow, and the resulting server options carried back to the picker.
    DISCORD_BOOST_STATE: "unicum.discord-boost-state",
    DISCORD_BOOST_GUILDS: "unicum.discord-boost-guilds",
  },
};

export default STORAGE;
