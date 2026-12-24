import STORAGE from "@/constants/storage";
import type { AnalyticsProps } from "./events";

/** Where a reader first came from, as kept in local storage. */
interface Attribution {
  source: string;
  medium: string;
  campaign?: string;
  landing: string;
}

/** Long enough for any host or campaign name, short enough that a hostile query cannot fill the property. */
const MAX_LENGTH = 100;

const clip = (value: string) => value.slice(0, MAX_LENGTH);

/**
 * Records where this browser first came from, once: the `utm_` tags when the
 * link carried them, else the referring host, else "direct".
 *
 * First touch rather than last: the question this answers is what brought a
 * reader to the site at all, and a supporter usually pays on a later visit
 * typed straight into the address bar, which last touch would credit to
 * "direct" every time. Measured on the one donation investigated: account made
 * on 2026-10-08, payment on 2026-12-19, nothing in between.
 *
 * Only an EXTERNAL referrer counts, for the reason the pageview gate gives:
 * while the Cloudflare challenge is up every load carries a referrer from our
 * own origin. The landing page is the path alone, never the query, because
 * `/connect/start` carries a Wargaming access token there.
 */
export function captureAttribution(): void {
  try {
    if (localStorage.getItem(STORAGE.LOCAL_STORAGE.ANALYTICS_ATTRIBUTION)) return;
    const params = new URLSearchParams(window.location.search);
    let host: string | null = null;
    if (document.referrer) {
      const referrer = new URL(document.referrer);
      if (referrer.origin !== window.location.origin) {
        host = referrer.hostname.replace(/^www\./, "");
      }
    }
    const utmSource = params.get("utm_source");
    const campaign = params.get("utm_campaign");
    const attribution: Attribution = {
      source: clip(utmSource ?? host ?? "direct"),
      medium: clip(params.get("utm_medium") ?? (utmSource ? "unknown" : host ? "referral" : "none")),
      ...(campaign ? { campaign: clip(campaign) } : {}),
      landing: clip(window.location.pathname),
    };
    localStorage.setItem(STORAGE.LOCAL_STORAGE.ANALYTICS_ATTRIBUTION, JSON.stringify(attribution));
  } catch {
    // Storage refused (private mode, quota) or a malformed referrer: the
    // events simply go out without a source.
  }
}

/** The stored first touch as event properties, or nothing when none was recorded. */
export function attributionProps(): AnalyticsProps {
  try {
    const raw = localStorage.getItem(STORAGE.LOCAL_STORAGE.ANALYTICS_ATTRIBUTION);
    if (!raw) return {};
    const a = JSON.parse(raw) as Partial<Attribution>;
    const props: AnalyticsProps = {};
    if (a.source) props.first_source = a.source;
    if (a.medium) props.first_medium = a.medium;
    if (a.campaign) props.first_campaign = a.campaign;
    if (a.landing) props.first_landing = a.landing;
    return props;
  } catch {
    return {};
  }
}
