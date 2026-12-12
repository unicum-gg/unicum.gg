import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@unicum.gg/core/auth";
import { listConversations } from "@unicum.gg/core/chat/conversations";

export const dynamic = "force-dynamic";

/** The signed-in account's conversations, newest first, for the sidebar. */
export async function GET(): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  }
  const conversations = await listConversations(session.user.id);
  return NextResponse.json(
    { conversations },
    { headers: { "cache-control": "no-store" } },
  );
}
