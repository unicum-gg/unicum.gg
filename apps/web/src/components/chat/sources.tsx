"use client";

import {
  BookOpenIcon,
  FileTextIcon,
  GlobeIcon,
  ChartBarIcon,
  MagnifyingGlassIcon,
  MapTrifoldIcon,
  PulseIcon,
  ShieldIcon,
  TrophyIcon,
  UserIcon,
  WarningIcon,
  type Icon,
} from "@phosphor-icons/react";
import { getToolName, type DynamicToolUIPart, type SourceUrlUIPart, type ToolUIPart } from "ai";
import { CHAT_WEB_FETCH_TOOL, CHAT_WEB_SEARCH_TOOL } from "@unicum.gg/shared";
import { isRegion, type Region } from "@unicum.gg/wargaming";
import Link from "@/components/link";
import { Spinner } from "@/components/ui/spinner";
import ROUTES from "@/constants/routes";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

type AnyToolPart = ToolUIPart | DynamicToolUIPart;

/** What a tool read, from its name: the MCP-derived names put the entity
 * first (`players_by_nickname_period`, `clans_by_tag`), which is what lets a
 * receipt link to the page holding the same data. */
enum SourceKind {
  Player = "player",
  Clan = "clan",
  Tank = "tank",
  Map = "map",
  Glossary = "glossary",
  Leaderboard = "leaderboard",
  Servers = "servers",
  Search = "search",
  /** A page of the site, read as Markdown, or the site's index. */
  Page = "page",
  /** A web search the model ran (paid models only). */
  WebSearch = "web-search",
  /** A web page read or cited. Links out. */
  Web = "web",
  Other = "other",
}

const KIND_ICON: Record<SourceKind, Icon> = {
  [SourceKind.Player]: UserIcon,
  [SourceKind.Clan]: ShieldIcon,
  [SourceKind.Tank]: ChartBarIcon,
  [SourceKind.Map]: MapTrifoldIcon,
  [SourceKind.Glossary]: BookOpenIcon,
  [SourceKind.Leaderboard]: TrophyIcon,
  [SourceKind.Servers]: PulseIcon,
  [SourceKind.Search]: MagnifyingGlassIcon,
  [SourceKind.Page]: FileTextIcon,
  [SourceKind.WebSearch]: MagnifyingGlassIcon,
  [SourceKind.Web]: GlobeIcon,
  [SourceKind.Other]: ChartBarIcon,
};

/** Spelled out so every key a receipt renders is greppable. */
const KIND_KEY: Record<SourceKind, string> = {
  [SourceKind.Player]: "kind-player",
  [SourceKind.Clan]: "kind-clan",
  [SourceKind.Tank]: "kind-tank",
  [SourceKind.Map]: "kind-map",
  [SourceKind.Glossary]: "kind-glossary",
  [SourceKind.Leaderboard]: "kind-leaderboard",
  [SourceKind.Servers]: "kind-servers",
  [SourceKind.Search]: "kind-search",
  [SourceKind.Page]: "kind-page",
  [SourceKind.WebSearch]: "kind-web-search",
  [SourceKind.Web]: "kind-web",
  [SourceKind.Other]: "kind-other",
};

function kindOf(tool: string): SourceKind {
  if (tool === CHAT_WEB_SEARCH_TOOL) return SourceKind.WebSearch;
  if (tool === CHAT_WEB_FETCH_TOOL) return SourceKind.Web;
  if (tool === "read_page" || tool === "site_index") return SourceKind.Page;
  if (tool.endsWith("_search") || tool.startsWith("search")) return SourceKind.Search;
  if (tool.endsWith("_top")) return SourceKind.Leaderboard;
  if (tool.startsWith("players_by_nickname")) return SourceKind.Player;
  if (tool.startsWith("clans_by_tag")) return SourceKind.Clan;
  if (tool.startsWith("tanks_by_slug") || tool === "tanks_compare") return SourceKind.Tank;
  if (tool.startsWith("maps_by_slug")) return SourceKind.Map;
  if (tool.startsWith("glossary")) return SourceKind.Glossary;
  if (tool.startsWith("server")) return SourceKind.Servers;
  return SourceKind.Other;
}

type Receipt = {
  key: string;
  kind: SourceKind;
  subject: string | null;
  href: string | null;
  state: string;
  /** The link leaves the site (a web source). */
  external?: boolean;
};

