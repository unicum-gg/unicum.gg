import { CHAT_ASK_TOOL } from "./ask";
import { CHAT_OFFER_TOOL } from "./offer";

/** The tool an answer calls to switch on API tools beyond the ones it starts
 * with: the chat declares every endpoint, but sends the schemas of a core set
 * only, and the rest are loaded on demand (see `toolLoader`). */
export const CHAT_LOAD_TOOL = "load_tools";

/** Tools that read no data, so the page never lists them among an answer's
 * sources: the question put back to the reader is drawn as a question, and
 * loading tools is the answer's own housekeeping. */
export const CHAT_SILENT_TOOLS: readonly string[] = [CHAT_ASK_TOOL, CHAT_LOAD_TOOL];
