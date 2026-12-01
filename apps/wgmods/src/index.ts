// Publishes unicum.gg-mod's releases to wgmods.net with nobody at a keyboard.
//
// release.yml calls POST /publish once a GitHub release exists; this reads the
// release back from GitHub and adds it to the hub as the mod's owner, from a
// browser profile that stays logged in (browser.ts says how long that holds and
// why). When the session is gone the release is kept, a link to the remote
// browser is sent, and the release goes out as soon as somebody has logged in.
import http from "node:http";
import fs from "node:fs";
import { config } from "./config.js";
import { ensureLoggedIn, loggedIn, securityTokenExpiry, showLogin, withBrowser } from "./browser.js";
import { readAllNotes, readRelease, verifySignature } from "./github.js";
import { addVersion, cancelReview, hasVersion, hideVersion, mayReplace, missingNotes, reviewLines, reviewState, syncChangeLog } from "./hub.js";
import { loginLink, notify } from "./notify.js";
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
// How old a save must be before its loss is judged. A check five minutes
// after saving reported 0.10.1 and 0.11.0 kept (2026-12-01) while every pass
// found them gone again, so the hub is asked on the next pass instead. The
// floor keeps the publish that follows a pass from judging a seconds-old save.
const JUDGED_AFTER_MS = 60 * 60 * 1000;

const log = (message: string) => console.log(`[wgmods] ${message}`);

async function publish(tag: string): Promise<void> {
  const outcome = await withBrowser(async (context) => {
    if (!(await ensureLoggedIn(context))) return "logged-out" as const;
    const release = await readRelease(tag);
    if (await hasVersion(context, release.version)) return "already" as const;
    // A newer release replaces the one in review rather than waiting behind
    // it, but only while the mod has no approved version left to show: once it
    // has one, replacing spends a slot that the page itself lives on. The
    // whole measurement is on `mayReplace`.
    const review = await reviewState(context);
    const inReview = review.waiting[0];
    if (inReview && !mayReplace(review)) {
      return { held: review.waiting.map((slot) => slot.version).join(", ") };
    }
    if (inReview) {
      if (await cancelReview(context, inReview.id)) {
        log(`${tag}: review of ${inReview.version} cancelled to send ${release.version} in its place`);
      } else {
        await hideVersion(context, inReview.id);
        log(`${tag}: ${inReview.version} hidden, the hub refuses to cancel its review`);
      }
    }
    const id = await addVersion(context, release);
    log(`${tag}: version ${id} created for client ${release.client}`);
    return "sent" as const;
  });
  if (outcome === "logged-out") {
    updateState((state) => {
      state.pending = tag;
    });
    await alertLoggedOut(`${tag} is waiting for it.`);
    return;
  }
  if (typeof outcome === "object") {
    // Kept as pending, so every keep-alive pass tries again once the review is
    // settled; a newer release replaces it and only the newest is sent.
    const announced = readState().held === tag;
    updateState((state) => {
      state.pending = tag;
      state.held = tag;
    });
    log(`${tag}: held, ${outcome.held} still waiting for a reviewer`);
    if (!announced) {
      await notify(
        `${tag} is held: ${outcome.held} is still waiting for a reviewer on wgmods, and the mod ` +
          `has an approved version the page is serving. Sending this one anyway would strand that ` +
          `version for good and spend one of the mod's six slots, so it goes out on the first ` +
          `pass after the review is settled.`,
      );
    }
    return;
  }
  updateState((state) => {
    state.published = tag;
    if (state.pending === tag) delete state.pending;
    if (state.held === tag) delete state.held;
  });
  await updateChangeLog();
  if (outcome === "sent") {
    await notify(`${tag} sent to wgmods; Wargaming reviews it before it shows on the hub.`);
  } else {
    log(`${tag} is already on the hub`);
  }
}

/** The mod's change log, brought up to the releases, and said out loud.
 *
 * It used to swallow everything: it logged only when it added something and
 * wrote its failures to the console alone. So a release whose notes never
 * reached the hub said nothing anywhere, and the only way to find out was to
 * look at the page. That is what this is for; the publishing itself was never
 * the part that failed quietly.
 */
async function updateChangeLog(): Promise<void> {
  try {
    const last = readState().notesAdded;
    if (last && Date.now() - last.at >= JUDGED_AFTER_MS) await keptChangeLog(last.versions);
    const notes = await readAllNotes();
    const { added, moved } = await withBrowser((context) => syncChangeLog(context, notes));
    if (moved) await notify(`Saving the wgmods change log (${added.join(", ")}) also changed something else on the mod. The previous state is kept in the data volume.`);
    if (!added.length) {
      log(`change log: nothing to add, ${notes.length} release(s) read`);
      return;
    }
    log(`change log: added ${added.join(", ")}`);
    // Asked again on a later pass rather than trusted: see `JUDGED_AFTER_MS`.
    updateState((state) => {
      state.notesAdded = { versions: added, at: Date.now() };
    });
  } catch (error) {
    console.error("[wgmods] updating the change log failed", error);
    await notify(`The wgmods change log could not be updated: ${reason(error)}`);
  }
}

/** Whether the hub kept what the previous save added, asked on a later pass. */
async function keptChangeLog(versions: string[]): Promise<void> {
  try {
    const lost = await withBrowser((context) =>
      missingNotes(context, versions.map((version) => ({ version, body: "" }))),
    );
    const said = lost.join(", ");
    const before = readState().notesLost ?? "";
    if (said === before) return;
    updateState((state) => {
      if (said) state.notesLost = said;
      else delete state.notesLost;
    });
    if (lost.length) {
      await notify(
        `wgmods accepted the change log for ${said} and dropped it again before the next pass. ` +
          `The hub does that while a version is in review; every pass puts it back, and this says so once rather than every six hours.`,
      );
    } else if (before) {
      await notify(`The wgmods change log kept ${versions.join(", ")} until the next pass this time.`);
    }
  } catch (error) {
    console.error("[wgmods] checking the change log failed", error);
  }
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
  // a version is refused. A failed read must not cost the pass its publish.
  await withBrowser(reviewState)
    .then((review) => reviewLines(review).forEach((line) => log(`hub: ${line}`)))
    .catch((error) => console.error("[wgmods] reading the review state failed", error));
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

    // Where the mod's page actually stands, which used to live in a container
    // log for six hours and nowhere else. Read with the login token: the mod's
    // review state is what the remote browser shows the same holder anyway.
    if (request.method === "GET" && url.pathname === "/review") {
      if (!tokenMatches(url.searchParams.get("token"))) {
        response.writeHead(403).end("forbidden");
        return;
      }
      const hub = await withBrowser(reviewState);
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
