import { Region, REGION_WOT_HOST } from "../../region";
import type { Transport } from "../../client/transport";
import { RateLimit } from "../../client/rate-limiter";
import { WargamingHttpError } from "../../client/transport";
import { assertNotChallenge } from "./events";

/** A vehicle the region's Premium Shop sells, as the Tankopedia lists it. */
export type TankopediaShopVehicle = {
  /** The vehicle's id, the same number as the API's `tank_id`. */
  vehicleCd: number;
  /** The client tag (`G51_Lowe`), which the vehicle's page address carries. */
  techName: string;
};

type ByFiltersResponse = {
  status?: string;
  data?: { parameters?: string[]; data?: unknown[][] };
};

const BUY_BUTTON =
  /class="[^"]*\bjs-buy-button\b[^"]*"[^>]*\bhref="([^"]+)"|\bhref="([^"]+)"[^>]*class="[^"]*\bjs-buy-button\b/;

/**
 * The Tankopedia on `worldoftanks.<tld>`, read for what it knows about the
 * Premium Shop.
 *
 * The shop itself answers by the visitor's address (an anonymous session takes
 * its realm from the IP's country), so read from one server it only ever shows
 * one realm. Each realm's Tankopedia does not: it is rendered for its own
 * realm whoever asks, and its catalogue takes an `in_premium_shop` filter (the
 * one its own vehicle list sends) while every vehicle page on sale carries a
 * "Buy" button holding that realm's product link. Measured 2026-12-24 from
 * France and from our Austrian host alike: EU 55 vehicles, NA 54, Asia 56, the
 * Löwe as product 19044, 15931 and 15182.
 *
 * Both are portal pages and spend the portal budget. The vehicle pages are
 * HTML and the portal's bot shield answers some of those with its
 * interstitial (on EU it answers one of our two egress addresses every time),
 * so `buyLink` throws `PortalChallengeError` rather than reading the shield as
 * a vehicle that is not on sale. The catalogue is JSON and has not been seen
 * shielded.
 */
export class PortalTankopediaResource {
  constructor(
    private readonly t: Transport,
    private readonly region: Region,
  ) {}

  /** Every vehicle the region's Premium Shop sells today. */
  async premiumShopVehicles(): Promise<TankopediaShopVehicle[]> {
    const url = new URL(
      `https://${REGION_WOT_HOST[this.region]}/wotpbe/tankopedia/api/vehicles/by_filters/`,
    );
    url.searchParams.set("filter[language]", "en");
    url.searchParams.set("filter[premium]", "1");
    url.searchParams.set("filter[in_premium_shop]", "1");
    const body = await this.t.getJson<ByFiltersResponse>(url, {
      region: this.region,
      limit: RateLimit.Portal,
    });
    const parameters = body.data?.parameters;
    const rows = body.data?.data;
    if (body.status !== "ok" || !parameters || !rows) {
      throw new Error(`The ${this.region} Tankopedia answered its catalogue without data`);
    }
    // The rows are positional, so the columns are found by name rather than
    // by an index the Tankopedia is free to move.
    const cd = parameters.indexOf("vehicle_cd");
    const tech = parameters.indexOf("tech_name");
    if (cd < 0 || tech < 0) {
      throw new Error(`The ${this.region} Tankopedia catalogue lost vehicle_cd or tech_name`);
    }
    return rows.flatMap((row) =>
      typeof row[cd] === "number" && typeof row[tech] === "string"
        ? [{ vehicleCd: row[cd] as number, techName: row[tech] as string }]
        : [],
    );
  }

  /**
   * The Premium Shop link on a vehicle's Tankopedia page, without its tracking
   * parameters, or null when the page has no "Buy" button (the vehicle is not
   * on sale) or does not exist.
   */
  async buyLink({ vehicleCd, techName }: TankopediaShopVehicle): Promise<string | null> {
    const url = new URL(
      `https://${REGION_WOT_HOST[this.region]}/en/tankopedia/${vehicleCd}-${techName}/`,
    );
    let html: string;
    try {
      html = await this.t.getText(url, { region: this.region, limit: RateLimit.Portal });
    } catch (err) {
      if (err instanceof WargamingHttpError && err.status === 404) return null;
      throw err;
    }
    assertNotChallenge(html, this.region, url);
    const match = BUY_BUTTON.exec(html);
    const href = match?.[1] ?? match?.[2];
    if (!href) return null;
    const link = new URL(href.replaceAll("&amp;", "&"));
    link.search = "";
    return link.toString();
  }
}
