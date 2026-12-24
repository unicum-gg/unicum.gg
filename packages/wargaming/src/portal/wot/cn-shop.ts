import { Region } from "../../region";
import type { Transport } from "../../client/transport";
import { RateLimit } from "../../client/rate-limiter";

/** The Chinese shop's host, run by 360 rather than by Wargaming. */
export const CN_SHOP_HOST = "shop.wot.360.cn";

/** A vehicle the Chinese shop sells on its own, with the product it sells it as. */
export type CnShopVehicle = {
  /** The vehicle's id, the same number as the API's `tank_id`. */
  vehicleCd: number;
  /** The product's code (`ps_481`), which its page address carries. */
  productCode: string;
  /** The product's page on the shop. */
  url: string;
  /** What the shop charges for it, in yuan. */
  price: number;
};

/** The currency the Chinese shop bills in. */
export const CN_SHOP_CURRENCY = "CNY";

type ProductListResponse = {
  errno?: number;
  errmsg?: string;
  data?: {
    list?: {
      product_code?: string;
      type?: string;
      price?: string;
      package_content?: { showType?: string; vehicle_id?: string }[];
    }[];
  };
};

/** Far above the forty-odd vehicles it sells, so one page is the whole list. */
const PAGE_SIZE = 200;

/**
 * The Chinese realm's shop at `shop.wot.360.cn`.
 *
 * China's Tankopedia lists what is on sale like the other three realms' but
 * carries no "Buy" button, because the shop is not Wargaming's: it is a
 * single-page app run by 360, whose own JSON lists every product of a category
 * with the vehicle inside it. It refuses a request without its own address as
 * `Referer` ("invalid REFERER"), which is the only thing it asks for. Measured
 * 2026-12-24: 46 vehicles, each sold as exactly one product, all 46 also in
 * the Tankopedia's `in_premium_shop` list of 50.
 */
export class PortalCnShopResource {
  constructor(private readonly t: Transport) {}

  /** Every vehicle the shop sells on its own today (bundles left out). */
  async vehicles(): Promise<CnShopVehicle[]> {
    const url = new URL(`https://${CN_SHOP_HOST}/api/product/list`);
    url.searchParams.set("game_id", "1");
    url.searchParams.set("pn", "1");
    url.searchParams.set("ps", String(PAGE_SIZE));
    url.searchParams.set("type", "vehicles");
    const body = await this.t.getJson<ProductListResponse>(url, {
      region: Region.CN,
      limit: RateLimit.Portal,
      headers: { Referer: `https://${CN_SHOP_HOST}/` },
    });
    const list = body.data?.list;
    if (body.errno !== 0 || !list) {
      throw new Error(`The Chinese shop answered its product list with ${body.errmsg ?? "no data"}`);
    }
    return list.flatMap((product) => {
      if (product.type !== "vehicle" || !product.product_code) return [];
      const inside = (product.package_content ?? []).filter((c) => c.showType === "vehicle");
      const vehicleCd = Number(inside[0]?.vehicle_id);
      const price = Number(product.price);
      if (inside.length !== 1 || !Number.isInteger(vehicleCd) || !(price > 0)) return [];
      const page = new URL(`https://${CN_SHOP_HOST}/detail.html`);
      page.searchParams.set("goods_id", product.product_code);
      page.searchParams.set("type", "main");
      return [{ vehicleCd, productCode: product.product_code, url: page.toString(), price }];
    });
  }
}
