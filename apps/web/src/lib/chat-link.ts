import ROUTES from "@/constants/routes";
import STORAGE from "@/constants/storage";

/** Where a reader came into the chat from, sent with every link to it so the
 * entry points can be compared by how many questions each one brings. */
export enum ChatEntry {
  /** The "Ask AI" button in a player, clan, tank, map or tournament header. */
  PageButton = "page-button",
  /** The same button on the reader's own profile. */
  OwnProfile = "own-profile",
  /** "Ask the assistant about this page" in a page's actions menu. */
  ActionsMenu = "actions-menu",
  /** The search dialog. */
  Search = "search",
  /** The question box on the home page. */
  Home = "home",
}

/** The question a link to the chat carries, and where the link was. */
const QUESTION_PARAM = "q";
const SOURCE_PARAM = "from";

/** The chat with a question in its input. A question typed on this site is
 * also remembered with `rememberChatQuestion` before following it, which is
 * what makes the chat send it on arrival: the address alone only fills the
 * input, so a link from anywhere else cannot spend a reader's credit on a
 * question they never chose to send. */
export function chatHref(question: string | undefined, source: ChatEntry): string {
  const params = new URLSearchParams();
  if (question) params.set(QUESTION_PARAM, question);
  params.set(SOURCE_PARAM, source);
  return `${ROUTES.CHAT}?${params}`;
}

const PENDING_KEY = STORAGE.LOCAL_STORAGE.CHAT_PENDING_QUESTION;

/** Keep a question for the chat to send once it can: across the sign-in round
 * trip, or across the navigation from the page it was asked on (same tab, so
 * session storage). Best effort: storage can be refused, and then the reader
 * sends it themselves. */
export function rememberChatQuestion(text: string): void {
  try {
    sessionStorage.setItem(PENDING_KEY, text);
  } catch {
    // Storage blocked: nothing to keep it in.
  }
}

/** The question waiting to be sent. Read without clearing it (React may run a
 * state initializer twice); it is cleared once it is actually sent, so a
 * reload does not ask it twice. */
export function readChatQuestion(): string | null {
  try {
    return sessionStorage.getItem(PENDING_KEY)?.trim() || null;
  } catch {
    return null;
  }
}

export function forgetChatQuestion(): void {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Nothing stored, or storage blocked.
  }
}

/** What the address the chat was opened at asks: a question, and whether it
 * is also the one waiting to be sent (followed from a page of this site). */
export type ChatLinkQuestion = { question: string; send: boolean };

export function readChatLink(params: URLSearchParams): ChatLinkQuestion | null {
  const question = params.get(QUESTION_PARAM)?.trim();
  if (!question) return null;
  return { question, send: readChatQuestion() === question };
}

/** Take the question and the source back off the address once read, so a
 * reload or a copied link does not carry them into the conversation. */
export function clearChatLink(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(QUESTION_PARAM) && !url.searchParams.has(SOURCE_PARAM)) return;
  url.searchParams.delete(QUESTION_PARAM);
  url.searchParams.delete(SOURCE_PARAM);
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}