/** A web address's host, without `www.`. */
function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** A page the answer cites, from the model's own citations. */
function citedReceipt(part: SourceUrlUIPart): Receipt {
  return {
    key: part.sourceId,
    kind: SourceKind.Web,
    subject: hostOf(part.url),
    href: part.url,
    state: "output-available",
    external: true,
  };
}

function receiptOf(part: AnyToolPart): Receipt {
  const tool = getToolName(part);
  const kind = kindOf(tool);
  const input = (part.input ?? {}) as Record<string, unknown>;
  const region: Region | null =
    typeof input.region === "string" && isRegion(input.region) ? input.region : null;
  const str = (key: string) => (typeof input[key] === "string" ? (input[key] as string) : null);
  let subject: string | null = null;
  let href: string | null = null;
  if (kind === SourceKind.Player && (subject = str("nickname")) && region) href = ROUTES.PLAYER(region, subject);
  else if (kind === SourceKind.Clan && (subject = str("tag")) && region) href = ROUTES.CLAN(region, subject);
  else if (kind === SourceKind.Tank && (subject = str("slug")) && region) href = ROUTES.TANK(region, subject);
  else if (kind === SourceKind.Map && (subject = str("slug")) && region) href = ROUTES.MAP(region, subject);
  else if (kind === SourceKind.Glossary && (subject = str("slug"))) href = ROUTES.GLOSSARY_TERM(subject);
  else if (kind === SourceKind.Servers && region) href = ROUTES.SERVERS(region);
  else if (kind === SourceKind.Search) subject = str("q");
  else if (kind === SourceKind.WebSearch) subject = str("query");
  else if (kind === SourceKind.Web && (href = str("url"))) {
    subject = hostOf(href);
    return { key: part.toolCallId, kind, subject, href, state: part.state, external: true };
  }
  else if (kind === SourceKind.Page) {
    subject = tool === "site_index" ? "llms.txt" : str("path");
    // The index is a file, not a page: `Link` would give it a language
    // prefix it is not served under, so its receipt carries no link.
    href = tool === "site_index" ? null : subject;
  }
  return { key: part.toolCallId, kind, subject, href, state: part.state };
}

/**
 * The data an answer was read from, one receipt per call, each leading to the
 * page that shows the same figures. It is the chat's whole claim to be trusted
 * (every number comes from the site), so the reader can check it in one click
 * rather than take it on faith.
 */
export function ChatSources({
  parts,
  cited = [],
  live,
}: {
  parts: AnyToolPart[];
  /** Web pages the answer cites, one receipt per site. */
  cited?: SourceUrlUIPart[];
  live: boolean;
}) {
  const { t } = useTranslation("components/chat/sources");
  if (parts.length === 0 && cited.length === 0) return null;
  // One receipt per distinct source: a model that reads the same page twice
  // read one source, and several pages of one site are one site.
  const receipts = [
    ...new Map(
      [...parts.map(receiptOf), ...cited.map(citedReceipt)].map((r) => [
        `${r.kind}:${r.subject ?? r.key}`,
        r,
      ]),
    ).values(),
  ];
  return (
    <ul aria-label={t("label")} className="flex flex-wrap gap-1.5">
      {receipts.map((r) => {
        const KindIcon = KIND_ICON[r.kind];
        const done = r.state === "output-available";
        // A call still open on an answer that is over (cut off, or saved that
        // way) never finishes: it reads as failed rather than spinning forever.
        const pending = live && !done && r.state !== "output-error";
        const failed = !done && !pending;
        const body = (
          <>
            {pending ? (
              <Spinner className="size-3" />
            ) : failed ? (
              <WarningIcon className="size-3 text-red-500" />
            ) : (
              <KindIcon className="size-3" />
            )}
            <span className="text-fd-muted-foreground">{t(KIND_KEY[r.kind])}</span>
            {r.subject && <span className="font-medium text-fd-foreground">{r.subject}</span>}
          </>
        );
        const className = cn(
          "inline-flex items-center gap-1.5 rounded-md bg-fd-muted/60 px-2 py-1 text-xs",
          pending && "motion-safe:animate-pulse",
        );
        return (
          <li key={r.key}>
            {r.href && !pending && r.external ? (
              <a
                href={r.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className={cn(className, "transition-colors hover:bg-fd-muted hover:text-fd-foreground")}
              >
                {body}
              </a>
            ) : r.href && !pending ? (
              <Link href={r.href} className={cn(className, "transition-colors hover:bg-fd-muted hover:text-fd-foreground")}>
                {body}
              </Link>
            ) : (
              <span className={className}>{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
