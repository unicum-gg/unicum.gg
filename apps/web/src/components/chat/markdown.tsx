"use client";

import { memo, useEffect, useState } from "react";
import { type Components, Streamdown } from "streamdown";
import type { DiagramPlugin } from "@streamdown/mermaid";
import Link from "@/components/link";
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
  return (
    <div className="text-[15px] leading-relaxed text-fd-foreground">
      <Streamdown
        mode={live ? "streaming" : "static"}
        isAnimating={live}
        components={components}
        plugins={mermaid ? { mermaid } : undefined}
        // Our own link component decides where a link goes; no interstitial.
        linkSafety={{ enabled: false }}
        controls={{ table: false, code: false, mermaid: { fullscreen: true, copy: false, download: false } }}
        lineNumbers={false}
      >
        {text}
      </Streamdown>
    </div>
  );
});
