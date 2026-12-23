import { clanRoleName } from "@/components/game-name";
import { LanguageSource } from "@unicum.gg/shared";
import Image from "next/image";
import Link from "@/components/link";
import { ClanTag } from "@/components/entity/clan-tag";
import { clanAddress } from "@unicum.gg/shared";
import { buildPlayerBadges } from "@/components/entity/badges/player-badges";
import { BadgeCluster } from "@/components/entity/badges/badge-cluster";
import { CompareWithButton } from "@/components/players/detail/compare-with-button";
import { MatchButton } from "@/components/recruitment/match-button";
import { LanguageFlags } from "@/components/language-flags";
import { RefreshBeacon, RefreshKind } from "@/components/refresh-beacon";
import { RelativeTime } from "@/components/relative-time";
import { ScrollRail } from "@/components/scroll-rail";
import { Skeleton } from "@/components/ui/skeleton";
import ROUTES from "@/constants/routes";
import { type Region } from "@unicum.gg/wargaming";
import { LiveBadge } from "@/components/live-badge";
import { PlayerActionsMenu } from "@/components/players/detail/actions-menu";
import { PlayerSettingsButton } from "@/components/players/detail/settings-button";
import { SupporterBadgeState } from "@/components/entity/badges/supporter-badge";
import { useSupporterTier } from "@/components/entity/badges/supporter-tier";
import { StyledNickname } from "@/components/entity/name-style";
import type { ClanStint } from "@unicum.gg/shared";
import { Interpolate } from "@/components/interpolate";
import { DateShape } from "@/lib/date-shapes";
import { useDateFormat } from "@/components/local-date";
import { useTranslation } from "@/hooks/use-translation";
import { useStatLabels } from "@/hooks/use-stat-labels";
import { Hint } from "@/components/hint";

