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

// A picture inside a table cell is written as what it says (its alt text, else
// its title), never as an image. A table row is one line read for its values,
// and the pictures in it are a flag, a vehicle thumbnail, a class glyph: each
// one an address of about two hundred characters wrapping the optimizer, three
// to a row, so the vehicle economics table spent 15,000 characters on a few
// dozen of its 1,313 rows and a reader of the twin paged through addresses to
// reach the prices. A picture with no text (a thumbnail beside the name it
// shows) leaves nothing, since the cell already says it.
//
// A nameless picture that is the whole cell borrows the cell's own title, for
// the reason `prepareForMarkdown` gives a pictured cell its title.
function tableCellOf(node: Node): HTMLElement | null {
  for (let parent = node.parentNode; parent; parent = parent.parentNode) {
    if (parent.nodeName === "TD" || parent.nodeName === "TH") return parent as HTMLElement;
    if (parent.nodeName === "TABLE") return null;
  }
  return null;
}

turndown.addRule("tableImageAsText", {
  filter: (node) => node.nodeName === "IMG" && tableCellOf(node) !== null,
  replacement(_content, node) {
    const element = node as HTMLElement;
    const own = element.getAttribute("alt") || element.getAttribute("title");
    if (own) return oneLine(own);
    const cell = tableCellOf(node);
    return cell && !cell.textContent?.trim() ? oneLine(cell.getAttribute("title") ?? "") : "";
  },
});

// A definition list (a vehicle's characteristics: a label, a dotted leader, a
// value) has no Markdown form and Turndown no rule for it, so every label and
// every value came out as a paragraph of its own, two hundred lines for one
// panel. Each pair becomes one list item, "label: value", whether the pair sits
// straight in the `<dl>` or in the `<div>` HTML allows around it. A `<div>` in
// the list holding no term is a heading over the rows below it.
function inDefinitionList(node: Node): boolean {
  return node.parentNode?.nodeName === "DL";
}

turndown.addRule("definitionList", {
  filter: "dl",
  replacement: (content) => `\n\n${content.trim()}\n\n`,
});

turndown.addRule("definitionGroup", {
  filter: (node) => node.nodeName === "DIV" && inDefinitionList(node),
  replacement(content, node) {
    const line = oneLine(content).replace(/\s+/g, " ");
    if (!line) return "";
    const pair = Boolean((node as HTMLElement).querySelector("dt"));
    return pair ? `\n- ${line}` : `\n- **${line}**`;
  },
});

turndown.addRule("definitionTerm", {
  filter: "dt",
  replacement: (content, node) =>
    `${inDefinitionList(node) ? "\n- " : ""}${oneLine(content)}: `,
});

turndown.addRule("definitionDescription", {
  filter: "dd",
  replacement: (content) => oneLine(content),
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

  // A table cell drawn as a picture alone says what it means in its `title`,
  // and the Markdown has no picture: the marks a holder has, drawn as one to
  // three bars, came out as an empty column, so a reader of the twin could not
  // tell a three-mark holder from a one-mark one. The title is written in its
  // place. Cells only: an icon beside a name (a crest, a vehicle class) is
  // already said by the name, and spelling it out would be noise on every row.
  for (const node of root.querySelectorAll("td[title], th[title]")) {
    if (hasContent(node)) continue;
    const label = oneLine(node.getAttribute("title") ?? "");
    if (label) node.appendChild(new TextNode(label, node));
  }

  const walk = (node: ParsedNode) => {
    if (!STRUCTURAL.has(node.tagName)) {
      const spaced: typeof node.childNodes = [];
      // The last element with content, as long as nothing but empty elements
      // (a dotted leader, an icon) stands between it and the next one.
      let prev: ParsedNode | null = null;
      for (const child of node.childNodes) {
        if (!(child instanceof ParsedNode)) {
          if (child.rawText) prev = null;
          spaced.push(child);
          continue;
        }
        // A control right after a label's text ("Free experience" then the
        // select reading "T1") is its own piece of the line, never a suffix.
        const before = spaced[spaced.length - 1];
        if (
          child.tagName === "BUTTON" &&
          hasContent(child) &&
          before instanceof TextNode &&
          /\S$/.test(before.rawText)
        ) {
          spaced.push(new TextNode(" ", node));
        }
        if (hasContent(child)) {
          if (
            prev &&
            !/^[\s.,;:!?)\]…%]/.test(child.text) &&
            !/[\s([]$/.test(prev.text)
          ) {
            spaced.push(new TextNode(" ", node));
          }
          prev = child;
        }
        spaced.push(child);
      }
      node.childNodes = spaced;
    }
    for (const child of node.childNodes) {
      if (child instanceof ParsedNode) walk(child);
    }
  };
  walk(root);
}
