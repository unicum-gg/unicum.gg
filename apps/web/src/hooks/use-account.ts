import useSWR, { preload } from "swr";
import type { NameStyle, WgIdentity } from "@unicum.gg/shared";
import { fetcher } from "@/services/swr";

/** The settings dialog's one read, shared by every section of it. */
export const ACCOUNT_KEY = "/api/account/me";

/** What `GET /api/account/me` answers. */
export type AccountState = {
  loggedIn: boolean;
  twitchAvailable: boolean;
  discordAvailable: boolean;
  wargaming: (WgIdentity & { connectedAt: string }) | null;
  twitch: { login: string | null; connectedAt: string } | null;
  discord: {
    username: string | null;
    globalName: string | null;
    connectedAt: string;
  } | null;
  supporter: boolean;
  loadoutsHidden: boolean;
  battlesHidden: boolean;
  /** Hidden from the supporters board, name and badge alike. */
  anonymous: boolean;
  /** How the nickname is drawn, null for a plain one. Absent from an answer
   * served before the field existed. */
  nameStyle?: NameStyle | null;
  /** The languages the player added to the ones we infer (a supporter's
   * option). Absent from an answer served before the field existed. */
  spokenLanguages?: string[];
  /** The player removed their profile from the site and may show it again.
   * Absent from an answer served before the field existed. */
  profileRemoved?: boolean;
  /** Null when the site takes no payments at all. */
  billing: {
    /** Everything this account has given, one-off gifts included. */
    contributedCents: number;
    /** Whether the billing portal has something to show: a pledge, or past
     * one-off payments whose receipts live there. Absent from an answer served
     * before the field existed. */
    hasBillingPortal?: boolean;
    /** The monthly support, while it runs. */
    pledge: {
      amountCents: number;
      currency: string;
      status: string;
      currentPeriodEnd: string | null;
      cancelAtPeriodEnd: boolean;
    } | null;
  } | null;
};

/**
 * The signed-in account's own state, from one SWR entry.
 *
 * One entry rather than a fetch per section, so moving between the dialog's
 * sections, or closing and reopening it, shows what is already known at once
 * and refreshes it behind the reader instead of starting from a spinner.
 * `enabled` lets a component that is mounted on every page (the dialog itself)
 * read it only once it is open, leaving the first read to the idle preload.
 */
export function useAccount(enabled = true) {
  return useSWR<AccountState>(enabled ? ACCOUNT_KEY : null);
}

/**
 * Start reading the account before anybody asks for it, so the dialog opens
 * already filled. Deduplicated by SWR, so every place that can open the dialog
 * may call it.
 */
export function preloadAccount(): void {
  void preload(ACCOUNT_KEY, fetcher);
}
