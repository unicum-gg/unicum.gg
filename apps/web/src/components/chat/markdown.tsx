"use client";

import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import Link from "@/components/link";
import APP from "@/constants/app";
import { splitLocale } from "@/lib/translations";

/**
 * An answer's markdown. Raw HTML is never rendered (react-markdown's default),
 * so a model quoting a clan description cannot inject markup.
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
  code: ({ children }) => (
    <code className="rounded bg-fd-muted/60 px-1 py-0.5 font-mono text-[0.85em]">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="my-3 overflow-x-auto rounded-lg bg-fd-muted/40 p-3 text-xs">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-fd-border pl-3 text-fd-muted-foreground">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-fd-border" />,
};

export const ChatMarkdown = memo(function ChatMarkdown({ text }: { text: string }) {
  return (
    <div className="text-[15px] leading-relaxed text-fd-foreground">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
});