export function PlayerHeader(
  props:
    | { loading: true; nickname: string }
    | {
        region: Region;
        accountId: number;
        nickname: string;
        createdAt: Date;
        /** Null when the account has never entered a battle. */
        lastBattleAt: Date | null;
        /** When the player last left the game, as of our last read of the
         * account. Absent or null hides the line. */
        logoutAt?: Date | null;
        updatedAt: Date;
        currentStint: ClanStint | null;
        inferredLanguages: string[];
        /** Languages the player added in their settings (a supporter's option). */
        spokenLanguages: string[];
        supporterBadge: SupporterBadgeState | null;
        /** Boosts our Discord server. */
        isBooster?: boolean;
        verified: boolean;
        tournamentWins: number;
        tournamentFeaturedWins: number;
        tournamentBestTitle: string | null;
        onslaughtBestTier: string | null;
        onslaughtBestRank: number | null;
        onslaughtSeasons: number;
        twitchLogin: string | null;
        /** Drawn as a picture of the header (the name style preview in the
         * settings) rather than as the page's own: the action buttons lead
         * nowhere there, and in a dialog's width they take the room the name
         * and the meta row need. */
        preview?: boolean;
      },
) {
  const { t } = useTranslation("components/players/detail/header");
  const { t: tRoles } = useTranslation("game/clan-roles");
  const { t: tGame } = useTranslation("game/vocabulary");
  const { t: tBadges } = useTranslation(
    "components/entity/badges/player-badges",
  );
  const { t: tStats } = useStatLabels();
  const formatDate = useDateFormat();
  // Before the loading branch, as every hook must be: nothing is asked for
  // until the header knows it is drawing an active supporter.
  const { kind: supporterKind } = useSupporterTier(
    !("loading" in props) &&
      props.supporterBadge === SupporterBadgeState.Active
      ? props.region
      : undefined,
    props.nickname,
  );
  if ("loading" in props) {
    return <PlayerHeaderSkeleton nickname={props.nickname} />;
  }

  const {
    region,
    accountId,
    nickname,
    createdAt,
    lastBattleAt,
    logoutAt,
    updatedAt,
    currentStint,
    inferredLanguages,
    spokenLanguages,
    supporterBadge,
    verified,
    tournamentWins,
    tournamentFeaturedWins,
    tournamentBestTitle,
    onslaughtBestTier,
    onslaughtBestRank,
    onslaughtSeasons,
    twitchLogin,
    isBooster = false,
    preview = false,
  } = props;
  // A player online when we read the account reports the logout of their
  // PREVIOUS session (31% of the rows on the first morning), so a battle after
  // it is the later proof of being online. Shown only once a logout is known.
  const lastOnlineAt =
    logoutAt && lastBattleAt && lastBattleAt > logoutAt ? lastBattleAt : logoutAt;
  const addedLanguages = spokenLanguages.filter(
    (lang) => !inferredLanguages.includes(lang),
  );

  // Built by the shared resolver, so the header cannot fall behind the crests
  // the rest of the site draws. It passes the supporter state through rather
  // than a boolean: this is the only surface that shows the owner-only "hidden"
  // and "invite" variants, which the inline cluster never sees.
  const badges = buildPlayerBadges({
    t: tBadges,
    tGame,
    tStats,
    region,
    nickname,
    isVerified: verified,
    supporterState: supporterBadge,
    supporterKind,
    isBooster,
    twitchLogin,
    tournamentWins,
    tournamentFeaturedWins,
    tournamentBestTitle,
    onslaughtBestTier,
    onslaughtBestRank,
    onslaughtSeasons,
    size: 24,
  });

  return (
    <header className="flex flex-col sm:flex-row sm:items-stretch">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
          <h1 className="min-w-0 flex-1 font-heading text-2xl font-bold tracking-tight wrap-break-word sm:text-4xl">
            <StyledNickname
              region={region}
              nickname={nickname}
              isSupporter={supporterBadge === SupporterBadgeState.Active}
              animated
            />
            {badges.length > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 align-middle">
                <BadgeCluster badges={badges} size={24} />
              </span>
            )}
            <LiveBadge
              region={region}
              accountId={accountId}
              className="ml-2 align-middle text-xs"
            />
          </h1>
          {!preview && (
            <>
              <CompareWithButton region={region} current={nickname} />
              <MatchButton region={region} accountId={accountId} />
              {/* Renders nothing on anybody else's profile. */}
              <PlayerSettingsButton region={region} accountId={accountId} />
              <PlayerActionsMenu
                region={region}
                accountId={accountId}
                nickname={nickname}
              />
            </>
          )}
        </div>
        <div className="flex min-h-8 border-t border-fd-border sm:h-auto">
          {/* Scrolled rather than wrapped from `sm` up: the row is boxed in by
              the clan block beside it, and a second line pushes the whole page
              down. Below `sm` the header stacks and the row wraps as before,
              since a phone has the height and not the width. */}
          <ScrollRail
            compact
            containerClassName="flex-1"
            className="flex flex-col items-start gap-y-0.5 px-4 py-2 text-xs text-muted-foreground sm:flex-row sm:flex-nowrap sm:items-center sm:gap-x-2 sm:whitespace-nowrap"
          >
            <Hint content={formatDate(createdAt, DateShape.Day)}>
              <span>
                {t("joined", {
                  date: formatDate(createdAt, DateShape.MonthShort),
                })}
              </span>
            </Hint>
            <span className="hidden sm:inline">·</span>
            {lastBattleAt ? (
              <Hint content={formatDate(lastBattleAt, DateShape.DateTime)}>
                <span>
                  <Interpolate
                    template={t("last-battle")}
                    values={{ when: <RelativeTime date={lastBattleAt} /> }}
                  />
                </span>
              </Hint>
            ) : (
              <span>{t("never-played")}</span>
            )}
            {lastOnlineAt ? (
              <>
                <span className="hidden sm:inline">·</span>
                <Hint content={formatDate(lastOnlineAt, DateShape.DateTime)}>
                  <span>
                    <Interpolate
                      template={t("last-online")}
                      values={{ when: <RelativeTime date={lastOnlineAt} /> }}
                    />
                  </span>
                </Hint>
              </>
            ) : null}
            <span className="hidden sm:inline">·</span>
            <span>
              <Interpolate
                template={t("updated")}
                values={{
                  when: (
                    <RelativeTime
                      date={updatedAt}
                      title={formatDate(updatedAt, DateShape.DateTimeSeconds)}
                    />
                  ),
                }}
              />
            </span>
            <RefreshBeacon
              kind={RefreshKind.Player}
              region={region}
              id={nickname}
              updatedAt={updatedAt}
            />
          </ScrollRail>
          {(inferredLanguages.length > 0 || addedLanguages.length > 0) && (
            <div className="flex h-6 shrink-0 items-center self-end sm:h-full sm:self-auto">
              <LanguageFlags
                languages={inferredLanguages}
                size="l"
                source={LanguageSource.Inferred}
                region={region}
              />
              {/* The player's own word, after ours and told apart from it on
                  hover. A language we inferred anyway keeps its inferred
                  flag, since both say the same thing. */}
              <LanguageFlags
                languages={addedLanguages}
                size="l"
                source={LanguageSource.Chosen}
                region={region}
              />
            </div>
          )}
        </div>
      </div>
      {currentStint && (
        <Link
          // By address, not by tag. WG can still report a player as a member of
          // a clan that has ended, and its bare tag belongs to whoever holds
          // that name today, so the most prominent clan link on the page would
          // open a clan this player was never in.
          href={ROUTES.CLAN(region, clanAddress(currentStint.clan))}
          className="flex items-stretch border-t border-fd-border text-sm hover:opacity-80 sm:border-l sm:border-t-0"
        >
          <div className="flex min-w-0 flex-1 flex-col justify-center p-4 sm:flex-none sm:whitespace-nowrap sm:text-right">
            <div>
              <ClanTag
                tag={currentStint.clan.tag}
                color={currentStint.clan.color}
                className="font-semibold"
              />{" "}
              <span>{currentStint.clan.name}</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {t("clan-role-joined", {
                role: clanRoleName(currentStint.role, tRoles),
                date: formatDate(currentStint.joinedAt, DateShape.Day),
              })}
            </div>
          </div>
          <div className="flex size-24 shrink-0 items-center justify-center border-l border-fd-border p-3">
            <Image
              src={currentStint.clan.emblem}
              alt={`${currentStint.clan.tag} emblem`}
              width={195}
              height={195}
              className="size-full object-contain"
            />
          </div>
        </Link>
      )}
    </header>
  );
}

