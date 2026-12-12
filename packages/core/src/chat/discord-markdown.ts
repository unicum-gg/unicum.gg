/**
 * An answer's markdown as Discord can show it.
 *
 * Discord renders no tables: a markdown table arrives as rows of pipes. So each
 * one is redrawn as an aligned monospace block, the way the bot's `/player`
 * and `/clan` cards draw theirs (first column left, the figures right), with
 * the inline markdown a code block would show literally (bold, links) taken out
 * of the cells. Runs of blank lines, which an answer written over several tool
 * steps collects between its pieces, are folded to one.
 */

const ROW = /^\s*\|.*\|\s*$/;
const SEPARATOR = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/** A cell's text without the markdown a code block would print as is. */
function plain(cell: string): string {
  return cell
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|`)/g, "")
    .trim();
}

function cells(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(plain);
}

function drawTable(lines: string[]): string {
  const rows = lines.filter((l) => !SEPARATOR.test(l)).map(cells);
  const columns = Math.max(...rows.map((r) => r.length));
  const widths = Array.from({ length: columns }, (_, c) =>
    Math.max(...rows.map((r) => (r[c] ?? "").length)),
  );
  const draw = (row: string[]) =>
    widths
      .map((w, c) => (c === 0 ? (row[c] ?? "").padEnd(w) : (row[c] ?? "").padStart(w)))
      .join("  ")
      .trimEnd();
  const [head, ...body] = rows;
  const rule = widths.map((w) => "-".repeat(w)).join("  ");
  return ["```", draw(head ?? []), rule, ...body.map(draw), "```"].join("\n");
}

export function toDiscordMarkdown(text: string): string {
  const lines = text.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; ) {
    // A table is a header row followed by its separator row.
    if (ROW.test(lines[i]) && i + 1 < lines.length && SEPARATOR.test(lines[i + 1])) {
      const start = i;
      while (i < lines.length && ROW.test(lines[i])) i += 1;
      out.push(drawTable(lines.slice(start, i)));
      continue;
    }
    out.push(lines[i]);
    i += 1;
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
