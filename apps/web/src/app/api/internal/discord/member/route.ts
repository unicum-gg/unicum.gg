import { syncMemberIdentity } from "@unicum.gg/core/discord/member-identity";
import { env } from "@unicum.gg/shared";

export const dynamic = "force-dynamic";

/** A Discord snowflake. */
const SNOWFLAKE = /^\d{17,20}$/;

/**
 * Re-read one member of our Discord server now rather than at the hourly pass:
 * their name, their region role and whether they boost, which their profile
 * wears as a crest. The bot calls it when a member starts or stops boosting,
 * so the crest moves while they are still looking at the thank-you.
 *
 * The bot never touches the database, so it asks here, the same split as the
 * command counter beside it. Not `@openapi`-tagged, authorised by
 * `CRON_SECRET`. Only ever re-reads what Discord says of that member, so a
 * caller holding the secret can make it do nothing it would not do within the
 * hour anyway.
 */
export async function POST(request: Request): Promise<Response> {
  if (request.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { discordUserId?: unknown } | null;
  const discordUserId = body?.discordUserId;
  if (typeof discordUserId !== "string" || !SNOWFLAKE.test(discordUserId)) {
    return Response.json({ error: "invalid_member" }, { status: 400 });
  }
  await syncMemberIdentity(discordUserId);
  return new Response(null, { status: 204 });
}
