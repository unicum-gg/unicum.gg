/** How long a live stream is listened to before its snapshot is returned. */
const SSE_WINDOW_MS = 8_000;

/** Events that only say the stream opened, and carry no data. */
const OPENING_EVENTS = new Set(["connected"]);

/** One server-sent event: its name (`message` when none is given) and data. */
type SseEvent = { event: string; data: string };

function parseEvent(block: string): SseEvent | null {
  let event = "message";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
  }
  // A comment-only block (`: heartbeat`) is no event.
  return data.length > 0 ? { event, data: data.join("\n") } : null;
}

/**
 * A live stream, read as a tool answer: what it says in its first seconds.
 *
 * The SSE endpoints never end, so a tool cannot wait for them like any other
 * call. Two shapes exist: the boards (players online, live streamers) push
 * their current state at once, while a player's or a clan's stream opens with
 * `connected` and only speaks again when a fresh read of that account lands.
 * So it stops at the first event carrying data, or after `SSE_WINDOW_MS`, and
 * says which: an empty window is an answer too (nothing changed meanwhile).
 */
export async function readSseSnapshot(res: Response): Promise<string> {
  const body = res.body;
  if (!body) return "The stream sent nothing.";
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  const events: SseEvent[] = [];
  const deadline = Date.now() + SSE_WINDOW_MS;
  let buffer = "";
  try {
    while (Date.now() < deadline) {
      const left = deadline - Date.now();
      const chunk = await Promise.race([
        reader.read(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), left)),
      ]);
      if (!chunk || chunk.done) break;
      buffer += chunk.value.replace(/\r\n/g, "\n");
      let end = buffer.indexOf("\n\n");
      while (end !== -1) {
        const parsed = parseEvent(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
        if (parsed) events.push(parsed);
        end = buffer.indexOf("\n\n");
      }
      if (events.some((e) => !OPENING_EVENTS.has(e.event))) break;
    }
  } finally {
    void reader.cancel().catch(() => undefined);
  }
  const live = events.filter((e) => !OPENING_EVENTS.has(e.event));
  if (live.length === 0) {
    return events.length > 0
      ? `Connected, no update within ${SSE_WINDOW_MS / 1000} s: nothing changed on it meanwhile. This stream only speaks when fresh data lands, so read the matching profile endpoint for the current figures.`
      : `No event within ${SSE_WINDOW_MS / 1000} s.`;
  }
  // The data is JSON on every stream of the site, so a single event is handed
  // on as is, to be shaped like any other answer.
  return live.length === 1 ? live[0].data : `[${live.map((e) => e.data).join(",")}]`;
}

/** An NDJSON answer (the search streams) as one JSON array: each line is a
 * batch of results, and the stream ends once every source has answered. */
export function ndjsonAsArray(text: string): string {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  return `[${lines.join(",")}]`;
}
