import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@unicum.gg/core/auth";
import {
  deleteConversation,
  getConversation,
  renameConversation,
} from "@unicum.gg/core/chat/conversations";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };
const MAX_TITLE = 120;

type Params = { params: Promise<{ id: string }> };

async function userId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.id ?? null;
}

/** One conversation with its messages. Another account's id answers 404,
 * exactly like one that does not exist. */
export async function GET(_req: Request, { params }: Params): Promise<Response> {
  const uid = await userId();
  if (!uid) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  const conversation = await getConversation(uid, (await params).id);
  if (!conversation) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ conversation }, { headers: NO_STORE });
}

/** Rename. */
export async function PATCH(req: Request, { params }: Params): Promise<Response> {
  const uid = await userId();
  if (!uid) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { title?: unknown } | null;
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, MAX_TITLE) : "";
  if (!title) return NextResponse.json({ error: "invalid_title" }, { status: 400 });
  const ok = await renameConversation(uid, (await params).id, title);
  return ok
    ? NextResponse.json({ ok: true }, { headers: NO_STORE })
    : NextResponse.json({ error: "not_found" }, { status: 404 });
}

/** Delete, messages included. The usage it consumed stays counted. */
export async function DELETE(_req: Request, { params }: Params): Promise<Response> {
  const uid = await userId();
  if (!uid) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  const ok = await deleteConversation(uid, (await params).id);
  return ok
    ? NextResponse.json({ ok: true }, { headers: NO_STORE })
    : NextResponse.json({ error: "not_found" }, { status: 404 });
}
