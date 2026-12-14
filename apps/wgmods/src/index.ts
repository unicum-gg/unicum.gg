// Publishes unicum.gg-mod's releases to wgmods.net with nobody at a keyboard.
//
// release.yml calls POST /publish once a GitHub release exists; this reads the
// release back from GitHub and adds it to EVERY hub page it belongs on, as
// their owner, from a browser profile that stays logged in (browser.ts says how
// long that holds and why). When the session is gone the release is kept, a
// link to the remote browser is sent, and it goes out once somebody has logged
// in. `pages.ts` holds the per-page rules, `changelog.ts` the list each page
// shows its readers.
import http from "node:http";
import fs from "node:fs";
import { config } from "./config.js";
import { ensureLoggedIn, loggedIn, securityTokenExpiry, showLogin, withBrowser } from "./browser.js";
import { updateChangeLog } from "./changelog.js";
import { readReleases, verifySignature } from "./github.js";
import { reviewLines, reviewState } from "./hub.js";
import { log } from "./log.js";
import { loginLink, notify, said } from "./notify.js";
import { outcomeLine, publishPages } from "./pages.js";
import { serveRemote, tokenMatches, upgradeRemote } from "./remote.js";
import { readState, updateState } from "./state.js";

// The wgmods session is a fixed 24h, so a pass every six hours re-mints it
// with three to spare.
const KEEPALIVE_MS = 6 * 60 * 60 * 1000;
// Warned this long before the WG ID security token runs out, which is the one
// thing only a person can renew.
const EXPIRY_WARNING_S = 48 * 60 * 60;
// How long a just-opened remote browser is watched for the login to land.
const LOGIN_WATCH_MS = 20 * 60 * 1000;

async function publish(tag: string): Promise<void> {
  const outcomes = await withBrowser(async (context) => {
    if (!(await ensureLoggedIn(context))) return "logged-out" as const;
    const { releases, failed } = await readReleases(tag);
    return await publishPages(context, releases, failed);
  });
  if (outcomes === "logged-out") {
    updateState((state) => {
      state.pending = tag;
    });
    await alertLoggedOut(`${tag} is waiting for it.`);
    return;
  }
  for (const outcome of outcomes) log(`${tag}: ${outcomeLine(outcome)}`);

  // Kept as pending while any page is held or failed, so every keep-alive pass
  // tries that page again once its review is settled. A newer release replaces
  // the pending tag and only the newest is ever sent.
  const unfinished = outcomes.filter((entry) => entry.state === "held" || entry.state === "failed");
  updateState((state) => {
    if (unfinished.length) state.pending = tag;
    else if (state.pending === tag) delete state.pending;
    if (!unfinished.length) state.published = tag;
    if (state.held === tag) delete state.held;
  });

  await updateChangeLog();

  const sent = outcomes.filter((entry) => entry.state === "sent").map((entry) => entry.key);
  if (sent.length) {
    await notify(
      `${tag} sent to wgmods for ${sent.join(", ")}; Wargaming reviews each before it shows on the hub.`,
    );
  }
  // Said under the tag, so a condition that holds across six-hour passes is
  // announced once and a different one is still announced.
  await said(
    `publish:${tag}`,
    unfinished.length
      ? `${tag} is not fully out on wgmods yet:\n` +
        unfinished.map((entry) => `- ${outcomeLine(entry)}`).join("\n") +
        `\nA page is held while one of its versions waits for a reviewer AND it still serves an approved one: ` +
        `sending anyway would strand that version for good and spend one of the page's six slots. Every pass ` +
        `tries again.`
      : undefined,
  );
}

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function alertLoggedOut(detail = ""): Promise<void> {
  if (readState().alerted.loggedOut) return;
  updateState((state) => {
    state.alerted.loggedOut = true;
  });
  await notify(`The wgmods session has ended and only a Wargaming login can renew it. ${detail}\n${loginLink()}`);
}

async function keepAlive(): Promise<void> {
  const { ok, expiry } = await withBrowser(async (context) => ({
    ok: await ensureLoggedIn(context),
    expiry: await securityTokenExpiry(context),
  }));
  const state = readState();
  if (expiry !== undefined && state.tokenExpiry !== undefined && expiry > state.tokenExpiry + 60) {
    // Measured as NOT happening on a silent re-login; worth seeing if it does.
    log(`the WG ID security token moved from ${new Date(state.tokenExpiry * 1000).toISOString()} to ${new Date(expiry * 1000).toISOString()}`);
  }
  updateState((next) => {
    if (expiry !== undefined) next.tokenExpiry = expiry;
  });
  log(`session ${ok ? "alive" : "gone"}, WG ID token until ${expiry ? new Date(expiry * 1000).toISOString() : "none"}`);

  if (!ok) {
    await alertLoggedOut(state.pending ? `${state.pending} is waiting for it.` : "");
    return;
  }
  const left = expiry === undefined ? Infinity : expiry - Date.now() / 1000;
  if (left < EXPIRY_WARNING_S && !state.alerted.expiring) {
    updateState((next) => {
      next.alerted.expiring = true;
    });
    await notify(`The Wargaming login behind wgmods runs out in ${Math.max(0, Math.round(left / 3600))}h. Logging in again takes a minute:\n${loginLink()}`);
  }
  if (state.alerted.loggedOut || (left >= EXPIRY_WARNING_S && state.alerted.expiring)) {
    updateState((next) => {
      next.alerted = {};
    });
    if (state.alerted.loggedOut) await notify("wgmods is logged in again.");
  }
  // Said on every pass because nothing else does: the hub sends no notice when
  // a version is refused. A failed read must not cost the pass its publish,
  // and one page refusing to be read must not cost the others their lines.
  for (const [key, page] of Object.entries(config.pages)) {
    await withBrowser((context) => reviewState(context, page))
      .then((review) => reviewLines(review).forEach((line) => log(`hub ${key}: ${line}`)))
      .catch((error) => console.error(`[wgmods] reading the review state of ${key} failed`, error));
  }
  await updateChangeLog();
  if (state.pending) await publish(state.pending);
}

