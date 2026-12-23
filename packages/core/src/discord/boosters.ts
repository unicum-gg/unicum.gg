import { eq } from "drizzle-orm";
import { discordBoosters } from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";

/**
 * Keep `discord_boosters` in step with what Discord says of one member: a row
 * while they boost, none once they stop. Answers whether that changed, so the
 * caller knows a cached profile now shows the wrong crest.
 */
export async function recordBoost(
  discordUserId: string,
  premiumSince: string | null | undefined,
): Promise<boolean> {
  const [held] = await db
    .select({ since: discordBoosters.since })
    .from(discordBoosters)
    .where(eq(discordBoosters.discordUserId, discordUserId))
    .limit(1);

  if (!premiumSince) {
    if (!held) return false;
    await db.delete(discordBoosters).where(eq(discordBoosters.discordUserId, discordUserId));
    return true;
  }

  const since = new Date(premiumSince);
  if (held && held.since.getTime() === since.getTime()) return false;
  await db
    .insert(discordBoosters)
    .values({ discordUserId, since })
    .onConflictDoUpdate({
      target: discordBoosters.discordUserId,
      set: { since, updatedAt: new Date() },
    });
  return !held;
}
