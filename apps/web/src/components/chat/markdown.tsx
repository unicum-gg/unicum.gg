"use client";

import { memo, useEffect, useState } from "react";
import { type Components, Streamdown } from "streamdown";
// The word-by-word animation's keyframes (1 KB).
import "streamdown/styles.css";
import type { DiagramPlugin } from "@streamdown/mermaid";
import Link from "@/components/link";
import { RatingChip } from "./rating-chip";
import APP from "@/constants/app";
import { splitLocale } from "@/lib/translations";

/**
 * An answer's markdown, through Streamdown: the renderer built for text that
 * is still arriving, so a table or a bold run half written does not show as
 * broken until its line ends. Raw HTML is never rendered and links are
 * hardened, so a model quoting a clan description cannot inject markup.
 *
 * Links to the site become in-app links, path only, so following one keeps the
 * conversation's tab a client navigation; anything else opens in a new tab.
 */
function siteHref(href: string | undefined): string | null {
  if (!href) return null;
  try {
    const url = new URL(href, APP.URL);
    if (url.origin !== new URL(APP.URL).origin) return null;
    // `Link` adds the reader's language prefix itself, and the model writes
    // links already prefixed, so the prefix is taken off here.
    return `${splitLocale(url.pathname).rest}${url.search}`;
  } catch {
    return null;
  }
}

const components: Components = {
  a: ({ href, children }) => {
    const internal = siteHref(href);
    if (internal) {
      return (
        <Link href={internal} className="font-medium text-brand underline-offset-2 hover:underline">
          {children}
        </Link>
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="font-medium text-brand underline-offset-2 hover:underline"
      >
        {children}
      </a>
    );
  },
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto rounded-lg border border-fd-border">
      <table className="w-full border-collapse text-sm tabular-nums">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-fd-border bg-fd-muted/50 px-3 py-1.5 text-left text-xs font-semibold uppercase tracking-wide text-fd-muted-foreground">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="border-b border-fd-border/60 px-3 py-1.5">{children}</td>,
  p: ({ children }) => <p className="my-2 leading-relaxed first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
  h1: ({ children }) => <h3 className="mb-2 mt-4 text-base font-semibold first:mt-0">{children}</h3>,
  h2: ({ children }) => <h3 className="mb-2 mt-4 text-base font-semibold first:mt-0">{children}</h3>,
  h3: ({ children }) => <h4 className="mb-1.5 mt-3 text-sm font-semibold first:mt-0">{children}</h4>,
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-fd-border pl-3 text-fd-muted-foreground">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-fd-border" />,
};

function pendingRatingAsText(text: string): string {
  const open = text.lastIndexOf("<rating");
  if (open !== -1 && text.indexOf("</rating>", open) === -1) {
    const inner = text
      .slice(open)
      .replace(/^<rating\b[^>]*>?/, "")
      .replace(/<\/?[a-z]*$/, "");
    // A tag whose opening part is not even complete shows nothing yet.
    return text.slice(0, open) + (text.slice(open).includes(">") ? inner : "");
  }
  // A closing tag or an opening one cut before its name: hold it back.
  return text.replace(/<\/?r?a?t?i?n?g?$/, "");
}

/**
 * Diagrams (Mermaid) load only when an answer holds one: the library is the
 * heaviest thing the chat could ship, and most answers draw nothing. Drawn in
 * the site's own theme, light or dark, as the page is when it loads.
 */
function useDiagrams(text: string): DiagramPlugin | null {
  const wanted = text.includes("```mermaid");
  const [plugin, setPlugin] = useState<DiagramPlugin | null>(null);
  useEffect(() => {
    if (!wanted || plugin) return;
    let cancelled = false;
    void import("@streamdown/mermaid").then(({ createMermaidPlugin }) => {
      if (cancelled) return;
      const dark = document.documentElement.classList.contains("dark");
      setPlugin(
        createMermaidPlugin({
          // The page's own type rather than the plugin's monospace default.
          config: {
            theme: dark ? "dark" : "neutral",
            fontFamily: getComputedStyle(document.body).fontFamily,
          },
        }),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [wanted, plugin]);
  return plugin;
}

export const ChatMarkdown = memo(function ChatMarkdown({
  text,
  live = false,
}: {
  text: string;
  /** Still being written: incomplete markdown is completed as it arrives. */
  live?: boolean;
}) {
  const mermaid = useDiagrams(text);
  // While it is written, a rating tag still arriving (`<rating metric="wn8">2 4`
  // or a bare `<rat`) is shown as its number alone, and becomes a chip the
  // moment its closing tag lands, rather than flashing as raw markup.
  const shown = live ? pendingRatingAsText(text) : text;
  return (
    <div className="text-[15px] leading-relaxed text-fd-foreground">
      <Streamdown
        mode={live ? "streaming" : "static"}
        isAnimating={live}
        // The cursor at the end of the last line while the answer is written,
        // rather than on a line of its own under the text, and each new word
        // arriving in a short blur rather than snapping in (a plain fade for a
        // reader who asks for reduced motion). Only the answer being written
        // moves: a stored one renders still.
        caret="circle"
        animated={live ? { animation: "blurIn", duration: 280, sep: "word" } : false}
        components={{ ...components, rating: RatingChip } as Components}
        plugins={mermaid ? { mermaid } : undefined}
        // Our own link component decides where a link goes; no interstitial.
        linkSafety={{ enabled: false }}
        // `<rating metric="wn8">2 450</rating>`: a figure the page colours by
        // its band. Its content is the number, never markdown.
        allowedTags={{ rating: ["metric"] }}
        literalTagContent={["rating"]}
        controls={{ table: false, code: false, mermaid: { fullscreen: true, copy: false, download: false } }}
        lineNumbers={false}
      >
        {shown}
      </Streamdown>
    </div>
  );
});
