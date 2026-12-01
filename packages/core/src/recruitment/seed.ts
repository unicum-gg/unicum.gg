import {
  clanRecruitmentByRegion,
  clanlessPlayersByRegion,
} from "@unicum.gg/shared";
import { db } from "@unicum.gg/core/db";
import type { Region } from "@unicum.gg/wargaming";
import { recomputeClanRecruitment } from "./clan-pool";
import { recomputeClanlessPlayers } from "./clanless-pool";

/**
 * Fill a recruitment pool on boot when it holds nothing, so a deploy that adds
 * the tables does not leave both pages empty until the next hourly tick. Never
 * throws: the cron's own boot sequence goes on to the next region either way.
 */
export async function seedIfEmpty(
  label: string,
  region: Region,
  pool: "clans" | "clanless",
): Promise<void> {
  const table =
    pool === "clans"
      ? clanRecruitmentByRegion[region]
      : clanlessPlayersByRegion[region];
  try {
    const rows = await db.select().from(table).limit(1);
    if (rows.length > 0) return;
    console.log(`[${label}] ${region} ${pool} pool empty, seeding`);
    const n =
      pool === "clans"
        ? await recomputeClanRecruitment(region)
        : await recomputeClanlessPlayers(region);
    console.log(`[${label}] ${region}/${pool} seeded: ${n} rows`);
  } catch (err) {
    console.error(`[${label}] ${region}/${pool} seed failed:`, err);
  }
}
