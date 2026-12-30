/**
 * Reading the comma-separated array parameters this API documents.
 *
 * Every array query param on the public API is an honest array in the spec and
 * CSV on the wire (`?modes=ctf,comp7`), which is what the SDK's serializer
 * produces. Three routes had written the split out inline before this module
 * existed, each with its own idea of what an empty value means, and that is the
 * one thing here worth getting right in one place.
 */

/**
 * The values of a CSV query parameter, or undefined when the parameter asks for
 * no filtering at all.
 *
 * Absent and EMPTY both read as "no filter", which is the distinction that
 * matters: `?modes=` is what a filter row writes the moment a reader clears it,
 * and read as an empty selection it would become an `IN ()` matching nothing,
 * so clearing a filter would empty the page instead of restoring it. Blank
 * entries are dropped for the same reason, since `a,,b` is a trailing comma
 * rather than a request for the empty string.
 */
export function csvParam(
  params: URLSearchParams,
  name: string,
): string[] | undefined {
  const raw = params.get(name);
  if (raw === null) return undefined;
  const values = raw
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  return values.length > 0 ? values : undefined;
}

/**
 * The same, read as numbers.
 *
 * A value that is not a number is dropped rather than failing the request: this
 * reads a filter row's own output, and one unparseable chip must narrow the
 * list by the others rather than answer 400 at a reader who cannot see the URL.
 * A list of nothing but rubbish ends up undefined, which is "no filter" again.
 */
export function csvNumbers(
  params: URLSearchParams,
  name: string,
): number[] | undefined {
  const values = csvParam(params, name);
  if (!values) return undefined;
  const out = values.map(Number).filter(Number.isFinite);
  return out.length > 0 ? out : undefined;
}
