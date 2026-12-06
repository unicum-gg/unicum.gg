import { HTMLElement as ParsedNode, TextNode } from "node-html-parser";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

/**
 * Text collapsed onto one line. Turndown pads every block element with blank
 * lines, which is right between paragraphs and wrong anywhere Markdown needs
 * the whole thing on one line.
 */
function oneLine(content: string): string {
  return content.replace(/\s*\n+\s*/g, " ").trim();
}

const turndown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
});

// The site is table-heavy (leaderboards, per-tank stats). The GFM plugin
// teaches Turndown to emit Markdown tables, strikethrough and task lists
// instead of dropping the `<table>` markup.
turndown.use(gfm);

// Pages embed JSON-LD and inline styles inside the content container; drop
// them so their raw payloads don't leak into the Markdown.
turndown.remove(["script", "style", "noscript"]);

// Rules added later win (Turndown unshifts them), so these replace the
// plugin's and the defaults.

/**
 * One cell, as `| content |`. A Markdown table row is one line, and the plugin
 * wrote a cell's content as it came: a cell holding a `<div>` (the streamer
 * table's avatar beside the name) came out with blank lines inside it, which
 * ends the row mid-cell.
 *
 * A cell spanning several columns is followed by empty ones, since Markdown has
 * no `colspan`: the profile's stats table heads each period over a count and a
 * share, and without the padding its rows had more columns than its header.
 */
function tableCell(content: string, node: Node, filler = ""): string {
  const parent = node.parentNode;
  const first = parent ? Array.from(parent.childNodes).indexOf(node as ChildNode) === 0 : true;
  const span = Math.max(1, Number((node as HTMLElement).getAttribute?.("colspan")) || 1);
  return `${first ? "| " : " "}${oneLine(content).replace(/\|/g, "\\|")} |${` ${filler} |`.repeat(span - 1)}`;
}

function isHeadingRow(row: Node): boolean {
  const parent = row.parentNode;
  if (parent?.nodeName === "THEAD") return true;
  return (
    parent?.firstChild === row &&
    (parent.nodeName === "TABLE" || parent.nodeName === "TBODY") &&
    Array.from(row.childNodes).every((cell) => cell.nodeName === "TH")
  );
}

turndown.addRule("tableCellOneLine", {
  filter: ["th", "td"],
  replacement: (content, node) => tableCell(content, node),
});

// The plugin's row rule draws the `| --- |` line with its own cell function, so
// it is replaced too, or that line would ignore the spans above it.
turndown.addRule("tableRowSpans", {
  filter: "tr",
  replacement(content, node) {
    if (!isHeadingRow(node)) return `\n${content}`;
    const border = Array.from(node.childNodes)
      .map((cell) => tableCell("---", cell, "---"))
      .join("");
    return `\n${content}\n${border}`;
  },
});

// A card is a link wrapping blocks (a picture, a kind, a title, a date), and
// the default rule put the opening bracket ten lines above the closing one.
// The label is folded onto one line instead. A link with no text at all (an
// icon alone) borrows the name the page gives it, and one with no name either
// (a row whose whole surface is the link) is written as the bare address:
// `[](url)` reads as nothing, and dropping it would lose where the row leads.
turndown.addRule("inlineLinkOneLine", {
  filter: (node) => node.nodeName === "A" && !!node.getAttribute("href"),
  replacement(content, node) {
    const element = node as HTMLElement;
    const label =
      oneLine(content) ||
      oneLine(element.getAttribute("aria-label") ?? "") ||
      oneLine(element.getAttribute("title") ?? "");
    const raw = element.getAttribute("href") ?? "";
    if (!label) return `<${raw}>`;
    const href = raw.replace(/([<>()])/g, "\\$1");
    const destination = href.includes(" ") ? `<${href}>` : href;
    const title = oneLine(element.getAttribute("title") ?? "").replace(/"/g, '\\"');
    return `[${label}](${destination}${title ? ` "${title}"` : ""})`;
  },
});

export default turndown;

// Containers whose children are structure rather than content: a text node
// between two rows or two items would be noise at best.
const STRUCTURAL = new Set([
  "TABLE",
  "THEAD",
  "TBODY",
  "TFOOT",
  "TR",
  "UL",
  "OL",
  "PRE",
  "CODE",
  "SELECT",
]);

/** Whether an element leaves anything in the Markdown: text, or a picture. */
function hasContent(node: ParsedNode): boolean {
  return !!node.text.trim() || node.tagName === "IMG" || !!node.querySelector("img");
}

/**
 * Make the page's markup say in text what it says with layout, before Turndown
 * reads it.
 *
 * A link holding an icon alone gets its accessible name as text. Turndown reads
 * it as holding nothing, so the space before it was the last text of its line
 * and was trimmed with it, gluing the crest to the name beside it.
 *
 * Then two sibling elements that nothing separates get a space: the page lays
 * its pieces out with CSS (a card's kind, title and date are three spans in a
 * `flex-col`), so the text came out glued, "ÉvénementCalendrier de l'Avent
 * 2026Jusqu'au lun.". Between two blocks the space is harmless, Turndown trims
 * it. Only between two elements that both leave something in the Markdown (a
 * label beside its chevron would keep a space the dropped icon no longer
 * explains, "WNX ."), never before punctuation, and never where a side
 * already carries the space.
 */
export function prepareForMarkdown(root: ParsedNode): void {
  for (const link of root.querySelectorAll("a")) {
    if (hasContent(link)) continue;
    const label = link.getAttribute("aria-label") || link.getAttribute("title");
    if (label) link.appendChild(new TextNode(label, link));
  }

  const walk = (node: ParsedNode) => {
    const children = node.childNodes;
    if (!STRUCTURAL.has(node.tagName)) {
      for (let i = children.length - 1; i > 0; i--) {
        const next = children[i];
        const prev = children[i - 1];
        if (
          next instanceof ParsedNode &&
          prev instanceof ParsedNode &&
          hasContent(next) &&
          hasContent(prev) &&
          !/^[\s.,;:!?)\]…%]/.test(next.text) &&
          !/[\s([]$/.test(prev.text)
        ) {
          children.splice(i, 0, new TextNode(" ", node));
        }
      }
    }
    for (const child of children) {
      if (child instanceof ParsedNode) walk(child);
    }
  };
  walk(root);
}
