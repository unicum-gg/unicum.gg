import type { Metadata } from "next";

export const metadata: Metadata = { title: "unicum.gg" };

// Addressed only by a redirect carrying a state, so there is nothing to
// prerender and no reason to cache what the last player saw.
export const dynamic = "force-dynamic";

// Both go through `/connect/out`, which is the one prefix the mod watches
// for: it opens the player's own browser there and stops the navigation
// inside the game, where neither destination would load. See that route.
const DISCORD = "/connect/out?to=discord";
const SUPPORT = "/connect/out?to=support";

/**
 * What the account link ended as.
 *
 * Until now every ending redirected to the home page, so a player could not
 * tell a link that worked from one that was refused, and the home page is
 * behind the challenge the game's browser cannot pass: the sign-in finished
 * on "Just a moment..." inside their garage, whatever had happened.
 */
type State = "linked" | "wrong-account" | "taken" | "twitch" | "error";

function isState(value: string | undefined): value is State {
  return (
    value === "linked" ||
    value === "wrong-account" ||
    value === "taken" ||
    value === "twitch" ||
    value === "error"
  );
}

export default async function ConnectDonePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; name?: string }>;
}) {
  const query = await searchParams;
  const state: State = isState(query.state) ? query.state : "error";
  // The Wargaming nickname, which the player has just signed in under and
  // which is public on their own page. Bounded because it arrives in a URL.
  const name =
    typeof query.name === "string" && /^[\w\-. ]{1,32}$/.test(query.name)
      ? query.name
      : null;

  const ok = state === "linked" || state === "twitch";

  return (
    <main className="flex min-h-screen flex-col justify-center px-8 py-10">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">
          {state === "linked" ? "Linked." : null}
          {state === "twitch" ? "Linked." : null}
          {state === "wrong-account" ? "Wrong account." : null}
          {state === "taken" ? "Already linked." : null}
          {state === "error" ? "That did not go through." : null}
        </h1>

        <div className="mt-4 space-y-2 text-sm text-muted-foreground">
          {state === "linked" ? (
            <>
              <p>
                unicum.gg knows this client is{" "}
                <span className="text-foreground">{name ?? "yours"}</span>.
              </p>
              <p>Your battles count towards your page from the next one on.</p>
            </>
          ) : null}

          {state === "twitch" ? (
            <p>
              Your account is linked. Twitch is not: try it again from the
              unicum.gg settings, in your own browser.
            </p>
          ) : null}

          {state === "wrong-account" ? (
            <p>
              Your browser is signed in as{" "}
              <span className="text-foreground">{name ?? "another player"}</span>
              , and the game is playing someone else. Sign out on wargaming.net,
              or link from the account the game is on.
            </p>
          ) : null}

          {state === "taken" ? (
            <p>
              This client is already linked to another unicum.gg account. Unlink
              it there first.
            </p>
          ) : null}

          {state === "error" ? (
            <p>
              Nothing was linked. Close this window and press Connect again.
            </p>
          ) : null}
        </div>

        {ok ? (
          // Plain links on purpose, so the game's browser really tries to
          // navigate: that is what the mod watches for. In any other browser
          // they are ordinary links that redirect.
          <div className="mt-8 flex flex-col gap-3">
            <a
              href={DISCORD}
              className="flex items-baseline justify-between gap-4 rounded-md border px-4 py-3 text-sm hover:bg-card"
            >
              <span className="font-medium">Join the Discord</span>
              <span className="text-xs text-muted-foreground">
                where this gets built, and where to ask
              </span>
            </a>
            <a
              href={SUPPORT}
              className="flex items-baseline justify-between gap-4 rounded-md border px-4 py-3 text-sm hover:bg-card"
            >
              <span className="font-medium">Support the project</span>
              <span className="text-xs text-muted-foreground">
                the mod is free, this is what keeps it that way
              </span>
            </a>
          </div>
        ) : null}

        <p className="mt-8 text-xs text-muted-foreground">
          You can close this window.
        </p>
      </div>
    </main>
  );
}