let watching: NodeJS.Timeout | undefined;

/** After the remote browser is opened, check often until the login lands. */
function watchLogin(): void {
  void withBrowser(showLogin).catch((error) => console.error("[wgmods] showing the login failed", error));
  clearInterval(watching);
  const until = Date.now() + LOGIN_WATCH_MS;
  watching = setInterval(() => {
    if (Date.now() > until) return clearInterval(watching);
    // Only asks: ensureLoggedIn navigates, which would reload the login page
    // under whoever is typing in it.
    void withBrowser(loggedIn)
      .then(async (ok) => {
        if (!ok) return;
        clearInterval(watching);
        await keepAlive();
      })
      .catch((error) => console.error("[wgmods] login check failed", error));
  }, 20_000);
}

function readBody(request: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 64 * 1024) request.destroy(new Error("body too large"));
      else chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

const server = http.createServer(async (request, response) => {
  try {
    if (serveRemote(request, response, watchLogin)) return;
    const url = new URL(request.url ?? "/", "http://local");

    if (request.method === "POST" && url.pathname === "/publish") {
      const body = await readBody(request);
      if (!verifySignature(body, request.headers["x-signature-256"] as string | undefined)) {
        response.writeHead(401).end("bad signature");
        return;
      }
      const tag = String(JSON.parse(body.toString("utf8")).tag ?? "");
      if (!/^v\d+\.\d+\.\d+$/.test(tag)) {
        response.writeHead(400).end("tag must be vX.Y.Z");
        return;
      }
      // Answered before the upload: the hub can take minutes, and the release
      // job has nothing to wait for. The outcome reaches Discord.
      response.writeHead(202).end(`publishing ${tag}`);
      publish(tag).catch(async (error) => {
        console.error(`[wgmods] ${tag} failed`, error);
        await notify(`${tag} could not be sent to wgmods: ${error instanceof Error ? error.message : error}`);
      });
      return;
    }

    // Where every page actually stands, which used to live in a container log
    // for six hours and nowhere else. Read with the login token: a page's
    // review state is what the remote browser shows the same holder anyway.
    // `?page=<key>` reads one instead of all, since reading all is six round
    // trips to the hub.
    if (request.method === "GET" && url.pathname === "/review") {
      if (!tokenMatches(url.searchParams.get("token"))) {
        response.writeHead(403).end("forbidden");
        return;
      }
      const only = url.searchParams.get("page");
      const wanted = Object.entries(config.pages).filter(([key]) => !only || key === only);
      const hub: Record<string, unknown> = {};
      for (const [key, page] of wanted) {
        hub[key] = await withBrowser((context) => reviewState(context, page)).catch((error) => ({
          error: reason(error),
        }));
      }
      response
        .writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify({ hub, service: readState() }, null, 2));
      return;
    }

    if (request.method === "GET" && url.pathname === "/health") {
      const state = readState();
      response.writeHead(200, { "Content-Type": "application/json" }).end(
        JSON.stringify({
          // NOT a live check, and it used to be called `loggedIn`, which read
          // as one: a call to the hub here would queue behind a publish, so
          // this is only what the service last alerted about. `/review` asks
          // the hub. Reading the old name as "the session is alive" has
          // already cost one wrong answer.
          loggedOutAlert: Boolean(state.alerted.loggedOut),
          tokenExpiry: state.tokenExpiry ? new Date(state.tokenExpiry * 1000).toISOString() : null,
          pending: state.pending ?? null,
          published: state.published ?? null,
        }),
      );
      return;
    }
    response.writeHead(404).end("not found");
  } catch (error) {
    console.error("[wgmods] request failed", error);
    if (!response.headersSent) response.writeHead(500).end("error");
  }
});
server.on("upgrade", upgradeRemote);

fs.mkdirSync(config.dataDir, { recursive: true });
server.listen(config.port, () => log(`listening on ${config.port}`));

const pass = () => keepAlive().catch((error) => console.error("[wgmods] keep-alive failed", error));
void pass();
setInterval(pass, KEEPALIVE_MS);
