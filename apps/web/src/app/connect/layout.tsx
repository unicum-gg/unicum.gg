import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Document } from "@/components/document";
import { DEFAULT_LOCALE } from "@/lib/translations";

export const metadata: Metadata = {
  title: "unicum.gg",
  // Nothing here is for a search engine: this page exists to be the last
  // screen of a sign-in, and it is addressed only by a redirect.
  robots: { index: false, follow: false },
};

/**
 * The last screen of the account link, and its own root layout.
 *
 * It sits outside `app/[locale]` for a reason that is not editorial. The game
 * client's built-in browser opens the domains Wargaming lists and refuses
 * every other, ours included, and unicum.gg answers a challenge on the pages
 * a browser normally reaches. Both are worked around by one Cloudflare rule
 * that matches `/connect/` by prefix, exactly. A localised address
 * (`/fr/connect/done`) does not start with `/connect/`, so it would be
 * challenged again and the player would end their sign-in on a
 * "Just a moment..." screen inside their garage.
 *
 * So one address, no language prefix, in English like the mod it belongs to.
 * `/docs` sits here for its own reasons and set the shape.
 */
export default function ConnectLayout({ children }: { children: ReactNode }) {
  return (
    <Document
      locale={DEFAULT_LOCALE}
      askCookieConsent={false}
      seasonal={false}
    >
      {children}
    </Document>
  );
}
