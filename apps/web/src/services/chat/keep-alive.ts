/** The longest the answer's stream stays silent: a keep-alive goes out first. */
const KEEP_ALIVE_MS = 15_000;

/** How often the silence is checked, so it never runs past `KEEP_ALIVE_MS`. */
const TICK_MS = 5_000;

/** An SSE comment: the client's event parser drops it, so the page never sees it. */
const KEEP_ALIVE = new TextEncoder().encode(": keep-alive\n\n");

/**
 * The same response, with a comment line written whenever it has been silent
 * for `KEEP_ALIVE_MS`.
 *
 * A model thinking sends nothing the page is given: the provider streams its
 * reasoning, and the SDK's chat-completions parser reads only the answer's
 * text and its tool calls. The connection then sits idle, and an idle
 * connection is closed by the proxy in front of us after about a hundred
 * seconds. Measured on glyph-cluster: 29 s before the first word of a normal
 * answer, past a minute on a long one, and four answers saved empty in two
 * days, each 27 to 37 s before the model had finished.
 *
 * Only ever written between two of the stream's own chunks, each of which is
 * whole SSE events, so a comment can never land inside one.
 */
export function withKeepAlive(response: Response): Response {
  const body = response.body;
  if (!body) return response;
  const reader = body.getReader();
  let lastWrite = Date.now();
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      timer = setInterval(() => {
        if (Date.now() - lastWrite < KEEP_ALIVE_MS - TICK_MS) return;
        try {
          controller.enqueue(KEEP_ALIVE);
          lastWrite = Date.now();
        } catch {
          stop();
        }
      }, TICK_MS);
    },
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          stop();
          controller.close();
          return;
        }
        controller.enqueue(value);
        lastWrite = Date.now();
      } catch (err) {
        stop();
        controller.error(err);
      }
    },
    cancel(reason) {
      stop();
      return reader.cancel(reason);
    },
  });
  return new Response(stream, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}
