import useSWR from "swr";

/** Internal routes of the chat, about one session each, so they are read
 * directly like `/api/account/*` rather than through the public SDK. */
export const CHAT_USAGE_KEY = "/api/chat/usage";
export const CHAT_CONVERSATIONS_KEY = "/api/chat/conversations";

/** What `GET /api/chat/usage` answers. */
export type ChatUsage = {
  free: {
    available: boolean;
    usedMonth: number;
    usedDay: number;
    limitMonth: number;
    limitDay: number;
    resetsAt: string;
    logsPrompts: boolean;
  };
  paid: {
    available: boolean;
    /** Credit left, as displayed tokens: the month's allowance plus packs. */
    tokens: number;
    monthlyTokens: number;
    /** What the month's allowance started at. */
    monthlyGrantedTokens: number;
    monthlyResetsAt: string | null;
    packTokens: number;
    packExpiresAt: string | null;
    supporter: boolean;
  };
};

export type ChatConversationItem = {
  id: string;
  title: string | null;
  region: string;
  createdAt: string;
  updatedAt: string;
};

export function useChatUsage(enabled: boolean) {
  return useSWR<ChatUsage>(enabled ? CHAT_USAGE_KEY : null);
}

export function useChatConversations(enabled: boolean) {
  return useSWR<{ conversations: ChatConversationItem[] }>(
    enabled ? CHAT_CONVERSATIONS_KEY : null,
  );
}

export async function renameChatConversation(id: string, title: string): Promise<boolean> {
  const res = await fetch(`${CHAT_CONVERSATIONS_KEY}/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title }),
  }).catch(() => null);
  return Boolean(res?.ok);
}

export async function deleteChatConversation(id: string): Promise<boolean> {
  const res = await fetch(`${CHAT_CONVERSATIONS_KEY}/${id}`, { method: "DELETE" }).catch(
    () => null,
  );
  return Boolean(res?.ok);
}
