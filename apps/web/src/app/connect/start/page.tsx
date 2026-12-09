import { buttonVariants } from "fumadocs-ui/components/ui/button";
import type { Metadata } from "next";
import { ConnectFrame } from "@/app/connect/frame";
import { GAME_TOKEN_HASH } from "@unicum.gg/core/game-link";
import { isRegion, REGION_PORTAL_HOST, Region } from "@unicum.gg/wargaming";
import APP from "@/constants/app";

export const metadata: Metadata = { title: "unicum.gg", robots: { index: false } };

// Addressed only by Wargaming redirecting here with an answer in the query.
export const dynamic = "force-dynamic";

// The exact file, not the repository: the difference between "we are open
// source" and something a suspicious player can go and read. Same link the
// site's own login modal offers.
const SOURCE = `${APP.EXTERNAL.GITHUB}/blob/main/packages/core/src/auth/wargaming.ts`;

// The door, as on the page this one leads to. A plain `<a>` on purpose, so
// the game's browser really navigates and the mod sees it; through a constant
// because the lint rule that wants `<Link />` for an internal route only
// reads literals, and `<Link />` would never leave the page.
const CLOSE = "/connect/out?to=close";

/**
 * The last thing a player reads before their client is linked.
 *
 * It sits where it does because of a measurement, not a preference. The game
 * client's browser refuses our domain, and on 2026-12-09 that was measured
 * again on a window already open: navigating it to unicum.gg came back
 * `Http code: 418`, so the whitelist filters every navigation rather than
 * only the first. Our pages can therefore only be reached as the destination
 * of a redirect from a Wargaming address, and the only redirector Wargaming
 * offers is `wot/auth/login`, which signs the player in on the way.
 *
 * So this is read after their confirmation screen rather than before it, and
 * it is written for that position: not "here is what will happen" but "here
 * is what you are about to agree to, and nothing has happened yet".
 *
 * It is short for that reason too. The screen a player reads FIRST is the
 * mod's own window, drawn in the garage before any of this (see
 * `src/unicum/core/game_link/entry_window.py` in the mod), and it carries
 * the long answer about what the token reads and what can be turned off. A
 * page that repeated it word for word thirty seconds later would read as a
 * second asking rather than a confirmation, so what is left here is the two
 * lines that are only true once Wargaming has answered, and the one that is
 * worth reading twice.
 */
export default async function ConnectStartPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const one = (key: string): string =>
    typeof query[key] === "string" ? (query[key] as string) : "";

  const hash = one("hash");
  const asked = one("region");
  const region: Region = isRegion(asked) ? asked : Region.EU;
  const account = one("account");
  const token = one("access_token");
  // Wargaming's own, and shown for what it is worth: the site says the
  // nickname it prints comes from a verified token, so this one is only ever
  // a greeting and never an identity.
  const nickname = /^[\w\-. ]{1,32}$/.test(one("nickname"))
    ? one("nickname")
    : null;

  const ready =
    GAME_TOKEN_HASH.test(hash) && one("status") === "ok" && token.length > 0;

  const link = new URLSearchParams({ region, status: "ok", access_token: token });
  if (account) link.set("account", account);

  return (
    <ConnectFrame>
      <h1 className="font-heading text-3xl font-bold tracking-tight">
        {ready ? (
          <>
            Link{" "}
            <span className="text-brand">{nickname ?? "this account"}</span> to
            unicum.gg
          </>
        ) : (
          "That did not go through"
        )}
      </h1>
      <p className="mt-3 max-w-[54ch] text-fd-muted-foreground">
        {ready
          ? "Wargaming has confirmed this account is yours. Nothing is linked yet: that happens when you press the button below."
          : "Wargaming did not finish the sign-in, so there is nothing to link yet. Nothing was sent and nothing was changed."}
      </p>

      <hr className="my-6 border-fd-border" />

      {/* Every line of this is written in the past tense about a sign-in
          that happened. With no token there was none, so it would be
          describing something that did not take place. */}
      <div
        hidden={!ready}
        className="space-y-2.5 rounded-[10px] border border-fd-border bg-fd-card p-4 text-[0.8125rem] leading-relaxed text-fd-muted-foreground"
      >
        <p>
          You signed in on{" "}
          <span className="font-medium text-fd-foreground">
            {REGION_PORTAL_HOST[region]}
          </span>
          , not here. Your password is never typed on {APP.NAME} and never
          reaches us.
        </p>
        <p>
          Their confirmation screen listed a phone number. All it tells us is
          whether one is linked to your account, never the number itself,
          whatever their wording suggests.
        </p>
        <p>
          {APP.NAME} is open source.{" "}
          <a
            href={SOURCE}
            className="text-fd-foreground underline underline-offset-2 hover:text-brand"
          >
            Read the login code
          </a>{" "}
          before you trust it.
        </p>
      </div>

      <div className="mt-6">
        {ready ? (
          <a
            href={`/api/auth/callback/wargaming-game/${hash}?${link.toString()}`}
            className={buttonVariants({ variant: "primary" })}
          >
            Link my account
          </a>
        ) : (
          <a href={CLOSE} className={buttonVariants({ variant: "primary" })}>
            Close and try again
          </a>
        )}
        {ready ? (
          <p className="mt-3 text-[0.8125rem] text-fd-muted-foreground/70">
            Ratings and flags already work without this.
          </p>
        ) : null}
      </div>
    </ConnectFrame>
  );
}
