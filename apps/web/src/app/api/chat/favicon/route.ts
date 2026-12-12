/**
 * A web source's icon, for the receipts under an answer that searched the web.
 *
 * Served from here rather than linked from the icon service directly, so a
 * reader's browser never tells a third party which sites their answers cited:
 * the service sees our server, once per domain, and the CDN holds the rest.
 * Only a bare domain is accepted, so this cannot be pointed at anything else.
 */
const DOMAIN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const MAX_BYTES = 64 * 1024;
const WEEK = 7 * 24 * 3600;

export async function GET(request: Request): Promise<Response> {
  const domain = new URL(request.url).searchParams.get("domain")?.toLowerCase() ?? "";
  if (!DOMAIN.test(domain)) return new Response(null, { status: 400 });
  try {
    const res = await fetch(`https://icons.duckduckgo.com/ip3/${domain}.ico`, {
      signal: AbortSignal.timeout(5_000),
    });
    // The service answers a placeholder with a 404 when it has no icon; the
    // page draws its own globe then.
    if (!res.ok) {
      return new Response(null, { status: 404, headers: { "cache-control": `public, max-age=${WEEK}` } });
    }
    const body = await res.arrayBuffer();
    if (body.byteLength > MAX_BYTES) return new Response(null, { status: 404 });
    return new Response(body, {
      headers: {
        "content-type": res.headers.get("content-type") ?? "image/x-icon",
        "cache-control": `public, max-age=${WEEK}, s-maxage=${WEEK}, immutable`,
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
