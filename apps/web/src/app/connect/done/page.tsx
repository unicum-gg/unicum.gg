import type { Metadata } from "next";
import { ConnectFrame } from "@/app/connect/frame";
import { VerifiedCrest } from "@/app/connect/done/verified";

export const metadata: Metadata = { title: "unicum.gg" };

// Addressed only by a redirect carrying a state, so there is nothing to
// prerender and no reason to cache what the last player saw.
export const dynamic = "force-dynamic";

// Every link on this page goes through `/connect/out`, which is the one
// prefix the mod watches for: it opens the player's own browser there and
// stops the navigation inside the game, where none of these would load.
// `close` is the exception that never leaves: the mod takes the window away.
const DISCORD = "/connect/out?to=discord";
const SUPPORT = "/connect/out?to=support";
const CLOSE = "/connect/out?to=close";

/**
 * What the account link ended as.
 *
 * Until this page existed every ending redirected to the home page, so a
 * player could not tell a link that worked from one that was refused, and the
 * home page is behind the challenge the game's browser cannot pass: the
 * sign-in finished on "Just a moment..." inside their garage, whatever had
 * happened.
 */
enum State {
  Linked = "linked",
  WrongAccount = "wrong-account",
  Taken = "taken",
  Twitch = "twitch",
  Error = "error",
}

const STATES: string[] = Object.values(State);

function isState(value: string | undefined): value is State {
  return typeof value === "string" && STATES.includes(value);
}

/** The Wargaming nickname, bounded because it arrives in a URL. */
function nicknameOf(value: string | undefined): string | null {
  return typeof value === "string" && /^[\w\-. ]{1,32}$/.test(value)
    ? value
    : null;
}

const HEADLINE: Record<State, string> = {
  [State.Linked]: "This client is",
  [State.Twitch]: "This client is",
  [State.WrongAccount]: "That is not the account you are playing",
  [State.Taken]: "This client is already linked",
  [State.Error]: "That did not go through",
};

export default async function ConnectDonePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; name?: string }>;
}) {
  const query = await searchParams;
  const state: State = isState(query.state) ? query.state : State.Error;
  const name = nicknameOf(query.name);
  const ok = state === State.Linked || state === State.Twitch;

  return (
    <ConnectFrame>
      {ok ? (
        <p className="mb-3.5 flex items-center gap-2 text-[0.8125rem] font-medium text-[#3b9eff]">
          <VerifiedCrest />
          Verified account
        </p>
      ) : null}

      <h1 className="text-3xl/9 font-bold tracking-[-0.75px] text-fd-foreground">
        {HEADLINE[state]}
        {ok ? <span className="text-brand"> {name ?? "yours"}</span> : null}
      </h1>

      <div className="mt-3 max-w-[54ch] space-y-3 text-fd-muted-foreground">
        {state === State.Linked ? (
          <p>
            Your next battle is the first one that counts towards your page.
            What the mod reads can be turned off in its settings.
          </p>
        ) : null}

        {state === State.Twitch ? (
          <p>
            Your account is linked and your battles start counting from the
            next one. Twitch is not: try that again from the unicum.gg
            settings, in your own browser.
          </p>
        ) : null}

        {state === State.WrongAccount ? (
          <p>
            Wargaming answered for{" "}
            <span className="text-fd-foreground">
              {name ?? "another player"}
            </span>
            , and this game is signed in as someone else. Sign out on
            wargaming.net, or link from the account the game is on.
          </p>
        ) : null}

        {state === State.Taken ? (
          <p>
            Another unicum.gg account already holds this client. Unlink it
            there first, then link this one.
          </p>
        ) : null}

        {state === State.Error ? (
          <p>Nothing was linked. Close this and press Connect again.</p>
        ) : null}
      </div>

      {ok ? (
        // Plain links on purpose, so the game's browser really tries to
        // navigate: that attempt is what the mod watches for. In any other
        // browser they are ordinary links that redirect.
        <div className="mt-7 overflow-hidden rounded-[10px] border border-fd-border bg-fd-card">
          <OutLink
            href={DISCORD}
            label="Join the Discord"
            note="where this gets built, and where to ask"
          />
          <OutLink
            href={SUPPORT}
            label="Support the project"
            note="the mod is free, this is what keeps it that way"
            divided
          />
        </div>
      ) : null}

      <div className="mt-7">
        <a
          href={CLOSE}
          className="inline-flex items-center justify-center rounded-lg bg-brand px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-brand/90"
        >
          {ok ? "Back to the garage" : "Close and try again"}
        </a>
        {ok ? (
          <p className="mt-3 text-[0.8125rem] text-fd-muted-foreground/70">
            The two links above open in your own browser.
          </p>
        ) : null}
      </div>
    </ConnectFrame>
  );
}

function OutLink({
  href,
  label,
  note,
  divided = false,
}: {
  href: string;
  label: string;
  note: string;
  divided?: boolean;
}) {
  return (
    <a
      href={href}
      className={`group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-fd-accent ${
        divided ? "border-t border-fd-border" : ""
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-semibold text-fd-foreground">
          {label}
        </span>
        <span className="block text-[0.8125rem] text-fd-muted-foreground">
          {note}
        </span>
      </span>
      <span
        aria-hidden
        className="flex-none text-fd-muted-foreground transition-colors group-hover:text-brand"
      >
        &rarr;
      </span>
    </a>
  );
}
