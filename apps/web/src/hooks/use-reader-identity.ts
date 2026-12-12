"use client";

import useSWR from "swr";
import type { Region } from "@unicum.gg/wargaming";
import { identityFromRow, type PlayerIdentity } from "@/components/entity/player-identity";
import { useSession } from "@/lib/auth-client";
import { wgIdentityFromEmail } from "@/lib/wg-session";
import { unicum } from "@/services/sdk";

/**
 * The signed-in reader as the site names a player everywhere: nickname, clan
 * tag and crests, for `PlayerName`. The session holds the nickname and the
 * account id; the rest comes from the public player search, keeping the row
 * whose account id is the reader's (a search for "_Winnie" also returns
 * "_WinniePooh"). Until that answers, the bare nickname.
 */
export function useReaderIdentity(): { region: Region; player: PlayerIdentity } | null {
  const { data: session } = useSession();
  const nickname = session?.user?.name ?? null;
  const wg = wgIdentityFromEmail(session?.user?.email);
  const req = () => unicum.region(wg!.region).players.search(nickname!);
  const { data } = useSWR(nickname && wg ? req().url() : null, () => req(), {
    revalidateOnFocus: false,
  });
  if (!nickname || !wg) return null;
  const row = data?.results.find((r) => r.account_id === wg.accountId);
  return {
    region: wg.region,
    player: row
      ? identityFromRow({ ...row, clan_tag: row.clan?.tag ?? null, clan_color: row.clan?.color ?? null })
      : { nickname, accountId: wg.accountId },
  };
}
