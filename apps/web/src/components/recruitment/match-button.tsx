"use client";

import { HandshakeIcon, UserPlusIcon } from "@phosphor-icons/react";
import type { Region } from "@unicum.gg/wargaming";
import { Hint } from "@/components/hint";
import Link from "@/components/link";
import ROUTES from "@/constants/routes";
import { useHydrated } from "@/hooks/use-hydrated";
import { useTranslation } from "@/hooks/use-translation";
import { useSession } from "@/lib/auth-client";
import { wgIdentityFromEmail } from "@/lib/wg-session";

/**
 * The header button to the reader's own ranking: on their own profile, the clan
 * finder; on their own clan's page, the clanless board. Both pages rank for the
 * signed-in account, never for the page being read, so the button only shows
 * where the two are the same person or clan: anywhere else it would promise a
 * ranking for somebody the page will not rank for. Same chrome as the Compare
 * button beside it.
 */
export function MatchButton(
  props:
    | { region: Region; accountId: number; member?: never }
    | { region: Region; member: boolean; accountId?: never },
) {
  const { t } = useTranslation("components/recruitment/match-button");
  const hydrated = useHydrated();
  const { data: session } = useSession();
  const forPlayer = props.accountId !== undefined;
  const wg = wgIdentityFromEmail(session?.user?.email);
  const mine = forPlayer
    ? !!wg && wg.region === props.region && wg.accountId === props.accountId
    : props.member;
  if (!hydrated || !mine) return null;

  const href = forPlayer
    ? ROUTES.CLANS_FINDER(props.region)
    : ROUTES.PLAYERS_CLANLESS(props.region);
  const label = forPlayer ? t("find-clan") : t("find-recruits");
  const Icon = forPlayer ? HandshakeIcon : UserPlusIcon;
  return (
    <Hint content={label}>
      <Link
        href={href}
        aria-label={label}
        className="inline-flex cursor-pointer items-center justify-center rounded-md border border-fd-border bg-fd-secondary/30 p-1.5 text-fd-muted-foreground hover:bg-fd-secondary hover:text-fd-foreground"
      >
        <Icon className="size-3.5" weight="bold" />
      </Link>
    </Hint>
  );
}