/** The loading twin: real nickname + the same structure, with the meta line and
 * clan block as placeholders. The size-24 emblem sets the header height, so it
 * matches the loaded header. */
function PlayerHeaderSkeleton({ nickname }: { nickname: string }) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-stretch">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
          <h1 className="min-w-0 flex-1 font-heading text-2xl font-bold tracking-tight wrap-break-word sm:text-4xl">
            {nickname}
          </h1>
          {/* The compare + actions triggers are 28px square icon buttons. */}
          <Skeleton className="size-7 rounded-md" />
          <Skeleton className="size-7 rounded-md" />
        </div>
        <div className="flex min-h-8 border-t border-fd-border sm:h-auto">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-y-0.5 px-4 py-2 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
            <Skeleton className="h-3 w-24" />
            <span className="hidden sm:inline">·</span>
            <Skeleton className="h-3 w-32" />
            <span className="hidden sm:inline">·</span>
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
      </div>
      <div className="flex items-stretch border-t border-fd-border text-sm sm:border-t-0 sm:border-l">
        <div className="flex min-w-0 flex-1 flex-col justify-center p-4 sm:flex-none sm:whitespace-nowrap sm:text-right">
          <div>
            <Skeleton className="inline-block h-3.5 w-40 align-middle sm:ml-auto" />
          </div>
          <div className="mt-1 text-xs">
            <Skeleton className="inline-block h-3 w-28 align-middle sm:ml-auto" />
          </div>
        </div>
        <div className="flex size-24 shrink-0 items-center justify-center border-l border-fd-border p-3">
          <Skeleton className="size-full rounded-md" />
        </div>
      </div>
    </header>
  );
}
