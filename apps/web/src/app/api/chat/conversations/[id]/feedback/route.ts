import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { isChatFeedback } from "@unicum.gg/shared";
import { auth } from "@unicum.gg/core/auth";
import { setAnswerFeedback } from "@unicum.gg/core/chat/conversations";
import { reactToChatFeedback } from "@unicum.gg/core/chat/discord-log";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/**
 * A reader's verdict on one answer (`up`, `down`, or `null` to withdraw it),
 * recorded on the answer and shown as a reaction on its message in the
 * private Discord log, which is where answers are read to improve the
 * assistant. Only the conversation's owner can give it.
 */
export async function POST(req: Request, { params }: Params): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  const uid = session?.user?.id;
  if (!uid) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { messageId?: unknown; feedback?: unknown } | null;
  const messageId = typeof body?.messageId === "string" ? body.messageId : null;
  const feedback = body?.feedback === null ? null : isChatFeedback(body?.feedback) ? body.feedback : undefined;
  if (!messageId || feedback === undefined) {
    return NextResponse.json({ error: "invalid_feedback" }, { status: 400 });
  }
  const logged = await setAnswerFeedback(uid, (await params).id, messageId, feedback);
  if (!logged) return NextResponse.json({ error: "not_found" }, { status: 404 });
  // A verdict given before the log is posted is shown when it is (see
  // `postChatExchange`), so a missing message id here is not an error.
  if (logged.threadId && logged.discordMessageId) {
    void reactToChatFeedback(logged.threadId, logged.discordMessageId, feedback).catch(() => null);
  }
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
