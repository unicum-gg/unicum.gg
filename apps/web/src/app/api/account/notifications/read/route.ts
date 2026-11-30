import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@unicum.gg/core/auth";
import { markNotificationsRead } from "@unicum.gg/core/notifications";

export const dynamic = "force-dynamic";

/** Mark every notification of this account as read, which opening the bell
 * does. */
export async function POST(): Promise<Response> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  }
  await markNotificationsRead(session.user.id);
  return NextResponse.json({ ok: true });
}
